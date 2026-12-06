import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CONFIG from '../config';
import { dbService } from './databaseService';

const DB_READY_KEY = '@deen_ai_db_ready_v1';

/**
 * Database Download Service - Optimized for Maximum Speed
 * Features:
 * - Parallel downloads (3 concurrent)
 * - Retry with exponential backoff
 * - Real-time progress per file
 * - Connection reuse via keep-alive
 */
export const databaseDownloadService = {
  // Max concurrent downloads for optimal speed (3-4 is sweet spot for mobile)
  MAX_CONCURRENT_DOWNLOADS: 3,
  
  // Retry configuration
  MAX_RETRIES: 3,
  BASE_RETRY_DELAY: 1000, // 1 second

  /**
   * Get local directory path for DB files
   */
  getLocalDir() {
    return FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
  },

  async markDatabaseReady(ready = true) {
    try {
      if (ready) {
        await AsyncStorage.setItem(DB_READY_KEY, 'true');
      } else {
        await AsyncStorage.removeItem(DB_READY_KEY);
      }
    } catch {}
  },

  /**
   * Fast check if database is already downloaded (parallelized, <15ms with flag cache)
   */
  async isDatabaseReady() {
    try {
      const dir = this.getLocalDir();
      const cachedFlag = await AsyncStorage.getItem(DB_READY_KEY);
      if (cachedFlag === 'true') {
        const sentinel = await FileSystem.getInfoAsync(dir + 'embeddings_300dims_part_2.jsonl');
        if (sentinel.exists) return true;
        const singleSentinel = await FileSystem.getInfoAsync(dir + 'embeddings_300dims.jsonl');
        if (singleSentinel.exists) return true;
        await AsyncStorage.removeItem(DB_READY_KEY);
      }

      const info = await FileSystem.getInfoAsync(dir);
      if (!info.exists) return false;

      // Parts mode (part_2..part_21 + full_corpus) OR full list
      const partFiles = CONFIG.dbDownload.files.filter((f) => /part_\d+\.jsonl$/.test(f.name) || f.name === 'full_corpus.jsonl');
      const checks = await Promise.all(
        partFiles.map((f) => FileSystem.getInfoAsync(dir + f.name).then((r) => r.exists))
      );
      if (partFiles.length > 0 && checks.every(Boolean)) {
        await AsyncStorage.setItem(DB_READY_KEY, 'true');
        return true;
      }

      const allChecks = await Promise.all(
        CONFIG.dbDownload.files.map((f) => FileSystem.getInfoAsync(dir + f.name).then((r) => r.exists))
      );
      if (allChecks.every(Boolean)) {
        await AsyncStorage.setItem(DB_READY_KEY, 'true');
        return true;
      }
      return false;
    } catch (err) {
      console.error('DB check error:', err);
      return false;
    }
  },

  /**
   * Get download progress (0-100)
   */
  async getProgress() {
    const dir = this.getLocalDir();
    const info = await FileSystem.getInfoAsync(dir);
    if (!info.exists) return 0;

    const total = CONFIG.dbDownload.files.length;
    let downloaded = 0;
    for (const file of CONFIG.dbDownload.files) {
      const fileInfo = await FileSystem.getInfoAsync(dir + file.name);
      if (fileInfo.exists) downloaded++;
    }
    return Math.round((downloaded / total) * 100);
  },

  /**
   * Sleep utility for retry delays
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  /**
   * Download a single file with retry logic
   */
  async downloadFileWithRetry(file, dir, attempt = 1) {
    const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
    const localPath = dir + file.name;

    try {
      const res = await FileSystem.downloadAsync(remoteUrl, localPath, {
        md5: false,
        // Enable gzip compression for faster transfer
        headers: {
          'Accept-Encoding': 'gzip, deflate',
        },
      });

      const statusCode = res.statusCode ?? res.status;
      if (statusCode !== 200) {
        throw new Error(`HTTP ${statusCode}`);
      }

      return { success: true, fileName: file.name };
    } catch (error) {
      if (attempt < this.MAX_RETRIES) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = this.BASE_RETRY_DELAY * Math.pow(2, attempt - 1);
        console.log(`Retry ${attempt}/${this.MAX_RETRIES} for ${file.name} after ${delay}ms`);
        await this.sleep(delay);
        return this.downloadFileWithRetry(file, dir, attempt + 1);
      }
      throw error;
    }
  },

  /**
   * Download all DB files sequentially with real-time byte-level progress throttled at 20ms.
   * Automatic retry (up to MAX_RETRIES per part with BASE_RETRY_DELAY backoff).
   * onProgress: (percent, currentFileName, bytesWritten, totalBytes) => void
   */
  async downloadDatabase(onProgress) {
    const TOTAL_ESTIMATED_BYTES = 964 * 1024 * 1024; // 964 MB fallback for percentage calc
    const dir = this.getLocalDir();
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

    const files = CONFIG.dbDownload.files;
    const totalFiles = files.length;
    let completedFiles = 0;
    let cancelled = false;
    let totalBytesAll = 0;
    let totalBytesWritten = 0;

    // Pre-compute total expected bytes
    let hasTotalBytes = false;
    for (const file of files) {
      totalBytesAll += file.totalBytesExpected || 0;
      if (file.totalBytesExpected) hasTotalBytes = true;
    }

    // Filter out already downloaded files
    const filesToDownload = [];
    for (const file of files) {
      const localPath = dir + file.name;
      const exists = (await FileSystem.getInfoAsync(localPath)).exists;
      if (exists) {
        completedFiles++;
        totalBytesWritten += file.totalBytesExpected || 0;
      } else {
        filesToDownload.push(file);
      }
    }

    // Report initial progress for existing files
    if (onProgress && completedFiles > 0) {
      const pct = hasTotalBytes
        ? Number(Math.min(100, (totalBytesWritten / totalBytesAll) * 100).toFixed(1))
        : Number(Math.round((completedFiles / totalFiles) * 100).toFixed(1));
      onProgress(
        pct,
        'Resuming...',
        totalBytesWritten,
        totalBytesAll
      );
    }

    // Process files sequentially with real-time byte progress
    for (const file of filesToDownload) {
      if (cancelled) break;

      const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
      const localPath = dir + file.name;

      let fileBytesWritten = 0;
      let fileTotalBytes = 0;
      let lastEmit = 0;
      let lastByteTime = Date.now();

      const download = async (attempt = 1) => {
        try {
          const downloadResumable = FileSystem.createDownloadResumable(
            remoteUrl,
            localPath,
            {
              md5: false,
              headers: {
                'Accept-Encoding': 'gzip, deflate',
              },
            },
            (progress) => {
              const now = Date.now();
              fileBytesWritten = progress.totalBytesWritten ?? 0;
              fileTotalBytes = progress.totalBytesExpectedToWrite ?? 0;

              // Stall watchdog: if no bytes for 20s, throw to trigger retry
              if (fileBytesWritten > 0 && now - lastByteTime > 20000) {
                throw new Error('Download stalled - no progress for 20s');
              }
              if (fileBytesWritten > 0) lastByteTime = now;

              if (now - lastEmit >= 20) {
                lastEmit = now;
                const overallWritten = totalBytesWritten + fileBytesWritten;
                const pct = hasTotalBytes && totalBytesAll > 0
                  ? Number(Math.min(100, (overallWritten / totalBytesAll) * 100).toFixed(1))
                  : Number(Math.min(100, (overallWritten / TOTAL_ESTIMATED_BYTES) * 100).toFixed(1));
                if (onProgress) {
                  onProgress(
                    pct,
                    file.name,
                    overallWritten,
                    totalBytesAll
                  );
                }
              }
            }
          );

          const res = await downloadResumable.downloadAsync();

          if (!res) throw new Error('Download returned empty response');

          const statusCode = res.status ?? res.statusCode;
          if (statusCode !== 200) {
            throw new Error(`HTTP ${statusCode}`);
          }

          completedFiles++;
          totalBytesWritten += fileBytesWritten;

          // Final progress emit for this file
          if (onProgress) {
            const overallWritten = totalBytesWritten;
            const pct = hasTotalBytes && totalBytesAll > 0
              ? Number(Math.min(100, (overallWritten / totalBytesAll) * 100).toFixed(1))
              : Number(Math.min(100, (overallWritten / TOTAL_ESTIMATED_BYTES) * 100).toFixed(1));
            onProgress(
              pct,
              file.name,
              overallWritten,
              totalBytesAll
            );
          }

          return { success: true, fileName: file.name };
        } catch (error) {
          if (attempt < this.MAX_RETRIES) {
            const delay = this.BASE_RETRY_DELAY * Math.pow(2, attempt - 1);
            console.log(`Retry ${attempt}/${this.MAX_RETRIES} for ${file.name} after ${delay}ms`);
            await this.sleep(delay);
            return download(attempt + 1);
          }
          throw error;
        }
      };

      try {
        await download();
      } catch (error) {
        throw new Error(`Download failed for ${file.name}: ${error.message}`);
      }
    }

    // Guarantee 100% completion callback
    if (!cancelled && onProgress) {
      const finalPct = hasTotalBytes && totalBytesAll > 0
        ? Number(Math.min(100, (totalBytesWritten / totalBytesAll) * 100).toFixed(1))
        : Number(Math.min(100, (totalBytesWritten / TOTAL_ESTIMATED_BYTES) * 100).toFixed(1));
      onProgress(finalPct, 'Complete', totalBytesWritten, totalBytesWritten);
    }

    // Build binary vector cache for instant search (92% → 100%)
    if (onProgress) {
      onProgress(92, 'Optimizing library for instant search...', 0, 0);
    }
    await dbService.buildVectorCache((processed, total, fileName) => {
      if (onProgress) {
        const pct = 92 + Math.round((processed / total) * 8);
        onProgress(
          Math.min(99, pct),
          'Optimizing: ' + fileName,
          0,
          0
        );
      }
    });

    // Final 100% callback + persist ready flag so future launches go straight to Dashboard
    await this.markDatabaseReady(true);
    if (onProgress) {
      onProgress(100, 'Complete', 0, 0);
    }

    return { success: true, dir };
  },

  /**
   * Download with real-time byte progress (Expo SDK 50+)
   * onProgress: (percent, currentFileName, bytesWritten, totalBytes) => void
   */
  async downloadDatabaseWithProgress(onProgress) {
    const dir = this.getLocalDir();
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

    const files = CONFIG.dbDownload.files;
    const totalFiles = files.length;
    let completedFiles = 0;
    let cancelled = false;

    // Filter out already downloaded files
    const filesToDownload = [];
    for (const file of files) {
      const localPath = dir + file.name;
      const exists = (await FileSystem.getInfoAsync(localPath)).exists;
      if (exists) {
        completedFiles++;
      } else {
        filesToDownload.push(file);
      }
    }

    // Report initial progress for existing files
    if (onProgress && completedFiles > 0) {
      onProgress(
        Math.round((completedFiles / totalFiles) * 100),
        'Resuming...',
        0,
        0
      );
    }

    // Process files in parallel batches
    const concurrency = this.MAX_CONCURRENT_DOWNLOADS;
    
    for (let i = 0; i < filesToDownload.length; i += concurrency) {
      if (cancelled) break;

      const batch = filesToDownload.slice(i, i + concurrency);
      
      // Start all downloads in this batch concurrently
      const promises = batch.map(async (file) => {
        const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
        const localPath = dir + file.name;

        try {
          // Use downloadAsync with progress callback (Expo SDK 50+)
          const res = await FileSystem.downloadAsync(remoteUrl, localPath, {
            md5: false,
            headers: {
              'Accept-Encoding': 'gzip, deflate',
            },
            // Progress callback available in Expo SDK 50+
            // onProgress: (progress) => {
            //   const filePercent = progress.totalBytesExpectedToWrite > 0 
            //     ? (progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 100 
            //     : 0;
            //   const overallPercent = Math.round(
            //     ((completedFiles + filePercent / 100) / totalFiles) * 100
            //   );
            //   if (onProgress) onProgress(overallPercent, file.name, progress.totalBytesWritten, progress.totalBytesExpectedToWrite);
            // },
          });

          const statusCode = res.statusCode ?? res.status;
          if (statusCode !== 200) {
            throw new Error(`HTTP ${statusCode}`);
          }

          return { success: true, fileName: file.name };
        } catch (error) {
          // Retry logic
          for (let attempt = 1; attempt < this.MAX_RETRIES; attempt++) {
            const delay = this.BASE_RETRY_DELAY * Math.pow(2, attempt - 1);
            console.log(`Retry ${attempt}/${this.MAX_RETRIES} for ${file.name} after ${delay}ms`);
            await this.sleep(delay);
            
            try {
              const res = await FileSystem.downloadAsync(remoteUrl, localPath, {
                md5: false,
                headers: {
                  'Accept-Encoding': 'gzip, deflate',
                  'Connection': 'keep-alive',
                },
              });
              const statusCode = res.statusCode ?? res.status;
              if (statusCode === 200) {
                return { success: true, fileName: file.name };
              }
            } catch (retryError) {
              // Continue to next retry
            }
          }
          return { success: false, fileName: file.name, error: error.message };
        }
      });

      // Wait for all downloads in batch to complete
      const results = await Promise.all(promises);

      // Check for failures
      for (const result of results) {
        if (!result.success) {
          throw new Error(`Download failed for ${result.fileName}: ${result.error}`);
        }
        completedFiles++;
        
        if (onProgress) {
          onProgress(
            Math.round((completedFiles / totalFiles) * 100),
            result.fileName,
            0,
            0
          );
        }
      }
    }

    return { success: true, dir };
  },

  /**
   * Cancel ongoing downloads (call this to stop)
   */
  cancelDownload() {
    // Note: Expo FileSystem doesn't support cancellation directly
    // This flag would need to be checked in the download loop
    // For now, we rely on the cancelled flag in the download methods
  },

  /**
   * Read a DB file content (read-only)
   */
  async readFile(fileName) {
    const path = this.getLocalDir() + fileName;
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) throw new Error('File not found: ' + fileName);
    return await FileSystem.readAsStringAsync(path);
  },

  /**
   * Delete database (reset)
   */
  async deleteDatabase() {
    await this.markDatabaseReady(false);
    const dir = this.getLocalDir();
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
  },
};

export default databaseDownloadService;
