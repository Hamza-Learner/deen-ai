import { FileSystem } from 'expo-file-system';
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
   * onProgress: (percent) => void
   */
  async downloadDatabase(onProgress) {
    const dir = this.getLocalDir();
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });

    for (let i = 0; i < CONFIG.dbDownload.files.length; i++) {
      const file = CONFIG.dbDownload.files[i];
      const remoteUrl = CONFIG.dbDownload.baseUrl + file.url;
      const localPath = dir + file.name;

      // Skip if already exists
      const exists = (await FileSystem.getInfoAsync(localPath)).exists;
      if (exists) {
        if (onProgress) onProgress(Math.round(((i + 1) / CONFIG.dbDownload.files.length) * 100));
        continue;
      }

      const res = await FileSystem.downloadAsync(remoteUrl, localPath, {
        md5: false,
      });

      if (res.statusCode !== 200) {
        throw new Error(`Download failed for ${file.name}: status ${res.statusCode}`);
      }

      if (onProgress) {
        onProgress(Math.round(((i + 1) / CONFIG.dbDownload.files.length) * 100));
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
