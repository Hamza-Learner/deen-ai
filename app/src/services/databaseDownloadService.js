import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CONFIG from '../config';

const DOWNLOAD_STATE_KEY = 'database_download_state';

/**
 * DatabaseDownloadService - Queue-based Parallel Download System
 *
 * Features:
 * - Process 22 files from CONFIG.dbDownload.files
 * - Adaptive concurrency: 4 parallel downloads initially, adjust based on network speed (2-4 range)
 * - Each file tracked independently with its own progress, bytes, speed, status
 * - Overall progress = aggregated: (sum of all downloaded bytes) / (sum of all total bytes) * 100
 * - MONOTONIC progress - overall percent NEVER goes backward
 * - EMA speed smoothing (alpha=0.3), clamp >= 0, ETA calculation
 * - Pause/Resume/Cancel with AsyncStorage persistence across app restarts
 * - Retry logic: max 4 retries per file, exponential backoff with jitter
 */

// ============================================================
// Utility Functions
// ============================================================

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatSpeed(bytesPerSec) {
  if (bytesPerSec < 0) bytesPerSec = 0;
  if (bytesPerSec < 1024) return `${Math.round(bytesPerSec)} B/s`;
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
}

function formatTime(seconds) {
  if (seconds === Infinity || seconds < 0 || !isFinite(seconds)) return '--:--';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  return `${hours}h ${mins}m`;
}

// ============================================================
// Exponential Moving Average (EMA) for smooth speed
// ============================================================

class SpeedEMA {
  constructor(alpha = 0.3) {
    this.alpha = alpha;
    this.value = 0;
    this.initialized = false;
  }

  update(rawSpeed) {
    if (rawSpeed < 0) rawSpeed = 0;
    if (!this.initialized) {
      this.value = rawSpeed;
      this.initialized = true;
    } else {
      this.value = this.alpha * rawSpeed + (1 - this.alpha) * this.value;
    }
    return this.value;
  }

  reset() {
    this.value = 0;
    this.initialized = false;
  }
}

// ============================================================
// File Download Tracker
// ============================================================

class FileDownloadTracker {
  constructor(file) {
    this.name = file.name;
    this.url = file.url;
    this.localPath = null; // set later
    this.totalBytes = 0;
    this.downloadedBytes = 0;
    this.status = 'pending'; // 'pending' | 'downloading' | 'completed' | 'failed' | 'paused'
    this.speed = 0;
    this.startTime = 0;
    this.retries = 0;
    this.lastBytes = 0;
    this.lastTime = Date.now();
    this.ema = new SpeedEMA(0.3);
    this.speedSamples = []; // { time, bytes }
  }

  updateProgress(downloadedBytes, totalBytes) {
    const now = Date.now();
    this.totalBytes = totalBytes;
    this.downloadedBytes = downloadedBytes;

    // Record speed sample
    const bytesDiff = downloadedBytes - this.lastBytes;
    const timeDiff = (now - this.lastTime) / 1000;
    this.lastBytes = downloadedBytes;
    this.lastTime = now;

    if (timeDiff > 0) {
      const rawSpeed = bytesDiff / timeDiff;
      const smoothedSpeed = this.ema.update(rawSpeed);
      this.speed = Math.max(0, smoothedSpeed); // clamp >= 0
    }

    this.speedSamples.push({ time: now, bytes: downloadedBytes });
    const cutoff = now - 10000; // keep last 10 seconds
    this.speedSamples = this.speedSamples.filter(s => s.time > cutoff);
  }

  getProgressPercent() {
    if (this.totalBytes > 0) {
      return Math.round((this.downloadedBytes / this.totalBytes) * 100);
    }
    return 0;
  }

  getETA(totalRemainingBytes, overallSpeed) {
    if (overallSpeed <= 0) return Infinity;
    return totalRemainingBytes / overallSpeed;
  }
}

// ============================================================
// Database Download Service
// ============================================================

export const databaseDownloadService = {
  // Configuration
  MAX_CONCURRENT_DOWNLOADS: 4,
  MIN_CONCURRENT_DOWNLOADS: 2,
  MAX_RETRIES: 4,
  BASE_RETRY_DELAY: 800,
  MAX_RETRY_DELAY: 15000,
  SPEED_WINDOW_MS: 10000,

  // Internal state
  _state: {
    isDownloading: false,
    isPaused: false,
    cancelled: false,
    files: [], // Array of FileDownloadTracker
    overallProgress: 0,
    lastReportedOverall: 0,
    totalBytes: 0,
    downloadedBytes: 0,
    startTime: 0,
    pausedTime: 0,
    currentConcurrency: 4,
    lastOverallBytes: 0,
    lastOverallTime: Date.now(),
    speedEMA: new SpeedEMA(0.3),
    speedSamples: [],
    onProgress: null,
    abortController: null,
    currentFileIndex: 0,
    activeDownloads: 0,
  },

  // ============================================================
  // Path Helpers
  // ============================================================

  getLocalDir() {
    return FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
  },

  getStatePath() {
    return FileSystem.documentDirectory + DOWNLOAD_STATE_KEY + '.json';
  },

  // ============================================================
  // Persistence (AsyncStorage-like via FileSystem)
  // ============================================================

  async getPersistedState() {
    try {
      const info = await FileSystem.getInfoAsync(this.getStatePath());
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(this.getStatePath());
        return JSON.parse(content);
      }
    } catch (e) {
      console.warn('Failed to read persisted state:', e);
    }
    return null;
  },

  async saveState() {
    try {
      const serializable = {
        isDownloading: this._state.isDownloading,
        isPaused: this._state.isPaused,
        cancelled: this._state.cancelled,
        files: this._state.files.map(f => ({
          name: f.name,
          url: f.url,
          totalBytes: f.totalBytes,
          downloadedBytes: f.downloadedBytes,
          status: f.status,
          speed: f.speed,
          startTime: f.startTime,
          retries: f.retries,
          lastBytes: f.lastBytes,
          lastTime: f.lastTime,
        })),
        overallProgress: this._state.overallProgress,
        lastReportedOverall: this._state.lastReportedOverall,
        totalBytes: this._state.totalBytes,
        downloadedBytes: this._state.downloadedBytes,
        startTime: this._state.startTime,
        pausedTime: this._state.pausedTime,
        currentConcurrency: this._state.currentConcurrency,
        lastOverallBytes: this._state.lastOverallBytes,
        lastOverallTime: this._state.lastOverallTime,
      };
      await FileSystem.writeAsStringAsync(this.getStatePath(), JSON.stringify(serializable), {
        encoding: FileSystem.EncodingType.UTF8,
      });
    } catch (e) {
      console.warn('Failed to save state:', e);
    }
  },

  async clearState() {
    try {
      const info = await FileSystem.getInfoAsync(this.getStatePath());
      if (info.exists) {
        await FileSystem.deleteAsync(this.getStatePath(), { idempotent: true });
      }
    } catch (e) {
      console.warn('Failed to clear state:', e);
    }
  },

  // ============================================================
  // Database Status
  // ============================================================

  async isDatabaseReady() {
    try {
      const dir = this.getLocalDir();
      const info = await FileSystem.getInfoAsync(dir);
      if (!info.exists) return false;
      for (const file of CONFIG.dbDownload.files) {
        const fileInfo = await FileSystem.getInfoAsync(dir + file.name);
        if (!fileInfo.exists) return false;
      }
      return true;
    } catch (err) {
      console.error('DB check error:', err);
      return false;
    }
  },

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

  // ============================================================
  // Timing Helpers
  // ============================================================

  sleep(ms, abortSignal) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(resolve, ms);
      if (abortSignal) {
        abortSignal.addEventListener('abort', () => {
          clearTimeout(timeout);
          reject(new Error('Aborted'));
        });
      }
    });
  },

  // ============================================================
  // Speed Calculation (EMA, clamp >= 0)
  // ============================================================

  _calculateOverallSpeed() {
    const now = Date.now();
    const timeDiff = (now - this._state.lastOverallTime) / 1000;
    if (timeDiff <= 0) return 0;

    const bytesDiff = this._state.downloadedBytes - this._state.lastOverallBytes;
    const rawSpeed = bytesDiff / timeDiff;

    // Update tracking
    this._state.lastOverallBytes = this._state.downloadedBytes;
    this._state.lastOverallTime = now;

    // Apply EMA smoothing
    const smoothedSpeed = this._state.speedEMA.update(rawSpeed);

    // Clamp >= 0 (fix negative speed bug)
    return Math.max(0, smoothedSpeed);
  },

  _recordSpeedSample(bytes) {
    const now = Date.now();
    this._state.speedSamples.push({ time: now, bytes });
    const cutoff = now - this.SPEED_WINDOW_MS * 2;
    this._state.speedSamples = this._state.speedSamples.filter(s => s.time > cutoff);
  },

  _adjustConcurrency() {
    const speed = this._calculateOverallSpeed();
    let current = this._state.currentConcurrency;

    // Adaptive: increase concurrency on fast networks, decrease on slow
    if (speed > 2 * 1024 * 1024 && current < this.MAX_CONCURRENT_DOWNLOADS) {
      current = Math.min(current + 1, this.MAX_CONCURRENT_DOWNLOADS);
    } else if (speed < 500 * 1024 && current > this.MIN_CONCURRENT_DOWNLOADS) {
      current = Math.max(current - 1, this.MIN_CONCURRENT_DOWNLOADS);
    }

    this._state.currentConcurrency = current;
    return current;
  },

  // ============================================================
  // Single File Download with Retry
  // ============================================================

  async downloadFileWithProgress(file, dir, onFileProgress, abortSignal) {
    const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
    const localPath = dir + file.name;

    // Find or create file tracker
    let fileState = this._state.files.find(f => f.name === file.name);
    if (!fileState) {
      fileState = new FileDownloadTracker(file);
      fileState.localPath = localPath;
      this._state.files.push(fileState);
    }

    fileState.localPath = localPath;
    const maxRetries = this.MAX_RETRIES;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      // Check cancellation
      if (this._state.cancelled || abortSignal?.aborted) {
        fileState.status = 'paused';
        throw new Error('Download cancelled');
      }

      // Check pause state
      if (this._state.isPaused) {
        fileState.status = 'paused';
        while (this._state.isPaused && !this._state.cancelled && !abortSignal?.aborted) {
          await this.sleep(500, abortSignal);
        }
        if (this._state.cancelled || abortSignal?.aborted) {
          throw new Error('Download cancelled');
        }
      }

      fileState.status = 'downloading';
      fileState.retries = attempt;
      fileState.startTime = Date.now();
      await this.saveState();

      try {
        const downloadResumable = FileSystem.createDownloadResumable(
          remoteUrl,
          localPath,
          {
            md5: false,
            headers: {
              'Accept-Encoding': 'gzip, deflate, br',
              'Connection': 'keep-alive',
              'User-Agent': 'DeenAI/1.0 (DatabaseDownloader)',
            },
          },
          (progress) => {
            // Skip if cancelled or paused
            if (this._state.cancelled || this._state.isPaused || abortSignal?.aborted) return;

            const totalBytes = progress.totalBytesExpectedToWrite;
            const downloadedBytes = progress.totalBytesWritten;

            fileState.updateProgress(downloadedBytes, totalBytes);

            // Record global speed sample
            this._recordSpeedSample(downloadedBytes);

            // Recalculate aggregated totals
            this._state.downloadedBytes = this._state.files.reduce((sum, f) => sum + f.downloadedBytes, 0);
            this._state.totalBytes = this._state.files.reduce((sum, f) => sum + (f.totalBytes || 0), 0);

            // Calculate overall progress from aggregated bytes (MONOTONIC - never backward)
            let overallPercent = 0;
            if (this._state.totalBytes > 0) {
              overallPercent = Math.round((this._state.downloadedBytes / this._state.totalBytes) * 100);
            } else {
              const completedFiles = this._state.files.filter(f => f.status === 'completed').length;
              const totalFiles = this._state.files.length;
              const fileProgress = totalBytes > 0 ? (downloadedBytes / totalBytes) : 0;
              overallPercent = Math.round(((completedFiles + fileProgress) / totalFiles) * 100);
            }

            // ENFORCE MONOTONIC - overall percent NEVER goes backward
            if (overallPercent < this._state.lastReportedOverall) {
              overallPercent = this._state.lastReportedOverall;
            }
            this._state.overallProgress = overallPercent;
            this._state.lastReportedOverall = overallPercent;

            // Calculate ETA from smoothed speed
            const smoothedSpeed = this._calculateOverallSpeed();
            const remainingBytes = this._state.totalBytes - this._state.downloadedBytes;
            const eta = smoothedSpeed > 0 ? remainingBytes / smoothedSpeed : 0;

            // Count active downloads
            const activeCount = this._state.files.filter(f => f.status === 'downloading').length;
            const completedCount = this._state.files.filter(f => f.status === 'completed').length;

            // Build progress callback
            const progressData = {
              overallPercent: this._state.overallProgress,
              currentFile: file.name,
              fileProgress: fileState.getProgressPercent(),
              bytesWritten: this._state.downloadedBytes,
              totalBytes: this._state.totalBytes,
              speed: Math.max(0, smoothedSpeed), // clamp >= 0
              eta: eta,
              downloadedFiles: completedCount,
              totalFiles: this._state.files.length,
              activeDownloads: activeCount,
              fileQueue: this._state.files.map(f => ({
                name: f.name,
                progress: f.getProgressPercent(),
                bytes: f.downloadedBytes,
                total: f.totalBytes,
                speed: Math.max(0, f.speed),
                status: f.status,
              })),
            };

            if (onFileProgress) {
              onFileProgress(progressData);
            }
          }
        );

        const result = await downloadResumable.downloadAsync();

        if (result?.status === 200) {
          fileState.status = 'completed';
          fileState.downloadedBytes = fileState.totalBytes;
          fileState.speed = 0;
          await this.saveState();
          return { success: true, fileName: file.name };
        } else {
          throw new Error(`HTTP ${result?.status}`);
        }
      } catch (error) {
        fileState.status = 'failed';

        if (this._state.cancelled || this._state.isPaused || abortSignal?.aborted) {
          throw new Error('Download cancelled');
        }

        if (attempt < maxRetries) {
          // Exponential backoff with jitter: 800ms → 1.6s → 3.2s → 6.4s (max 15s)
          const baseDelay = Math.min(this.BASE_RETRY_DELAY * Math.pow(2, attempt - 1), this.MAX_RETRY_DELAY);
          const jitter = Math.random() * 1000;
          const delay = baseDelay + jitter;
          console.log(`Retry ${attempt}/${maxRetries} for ${file.name} after ${Math.round(delay)}ms`);
          await this.sleep(delay, abortSignal);
        } else {
          throw error;
        }
      }
    }
  },

  // ============================================================
  // Main Download Orchestrator
  // ============================================================

  async downloadDatabase(onProgress) {
    // Reset state
    this._state = {
      isDownloading: true,
      isPaused: false,
      cancelled: false,
      files: [],
      overallProgress: 0,
      lastReportedOverall: 0,
      totalBytes: 0,
      downloadedBytes: 0,
      startTime: Date.now(),
      pausedTime: 0,
      currentConcurrency: this.MAX_CONCURRENT_DOWNLOADS,
      lastOverallBytes: 0,
      lastOverallTime: Date.now(),
      speedEMA: new SpeedEMA(0.3),
      speedSamples: [],
      onProgress: onProgress,
      abortController: new AbortController(),
      currentFileIndex: 0,
      activeDownloads: 0,
    };

    this._state.onProgress = onProgress;

    const dir = this.getLocalDir();
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

    const files = CONFIG.dbDownload.files;

    // Initialize file trackers - check which already exist locally
    for (const file of files) {
      const localPath = dir + file.name;
      const info = await FileSystem.getInfoAsync(localPath);
      const tracker = new FileDownloadTracker(file);
      tracker.localPath = localPath;

      if (info.exists) {
        tracker.totalBytes = info.size || 0;
        tracker.downloadedBytes = info.size || 0;
        tracker.status = 'completed';
      }

      this._state.files.push(tracker);
      if (info.exists) {
        this._state.totalBytes += info.size || 0;
        this._state.downloadedBytes += info.size || 0;
      }
    }

    const filesToDownload = this._state.files.filter(f => f.status !== 'completed');
    const completedCount = this._state.files.filter(f => f.status === 'completed').length;

    // Report initial progress for already-completed files
    if (onProgress && completedCount > 0) {
      const configTotalBytes = CONFIG.dbDownload.files.reduce((sum, f) => sum + (f.size || 0), 0);
      const overallPercent = configTotalBytes > 0
        ? Math.round((this._state.downloadedBytes / configTotalBytes) * 100)
        : Math.round((completedCount / files.length) * 100);

      this._state.overallProgress = overallPercent;
      this._state.lastReportedOverall = overallPercent;

      onProgress({
        overallPercent: this._state.overallProgress,
        currentFile: 'Resuming...',
        fileProgress: 100,
        bytesWritten: this._state.downloadedBytes,
        totalBytes: this._state.totalBytes,
        speed: 0,
        eta: 0,
        downloadedFiles: completedCount,
        totalFiles: files.length,
        activeDownloads: 0,
        fileQueue: this._state.files.map(f => ({
          name: f.name,
          progress: f.getProgressPercent(),
          bytes: f.downloadedBytes,
          total: f.totalBytes,
          speed: 0,
          status: f.status,
        })),
      });
    }

    // If all files already completed, return success
    if (filesToDownload.length === 0) {
      this._state.isDownloading = false;
      await this.saveState();
      return { success: true, dir };
    }

    // Parallel download processor with adaptive concurrency
    let fileIndex = 0;

    const processBatch = async () => {
      while (fileIndex < filesToDownload.length && !this._state.cancelled) {
        // Adjust concurrency based on network speed
        const concurrency = this._adjustConcurrency();

        // Wait if paused
        if (this._state.isPaused) {
          await this.sleep(500);
          continue;
        }

        // Take a batch of files
        const batch = filesToDownload.slice(fileIndex, fileIndex + concurrency);
        fileIndex += concurrency;

        // Download batch in parallel
        const promises = batch.map(file =>
          this.downloadFileWithProgress(file, dir, onProgress, this._state.abortController.signal)
            .catch(err => ({ success: false, fileName: file.name, error: err.message }))
        );

        const results = await Promise.all(promises);

        for (const result of results) {
          if (!result.success && !this._state.cancelled) {
            console.error(`Download failed: ${result.fileName} - ${result.error}`);
          }
        }

        // Re-adjust concurrency after batch
        this._adjustConcurrency();
      }
    };

    // Start 2 batch processors for parallel processing
    const batchProcessors = Array.from({ length: 2 }, () => processBatch());
    await Promise.all(batchProcessors);

    this._state.isDownloading = false;
    await this.saveState();

    if (this._state.cancelled) {
      return { success: false, cancelled: true, dir };
    }

    const failed = this._state.files.filter(f => f.status === 'failed');
    if (failed.length > 0) {
      return { success: false, error: `${failed.length} files failed`, dir };
    }

    return { success: true, dir };
  },

  // ============================================================
  // Pause / Resume / Cancel
  // ============================================================

  pauseDownload() {
    this._state.isPaused = true;
    this._state.pausedTime = Date.now();
    this.saveState();
  },

  resumeDownload() {
    this._state.isPaused = false;
    this.saveState();
  },

  cancelDownload() {
    this._state.cancelled = true;
    this._state.isDownloading = false;
    this._state.isPaused = false;
    if (this._state.abortController) {
      try {
        this._state.abortController.abort();
      } catch (e) {
        // ignore
      }
    }
    this.saveState();
  },

  // ============================================================
  // State Accessors
  // ============================================================

  getCurrentState() {
    return { ...this._state };
  },

  async readFile(fileName) {
    const path = this.getLocalDir() + fileName;
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) throw new Error('File not found: ' + fileName);
    return await FileSystem.readAsStringAsync(path);
  },

  async deleteDatabase() {
    const dir = this.getLocalDir();
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
    await this.clearState();
    this._state = {
      isDownloading: false,
      isPaused: false,
      cancelled: false,
      files: [],
      overallProgress: 0,
      lastReportedOverall: 0,
      totalBytes: 0,
      downloadedBytes: 0,
      startTime: 0,
      pausedTime: 0,
      currentConcurrency: this.MAX_CONCURRENT_DOWNLOADS,
      lastOverallBytes: 0,
      lastOverallTime: Date.now(),
      speedEMA: new SpeedEMA(0.3),
      speedSamples: [],
      onProgress: null,
      abortController: null,
      currentFileIndex: 0,
      activeDownloads: 0,
    };
  },
};

export { formatBytes, formatSpeed, formatTime };

export default databaseDownloadService;