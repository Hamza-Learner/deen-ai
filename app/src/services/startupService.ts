/**
 * Deen.ai Startup Service
 * 
 * Single-flight initialization orchestrator for the Splash Screen.
 * Runs concurrently with the wordmark animation.
 * 
 * Responsibilities:
 *   1. Load theme preference from AsyncStorage
 *   2. Check database readiness using existing databaseDownloadService
 *   3. Determine navigation destination (Downloading or Chat)
 *   4. Provide retryable error state
 * 
 * Does NOT:
 *   - Load embeddings into memory
 *   - Call NVIDIA APIs
 *   - Download database files
 *   - Run RAG queries
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { databaseDownloadService } from './databaseDownloadService';

export type StartupDestination = 'Downloading' | 'Chat';

export interface StartupResult {
  destination: StartupDestination;
  error?: string;
}

// Single-flight initialization promise
let initializationPromise: Promise<StartupResult> | null = null;
let initializationTimestamp = 0;

/**
 * Initialize the app on startup.
 * Single-flight: subsequent calls return the same promise.
 * Safe for React 18 Strict Mode double-invocation.
 */
export async function initializeStartup(): Promise<StartupResult> {
  // Return existing promise if already running
  if (initializationPromise) {
    return initializationPromise;
  }

  const startTime = Date.now();
  initializationTimestamp = startTime;

  initializationPromise = (async () => {
    try {
      // Step 1: Load theme preference (non-blocking, fire and forget)
      // Theme is loaded separately via ThemeProvider; we just acknowledge it here
      let themeMode: string | null = null;
      try {
        themeMode = await AsyncStorage.getItem('@deen_ai_theme_mode');
      } catch (error) {
        console.warn('Failed to read theme preference:', error);
      }

      // Step 2: Check database readiness using existing service
      // This performs lightweight file existence checks only - no memory-heavy operations
      const dbReady = await databaseDownloadService.isDatabaseReady();

      if (!dbReady) {
        return {
          destination: 'Downloading',
        };
      }

      return {
        destination: 'Chat',
      };
    } catch (error) {
      return {
        destination: 'Downloading',
        error: error instanceof Error ? error.message : 'Initialization failed',
      };
    } finally {
      // Reset single-flight promise so a fresh initialization can occur
      // when genuinely required (e.g., after database deletion/re-download)
      initializationPromise = null;
    }
  })();

  return initializationPromise;
}

/**
 * Reset the single-flight promise (for testing or re-initialization).
 * Not used in normal app flow.
 */
export function resetInitialization(): void {
  initializationPromise = null;
  initializationTimestamp = 0;
}

/**
 * Check if initialization has already been called.
 */
export function isInitializationRunning(): boolean {
  return initializationPromise !== null;
}

/**
 * Get the database directory path for display purposes.
 */
export function getDatabaseDir(): string {
  return databaseDownloadService.getLocalDir();
}

/**
 * Get the current download progress percentage (0-100).
 * Used for informational display if needed.
 */
export async function getDatabaseProgress(): Promise<number> {
  try {
    return await databaseDownloadService.getProgress();
  } catch (error) {
    return 0;
  }
}
