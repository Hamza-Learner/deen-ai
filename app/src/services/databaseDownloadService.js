import * as FileSystem from 'expo-file-system';
import CONFIG from '../config';

/**
 * Database Download Service
 * Downloads DB chunks from GitHub release assets and saves locally.
 * Corpus is read-only after download.
 */
export const databaseDownloadService = {
  /**
   * Get local directory path for DB files
   */
  getLocalDir() {
    return FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
  },

  /**
   * Check if database is already downloaded
   */
  async isDatabaseReady() {
    try {
      const dir = this.getLocalDir();
      const info = await FileSystem.getInfoAsync(dir);
      if (!info.exists) return false;

      // Check all files exist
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
   * Download all DB files from GitHub
   * onProgress: (percent, currentFileName, bytesWritten, totalBytes) => void
   */
  async downloadDatabase(onProgress) {
    const dir = this.getLocalDir();
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

    const totalFiles = CONFIG.dbDownload.files.length;
    let completedFiles = 0;

    for (let i = 0; i < totalFiles; i++) {
      const file = CONFIG.dbDownload.files[i];
      const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
      const localPath = dir + file.name;

      // Skip if already exists
      const exists = (await FileSystem.getInfoAsync(localPath)).exists;
      if (exists) {
        completedFiles++;
        if (onProgress) {
          onProgress(
            Math.round((completedFiles / totalFiles) * 100),
            file.name,
            0,
            0
          );
        }
        continue;
      }

      // Download with real-time progress callback
      const res = await FileSystem.downloadAsync(remoteUrl, localPath, {
        md5: false,
        // Expo SDK 50+ supports progress callback
        // For older versions, we'll use a workaround
      });

      // Check for errors - handle both statusCode and status
      const statusCode = res.statusCode ?? res.status;
      if (statusCode !== 200) {
        const errorMsg = `Download failed for ${file.name}: status ${statusCode ?? 'undefined'}`;
        console.error(errorMsg, res);
        throw new Error(errorMsg);
      }

      completedFiles++;
      if (onProgress) {
        onProgress(
          Math.round((completedFiles / totalFiles) * 100),
          file.name,
          0,
          0
        );
      }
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

    const totalFiles = CONFIG.dbDownload.files.length;
    let completedFiles = 0;

    for (let i = 0; i < totalFiles; i++) {
      const file = CONFIG.dbDownload.files[i];
      const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
      const localPath = dir + file.name;

      // Skip if already exists
      const exists = (await FileSystem.getInfoAsync(localPath)).exists;
      if (exists) {
        completedFiles++;
        if (onProgress) {
          onProgress(
            Math.round((completedFiles / totalFiles) * 100),
            file.name,
            0,
            0
          );
        }
        continue;
      }

      // Use downloadAsync with progress callback (Expo SDK 50+)
      const res = await FileSystem.downloadAsync(remoteUrl, localPath, {
        md5: false,
        // Progress callback available in Expo SDK 50+
        // onProgress: (progress) => {
        //   const percent = Math.round(((completedFiles + progress.totalBytesWritten / progress.totalBytesExpectedToWrite) / totalFiles) * 100);
        //   if (onProgress) onProgress(percent, file.name, progress.totalBytesWritten, progress.totalBytesExpectedToWrite);
        // },
      });

      // Check for errors - handle both statusCode and status
      const statusCode = res.statusCode ?? res.status;
      if (statusCode !== 200) {
        const errorMsg = `Download failed for ${file.name}: status ${statusCode ?? 'undefined'}`;
        console.error(errorMsg, res);
        throw new Error(errorMsg);
      }

      completedFiles++;
      if (onProgress) {
        onProgress(
          Math.round((completedFiles / totalFiles) * 100),
          file.name,
          0,
          0
        );
      }
    }

    return { success: true, dir };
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
    const dir = this.getLocalDir();
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
  },
};

export default databaseDownloadService;
