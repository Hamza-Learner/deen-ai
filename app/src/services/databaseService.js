import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CONFIG from '../config';
import { databaseDownloadService } from './databaseDownloadService';

const CONVERSATIONS_PATH = FileSystem.documentDirectory + 'conversations.json';
const MESSAGES_PATH = FileSystem.documentDirectory + 'messages.json';
const DRAFTS_PATH = FileSystem.documentDirectory + 'drafts.json';

export class DatabaseService {
  constructor() {
    this.embeddings = [];
    this.corpusMap = new Map();
    this.isLoaded = false;
    this.index = [];
    this.shards = [];
    this.indexLoaded = false;
    this._indexPromise = null;
    this._urgentIndex = false;
    this.conversations = [];
    this.messages = new Map();
    this.drafts = new Map();
    this._conversationsLoaded = false;
    this._messagesLoaded = false;
    this._persistQueue = Promise.resolve();
  }

  _enqueuePersist(fn) {
    const next = this._persistQueue.then(fn, fn);
    this._persistQueue = next.catch(() => {});
    return next;
  }

  async init() {
    await this.loadConversations();
    await this.loadMessages();
    await this.loadDrafts();
  }

  async checkDatabaseExists() {
    return databaseDownloadService.isDatabaseReady();
  }

  async isDatabaseReady() {
    return databaseDownloadService.isDatabaseReady();
  }

  async clearCache() {
    this.embeddings = [];
    this.corpusMap.clear();
    this.isLoaded = false;
  }

  async deleteDatabase() {
    await this.clearCache();
    this.index = [];
    this.shards = [];
    this.indexLoaded = false;
    try {
      await AsyncStorage.removeItem('@deen_ai_db_ready_v1');
    } catch {}
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir;
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
  }

  /**
   * Load embeddings from local files (single file or parts)
   */
  async loadEmbeddings(limit = null, onLoadProgress) {
    if (this.isLoaded && !limit) return this.embeddings;

    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const files = CONFIG.dbDownload.files;
    const embeddings = [];
    let partsLoaded = false;

    // First pass: check if any part_N.jsonl files exist (to skip the combined copy)
    const partFiles = files.filter((f) => /part_\d+\.jsonl$/.test(f.name));
    for (const pf of partFiles) {
      const info = await FileSystem.getInfoAsync(dir + pf.name);
      if (info.exists) {
        partsLoaded = true;
        break;
      }
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Skip combined embeddings_300dims.jsonl if parts were already loaded
      if (partsLoaded && file.name === 'embeddings_300dims.jsonl') {
        continue;
      }

      const path = dir + file.name;
      const info = await FileSystem.getInfoAsync(path);
      if (!info.exists) continue;

      try {
        const content = await FileSystem.readAsStringAsync(path);
        const lines = content.split('\n').filter((line) => line.trim());

        for (let j = 0; j < lines.length; j++) {
          if (limit && embeddings.length >= limit) break;
          try {
            const obj = JSON.parse(lines[j]);
            if (obj.embedding && Array.isArray(obj.embedding)) {
              embeddings.push({
                chunk_id: obj.chunk_id,
                source: obj.source,
                doc_id: obj.doc_id,
                text: obj.text,
                topic: obj.topic,
                embedding: obj.embedding,
                surah_id: obj.surah_id,
                ayat_number: obj.ayat_number,
              });
            }
          } catch (err) {
            // Skip malformed lines
          }
        }

        if (limit && embeddings.length >= limit) break;
      } catch (err) {
        console.warn('Failed to read ' + file.name, err.message);
      }

      // Report load progress for the thinking trace
      if (onLoadProgress) {
        onLoadProgress(i + 1, files.length, file.name);
      }

      // Yield to event loop so UI animations & Stop button stay smooth
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    this.embeddings = embeddings;
    this.isLoaded = true;
    return embeddings;
  }

  async loadCorpus() {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const corpusPath = dir + 'full_corpus.jsonl';
    const info = await FileSystem.getInfoAsync(corpusPath);
    if (!info.exists) return;

    try {
      const content = await FileSystem.readAsStringAsync(corpusPath);
      const lines = content.split('\n').filter((line) => line.trim());

      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          if (obj.chunk_id) {
            this.corpusMap.set(obj.chunk_id, obj);
          }
        } catch (err) {
          // Skip
        }
      }
    } catch (err) {
      console.warn('Failed to load corpus', err.message);
    }
  }

  static _computeInvNorm(vec) {
    let normSq = 0;
    for (let i = 0; i < vec.length; i++) {
      const v = vec[i];
      normSq += v * v;
    }
    return normSq > 0 ? 1 / Math.sqrt(normSq) : 0;
  }

  cosineSimilarity(vecA, vecB, invNormA = null, invNormB = null) {
    let dotProduct = 0;
    if (invNormA !== null && invNormB !== null) {
      if (invNormA === 0 || invNormB === 0) return 0;
      for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
      }
      return dotProduct * invNormA * invNormB;
    }
    let normA = 0, normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  promoteIndexPriority() {
    this._urgentIndex = true;
  }

  /**
   * Build compact Int8-quantized flat shards in RAM (~60 MB total instead of 300+ MB).
   * Supports cooperative background yielding so UI/navigation taps stay instant (<30ms).
   */
  async buildIndex(onLoadProgress, options = {}) {
    const background = Boolean(options && options.background);
    if (!background) {
      this._urgentIndex = true;
    }
    if (this.indexLoaded && this.shards.length > 0) {
      return this.shards.reduce((sum, s) => sum + s.count, 0);
    }
    if (this._indexPromise) {
      return await this._indexPromise;
    }
    this._indexPromise = this._buildIndexInternal(onLoadProgress, background);
    try {
      return await this._indexPromise;
    } finally {
      this._indexPromise = null;
      this._urgentIndex = false;
    }
  }

  static _quantizeIntoShard(flatFloatVecs, count, dim) {
    const vectors = new Int8Array(count * dim);
    for (let i = 0; i < count; i++) {
      const vec = flatFloatVecs[i];
      let normSq = 0;
      for (let k = 0; k < dim; k++) {
        const val = vec[k];
        normSq += val * val;
      }
      const invScale = normSq > 0 ? 127 / Math.sqrt(normSq) : 0;
      const off = i * dim;
      for (let k = 0; k < dim; k++) {
        const q = Math.round(vec[k] * invScale);
        vectors[off + k] = q > 127 ? 127 : q < -127 ? -127 : q;
      }
    }
    return vectors;
  }

  async _loadPartShard(file, fileIdx) {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const { q8Vec, q8Meta, vec, meta: metaPath, texts: textsPath } = await this.getCachePath(file.name);

    // 1. Fast path: .q8.b64 + .q8meta.json (~3 MB/part)
    try {
      const [vInfo, mInfo] = await Promise.all([
        FileSystem.getInfoAsync(q8Vec),
        FileSystem.getInfoAsync(q8Meta),
      ]);
      if (vInfo.exists && mInfo.exists) {
        const [b64, metaRaw] = await Promise.all([
          FileSystem.readAsStringAsync(q8Vec, { encoding: 'utf8' }),
          FileSystem.readAsStringAsync(q8Meta, { encoding: 'utf8' }),
        ]);
        const metaObj = JSON.parse(metaRaw);
        const bytes = DatabaseService._base64Decode(b64);
        const vectors = new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const lineIndices = new Int32Array(metaObj.lineIndices);
        return {
          fileIdx: metaObj.fileIdx ?? fileIdx,
          count: lineIndices.length,
          dim: metaObj.dim || 300,
          vectors,
          lineIndices,
        };
      }
    } catch (err) {}

    // 2. Legacy migration: convert existing .vec.b64 -> .q8.b64 without parsing JSONL
    try {
      const [oldV, oldM] = await Promise.all([
        FileSystem.getInfoAsync(vec),
        FileSystem.getInfoAsync(metaPath),
      ]);
      if (oldV.exists && oldM.exists) {
        const [b64, metaRaw] = await Promise.all([
          FileSystem.readAsStringAsync(vec, { encoding: 'utf8' }),
          FileSystem.readAsStringAsync(metaPath, { encoding: 'utf8' }),
        ]);
        const meta = JSON.parse(metaRaw);
        const bytes = DatabaseService._base64Decode(b64);
        const combined = new Float32Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 4));
        const dim = meta[0]?.dim || 300;
        const count = meta.length;
        const vectors = new Int8Array(count * dim);
        const lineIndices = new Int32Array(count);

        let srcOff = 0;
        for (let idx = 0; idx < count; idx++) {
          lineIndices[idx] = meta[idx].lineIdx;
          let normSq = 0;
          for (let k = 0; k < dim; k++) {
            const val = combined[srcOff + k];
            normSq += val * val;
          }
          const invScale = normSq > 0 ? 127 / Math.sqrt(normSq) : 0;
          const dstOff = idx * dim;
          for (let k = 0; k < dim; k++) {
            const q = Math.round(combined[srcOff + k] * invScale);
            vectors[dstOff + k] = q > 127 ? 127 : q < -127 ? -127 : q;
          }
          srcOff += dim;
        }

        const shard = { fileIdx, count, dim, vectors, lineIndices };
        await this._writeQ8CacheAsync(file.name, shard);
        return shard;
      }
    } catch (err) {}

    // 3. First-time JSONL parse -> creates BOTH .q8.b64 AND .texts.json (chunked to prevent JS freeze)
    const path = dir + file.name;
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return null;

    try {
      let content = await FileSystem.readAsStringAsync(path);
      let lines = content.split('\n').filter((line) => line.trim());
      content = null;

      const vecs = [];
      const lineIdxList = [];
      const compactRows = new Array(lines.length);
      let dim = 300;

      for (let j = 0; j < lines.length; j++) {
        try {
          const obj = JSON.parse(lines[j]);
          compactRows[j] = [obj.chunk_id || '', obj.source || 'Islamic Source', obj.topic || '', obj.text || ''];
          if (obj.embedding && Array.isArray(obj.embedding)) {
            dim = obj.embedding.length || dim;
            vecs.push(obj.embedding);
            lineIdxList.push(j);
          }
        } catch (err) {}
        if (j > 0 && j % 400 === 0) {
          await new Promise((resolve) => setTimeout(resolve, this._urgentIndex ? 0 : 12));
        }
      }
      lines = null;

      if (compactRows.length > 0) {
        try {
          await FileSystem.writeAsStringAsync(textsPath, JSON.stringify(compactRows));
        } catch (err) {}
      }

      if (vecs.length === 0) return null;
      const vectors = DatabaseService._quantizeIntoShard(vecs, vecs.length, dim);
      const lineIndices = new Int32Array(lineIdxList);
      const shard = { fileIdx, count: lineIdxList.length, dim, vectors, lineIndices };
      await this._writeQ8CacheAsync(file.name, shard);
      return shard;
    } catch (err) {
      console.warn('Failed to index ' + file.name, err.message);
      return null;
    }
  }

  async _writeQ8CacheAsync(partName, shard) {
    try {
      const { q8Vec, q8Meta } = await this.getCachePath(partName);
      const bytes = new Uint8Array(shard.vectors.buffer, shard.vectors.byteOffset, shard.vectors.byteLength);
      const b64 = DatabaseService._base64Encode(bytes);
      await FileSystem.writeAsStringAsync(
        q8Meta,
        JSON.stringify({
          fileIdx: shard.fileIdx,
          dim: shard.dim,
          lineIndices: Array.from(shard.lineIndices),
        }),
        { encoding: 'utf8' }
      );
      await FileSystem.writeAsStringAsync(q8Vec, b64, { encoding: 'utf8' });
    } catch (err) {
      console.warn('Q8 cache write failed for ' + partName, err.message);
    }
  }

  async _buildIndexInternal(onLoadProgress, background = false) {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const files = CONFIG.dbDownload.files;

    const partFiles = files.filter((f) => /part_\d+\.jsonl$/.test(f.name));
    const existenceChecks = await Promise.all(
      partFiles.map((pf) => FileSystem.getInfoAsync(dir + pf.name).then((r) => r.exists))
    );
    const partsLoaded = existenceChecks.some(Boolean);

    const activeIndices = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (partsLoaded && file.name === 'embeddings_300dims.jsonl') continue;
      if (file.name === 'full_corpus.jsonl') continue;
      activeIndices.push(i);
    }

    this.shards = [];
    this.index = [];
    let totalVectors = 0;

    // Load 1 shard at a time and yield to UI thread between shards to prevent UI/nav lag
    for (let b = 0; b < activeIndices.length; b++) {
      const idx = activeIndices[b];
      const shard = await this._loadPartShard(files[idx], idx);
      if (shard && shard.count > 0) {
        this.shards.push(shard);
        totalVectors += shard.count;
      }
      if (onLoadProgress) {
        onLoadProgress(b + 1, activeIndices.length, files[idx].name);
      }
      const pauseMs = background && !this._urgentIndex ? 32 : 0;
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }

    this.indexLoaded = true;
    return totalVectors;
  }

  // ============================================================
  // Binary / base64 cache for corpus index
  // ============================================================
  async getCachePath(partName) {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const base = partName.replace(/\.jsonl$/, '');
    return {
      vec: dir + base + '.vec.b64',
      meta: dir + base + '.meta.json',
      q8Vec: dir + base + '.q8.b64',
      q8Meta: dir + base + '.q8meta.json',
      texts: dir + base + '.texts.json',
    };
  }

  // Simple base64 encode (Hermes-compatible)
  static _base64Encode(bytes) {
    const CHUNK_SIZE = 0x2000;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
      const chunk = bytes.subarray(i, i + CHUNK_SIZE);
      if (typeof btoa !== 'undefined') {
        result += btoa(String.fromCharCode.apply(null, chunk));
      } else {
        result += DatabaseService._manualBase64(chunk);
      }
    }
    return result;
  }

  static _manualBase64(bytes) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const b0 = bytes[i];
      const has1 = i + 1 < bytes.length;
      const has2 = i + 2 < bytes.length;
      const b1 = has1 ? bytes[i + 1] : 0;
      const b2 = has2 ? bytes[i + 2] : 0;
      const triple = (b0 << 16) | (b1 << 8) | b2;
      result += chars[(triple >> 18) & 0x3F];
      result += chars[(triple >> 12) & 0x3F];
      result += has1 ? chars[(triple >> 6) & 0x3F] : '=';
      result += has2 ? chars[triple & 0x3F] : '=';
    }
    return result;
  }

  static _getBase64Lut() {
    if (!DatabaseService._b64Lut) {
      const lut = new Uint8Array(256);
      lut.fill(255);
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      for (let i = 0; i < chars.length; i++) {
        lut[chars.charCodeAt(i)] = i;
      }
      DatabaseService._b64Lut = lut;
    }
    return DatabaseService._b64Lut;
  }

  // Fast base64 decode (uses native atob or O(N) lookup table without regex/push)
  static _base64Decode(str) {
    if (typeof atob !== 'undefined') {
      const bin = atob(str);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      let i = 0;
      for (; i + 3 < len; i += 4) {
        bytes[i] = bin.charCodeAt(i);
        bytes[i + 1] = bin.charCodeAt(i + 1);
        bytes[i + 2] = bin.charCodeAt(i + 2);
        bytes[i + 3] = bin.charCodeAt(i + 3);
      }
      for (; i < len; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes;
    }
    const lut = DatabaseService._getBase64Lut();
    const len = str.length;
    let pad = 0;
    if (len >= 2) {
      if (str[len - 1] === '=') pad++;
      if (str[len - 2] === '=') pad++;
    }
    const maxBytes = ((len >> 2) * 3) - pad;
    const bytes = new Uint8Array(Math.max(0, maxBytes));
    let outIdx = 0;
    for (let i = 0; i + 3 < len; i += 4) {
      const b0 = lut[str.charCodeAt(i) & 255];
      const b1 = lut[str.charCodeAt(i + 1) & 255];
      const c2 = str.charCodeAt(i + 2);
      const c3 = str.charCodeAt(i + 3);
      const b2 = c2 === 61 ? 0 : lut[c2 & 255];
      const b3 = c3 === 61 ? 0 : lut[c3 & 255];
      const triple = (b0 << 18) | (b1 << 12) | (b2 << 6) | b3;
      if (outIdx < bytes.length) bytes[outIdx++] = (triple >> 16) & 0xFF;
      if (c2 !== 61 && outIdx < bytes.length) bytes[outIdx++] = (triple >> 8) & 0xFF;
      if (c3 !== 61 && outIdx < bytes.length) bytes[outIdx++] = triple & 0xFF;
    }
    return bytes;
  }

  async writeCache(partName, vecs, meta) {
    try {
      const { vec, meta: metaPath } = await this.getCachePath(partName);
      const totalLen = vecs.reduce((sum, v) => sum + v.length, 0);
      const combined = new Float32Array(totalLen);
      let offset = 0;
      for (const v of vecs) {
        combined.set(v, offset);
        offset += v.length;
      }
      const bytes = new Uint8Array(combined.buffer);
      const b64 = DatabaseService._base64Encode(bytes);
      await FileSystem.writeAsStringAsync(metaPath, JSON.stringify(meta), { encoding: 'utf8' });
      await FileSystem.writeAsStringAsync(vec, b64, { encoding: 'utf8' });
    } catch (err) {
      console.warn('Cache write failed for ' + partName, err.message);
    }
  }

  async readCache(partName) {
    try {
      const { vec, meta: metaPath } = await this.getCachePath(partName);
      const vecInfo = await FileSystem.getInfoAsync(vec);
      const metaInfo = await FileSystem.getInfoAsync(metaPath);
      if (!vecInfo.exists || !metaInfo.exists) return null;

      const b64 = await FileSystem.readAsStringAsync(vec, { encoding: 'utf8' });
      const meta = JSON.parse(await FileSystem.readAsStringAsync(metaPath, { encoding: 'utf8' }));

      const bytes = DatabaseService._base64Decode(b64);
      const combined = new Float32Array(bytes.buffer);

      const entries = [];
      let offset = 0;
      for (const m of meta) {
        const vec = combined.subarray(offset, offset + m.dim);
        entries.push({
          fileIdx: m.fileIdx,
          lineIdx: m.lineIdx,
          source: m.source,
          topic: m.topic || '',
          vec,
          invNorm: DatabaseService._computeInvNorm(vec),
        });
        offset += m.dim;
      }
      return entries;
    } catch (err) {
      console.warn('Cache read failed for ' + partName, err.message);
      return null;
    }
  }

  /**
   * Read full text for a specific { fileIdx, lineIdx } from disk.
   * Only called for the final Top-50 matches — minimal disk I/O.
   */
  async readLineText(fileIdx, lineIdx) {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const files = CONFIG.dbDownload.files;
    const file = files[fileIdx];
    if (!file) return null;

    const path = dir + file.name;
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return null;

    try {
      let content = await FileSystem.readAsStringAsync(path);
      let lines = content.split('\n').filter((line) => line.trim());
      const lineText = lines[lineIdx];
      content = null;
      lines = null;

      if (!lineText) return null;

      try {
        const obj = JSON.parse(lineText);
        return {
          chunk_id: obj.chunk_id,
          source: obj.source || 'Islamic Source',
          doc_id: obj.doc_id,
          text: obj.text,
          topic: obj.topic || '',
          surah_id: obj.surah_id,
          ayat_number: obj.ayat_number,
        };
      } catch (err) {
        return null;
      }
    } catch (err) {
      console.warn('Failed to read ' + file.name, err.message);
      return null;
    }
  }

  async readLinesBatch(fileIdx, lineIndices) {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const files = CONFIG.dbDownload.files;
    const file = files[fileIdx];
    const map = new Map();
    if (!file) return map;

    const base = file.name.replace(/\.jsonl$/, '');
    const textsCachePath = dir + base + '.texts.json';

    // Fast path: read compact .texts.json sidecar (~3 MB instead of 45 MB JSONL)
    try {
      const cacheInfo = await FileSystem.getInfoAsync(textsCachePath);
      if (cacheInfo.exists) {
        const rawCache = await FileSystem.readAsStringAsync(textsCachePath);
        const rows = JSON.parse(rawCache);
        for (const lineIdx of lineIndices) {
          const row = rows[lineIdx];
          if (row) {
            map.set(lineIdx, {
              chunk_id: row[0],
              source: row[1] || 'Islamic Source',
              topic: row[2] || '',
              text: row[3] || '',
            });
          }
        }
        return map;
      }
    } catch (err) {
      // Fallback to JSONL below
    }

    const path = dir + file.name;
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return map;

    try {
      let content = await FileSystem.readAsStringAsync(path);
      let lines = content.split('\n').filter((line) => line.trim());
      content = null;

      // Build compact .texts.json sidecar while reading so future queries are ~10x faster
      const wanted = new Set(lineIndices);
      const compactRows = new Array(lines.length);
      for (let idx = 0; idx < lines.length; idx++) {
        try {
          const obj = JSON.parse(lines[idx]);
          const row = [obj.chunk_id || '', obj.source || 'Islamic Source', obj.topic || '', obj.text || ''];
          compactRows[idx] = row;
          if (wanted.has(idx)) {
            map.set(idx, {
              chunk_id: obj.chunk_id,
              source: obj.source || 'Islamic Source',
              doc_id: obj.doc_id,
              text: obj.text,
              topic: obj.topic || '',
              surah_id: obj.surah_id,
              ayat_number: obj.ayat_number,
            });
          }
        } catch (err) {}
      }
      lines = null;

      // Persist compact texts sidecar asynchronously without blocking current response
      FileSystem.writeAsStringAsync(textsCachePath, JSON.stringify(compactRows)).catch(() => {});
    } catch (err) {
      console.warn('Failed to batch read ' + file.name, err.message);
    }
    return map;
  }

  /**
   * Ultra-fast unrolled Int8 shard search (<0.4s across 200k vectors) + parallel .texts.json hydration
   */
  async search(queryEmbedding, topK = 50, threshold = 0.45, onLoadProgress, signal) {
    const checkAborted = () => {
      if (signal?.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }
    };
    checkAborted();
    this.promoteIndexPriority();
    if (!this.indexLoaded || this.shards.length === 0) {
      await this.buildIndex(onLoadProgress, { background: false });
    }
    checkAborted();

    if (this.shards.length === 0) return [];

    const qLen = queryEmbedding.length;
    let qNormSq = 0;
    for (let k = 0; k < qLen; k++) {
      const v = queryEmbedding[k];
      qNormSq += v * v;
    }
    if (qNormSq === 0) return [];

    const qInvScale = 127 / Math.sqrt(qNormSq);
    const qInt = new Int32Array(qLen);
    for (let k = 0; k < qLen; k++) {
      const q = Math.round(queryEmbedding[k] * qInvScale);
      qInt[k] = q > 127 ? 127 : q < -127 ? -127 : q;
    }

    const invDotScale = 1 / 16129; // 1 / (127 * 127)
    const fallbackFloor = Math.min(threshold, 0.30);
    const scored = [];
    const fallbackScored = [];

    for (let s = 0; s < this.shards.length; s++) {
      const shard = this.shards[s];
      const { fileIdx, count, dim, vectors, lineIndices } = shard;
      const limit = Math.min(dim, qLen);

      for (let i = 0, off = 0; i < count; i++, off += dim) {
        let dot = 0;
        let k = 0;
        for (; k + 9 < limit; k += 10) {
          dot +=
            qInt[k] * vectors[off + k] +
            qInt[k + 1] * vectors[off + k + 1] +
            qInt[k + 2] * vectors[off + k + 2] +
            qInt[k + 3] * vectors[off + k + 3] +
            qInt[k + 4] * vectors[off + k + 4] +
            qInt[k + 5] * vectors[off + k + 5] +
            qInt[k + 6] * vectors[off + k + 6] +
            qInt[k + 7] * vectors[off + k + 7] +
            qInt[k + 8] * vectors[off + k + 8] +
            qInt[k + 9] * vectors[off + k + 9];
        }
        for (; k < limit; k++) {
          dot += qInt[k] * vectors[off + k];
        }

        const sim = dot * invDotScale;
        if (sim >= threshold) {
          scored.push({ fileIdx, lineIdx: lineIndices[i], similarity: sim });
        } else if (scored.length < 18 && sim >= fallbackFloor) {
          fallbackScored.push({ fileIdx, lineIdx: lineIndices[i], similarity: sim });
        }
      }

      if (s % 4 === 3) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        checkAborted();
      }
    }
    checkAborted();

    const pool = scored.length > 0 ? scored : fallbackScored;
    pool.sort((a, b) => b.similarity - a.similarity);
    const hydrateLimit = Math.min(topK, 18);
    const topMatches = pool.slice(0, hydrateLimit);

    // Group matches by fileIdx and hydrate all needed files in parallel
    const byFile = new Map();
    for (const match of topMatches) {
      if (!byFile.has(match.fileIdx)) {
        byFile.set(match.fileIdx, []);
      }
      byFile.get(match.fileIdx).push(match.lineIdx);
    }

    const hydratedPairs = await Promise.all(
      Array.from(byFile.entries()).map(async ([fIdx, lineIndices]) => {
        const fileMap = await this.readLinesBatch(fIdx, lineIndices);
        return [fIdx, fileMap];
      })
    );
    const hydratedByFile = new Map(hydratedPairs);

    const results = [];
    for (const match of topMatches) {
      const full = hydratedByFile.get(match.fileIdx)?.get(match.lineIdx);
      if (full) {
        results.push({ ...full, similarity: match.similarity });
      }
    }

    return results;
  }

  async getChunkById(chunkId) {
    return this.corpusMap.get(chunkId) || null;
  }

  // Conversation persistence (file-based, serialized to prevent race overwrites)
  async loadConversations(force = false) {
    if (this._conversationsLoaded && !force) return;
    try {
      const info = await FileSystem.getInfoAsync(CONVERSATIONS_PATH);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(CONVERSATIONS_PATH);
        const parsed = JSON.parse(content);
        this.conversations = Array.isArray(parsed) ? parsed : [];
      }
    } catch (err) {
      this.conversations = [];
    } finally {
      this._conversationsLoaded = true;
    }
  }

  async saveConversations() {
    await FileSystem.writeAsStringAsync(CONVERSATIONS_PATH, JSON.stringify(this.conversations));
  }

  async getConversations() {
    return this._enqueuePersist(async () => {
      await this.loadConversations();
      return [...this.conversations];
    });
  }

  static _toEpochMs(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const asNum = Number(value);
    if (!Number.isNaN(asNum) && asNum > 0) return asNum;
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  async _saveConversationInternal(id, title, timestamp) {
    await this.loadConversations();
    if (!Array.isArray(this.conversations)) this.conversations = [];
    const ts = DatabaseService._toEpochMs(timestamp) || Date.now();
    const existing = this.conversations.find((c) => c.id === id);
    if (existing) {
      existing.updated_at = ts;
      if (title && title !== id && (!existing.title || existing.title === existing.id || existing.title === 'New Chat')) {
        existing.title = title;
      }
    } else {
      this.conversations.push({
        id,
        title: title && title !== id ? title : 'Islamic Conversation',
        created_at: ts,
        updated_at: ts,
      });
    }
    this.conversations.sort((a, b) => DatabaseService._toEpochMs(b.updated_at) - DatabaseService._toEpochMs(a.updated_at));
    await this.saveConversations();
  }

  async saveConversation(id, title, timestamp) {
    return this._enqueuePersist(() => this._saveConversationInternal(id, title, timestamp));
  }

  async saveMessage(conversationId, id, role, content, timestamp, sources = '[]') {
    return this._enqueuePersist(async () => {
      await this.loadMessages();
      if (!this.messages.has(conversationId)) {
        this.messages.set(conversationId, []);
      }
      const ts = DatabaseService._toEpochMs(timestamp) || Date.now();
      const convMessages = this.messages.get(conversationId);
      const existing = convMessages.find((m) => m.id === id);
      if (existing) {
        existing.content = content;
        existing.sources = sources;
        existing.timestamp = ts;
      } else {
        convMessages.push({ id, conversationId, role, content, timestamp: ts, sources });
      }
      convMessages.sort((a, b) => DatabaseService._toEpochMs(a.timestamp) - DatabaseService._toEpochMs(b.timestamp));
      await this.saveMessages();

      const fallbackTitle = role === 'user' && typeof content === 'string' && content.trim()
        ? content.trim().slice(0, 48)
        : conversationId;
      await this._saveConversationInternal(conversationId, fallbackTitle, ts);
    });
  }

  async loadMessages(force = false) {
    if (this._messagesLoaded && !force) return;
    try {
      const info = await FileSystem.getInfoAsync(MESSAGES_PATH);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(MESSAGES_PATH);
        const data = JSON.parse(content);
        this.messages = data && typeof data === 'object' ? new Map(Object.entries(data)) : new Map();
      }
    } catch (err) {
      this.messages = new Map();
    } finally {
      this._messagesLoaded = true;
    }
  }

  async saveMessages() {
    const data = Object.fromEntries(this.messages);
    await FileSystem.writeAsStringAsync(MESSAGES_PATH, JSON.stringify(data));
  }

  async getMessages(conversationId) {
    return this._enqueuePersist(async () => {
      await this.loadMessages();
      const list = this.messages.get(conversationId) || [];
      return [...list];
    });
  }

  async renameConversation(id, newTitle) {
    const clean = typeof newTitle === 'string' ? newTitle.trim() : '';
    if (!id || !clean) return;
    return this._enqueuePersist(async () => {
      await this.loadConversations();
      if (!Array.isArray(this.conversations)) this.conversations = [];
      const existing = this.conversations.find((c) => c.id === id);
      if (existing) {
        existing.title = clean.slice(0, 64);
        existing.updated_at = Date.now();
        await this.saveConversations();
      }
    });
  }

  async deleteConversation(id) {
    return this._enqueuePersist(async () => {
      await this.loadConversations();
      this.conversations = this.conversations.filter((c) => c.id !== id);
      await this.saveConversations();

      await this.loadMessages();
      this.messages.delete(id);
      await this.saveMessages();

      await this.loadDrafts();
      this.drafts.delete(id);
      await this.saveDrafts();
    });
  }

  async saveDraft(conversationId, content, timestamp) {
    await this.loadDrafts();
    this.drafts.set(conversationId, { content, updated_at: timestamp });
    await this.saveDrafts();
  }

  async loadDrafts() {
    try {
      const info = await FileSystem.getInfoAsync(DRAFTS_PATH);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(DRAFTS_PATH);
        const data = JSON.parse(content);
        this.drafts = new Map(Object.entries(data));
      }
    } catch (err) {
      this.drafts = new Map();
    }
  }

  async saveDrafts() {
    const data = Object.fromEntries(this.drafts);
    await FileSystem.writeAsStringAsync(DRAFTS_PATH, JSON.stringify(data));
  }

  async getDraft(conversationId) {
    await this.loadDrafts();
    const draft = this.drafts.get(conversationId);
    return draft ? draft.content : null;
  }

  async close() {
    // No-op for file-based storage
  }

  /**
   * Build compact Int8 vector cache (.q8.b64 + .q8meta.json) + .texts.json sidecars for all part files.
   */
  async buildVectorCache(onCacheProgress) {
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/';
    const files = CONFIG.dbDownload.files;

    const partFiles = files.filter((f) => /part_\d+\.jsonl$/.test(f.name));
    let partsLoaded = false;
    for (const pf of partFiles) {
      const info = await FileSystem.getInfoAsync(dir + pf.name);
      if (info.exists) {
        partsLoaded = true;
        break;
      }
    }

    let processed = 0;
    const total = partFiles.length || 1;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (partsLoaded && file.name === 'embeddings_300dims.jsonl') continue;
      if (file.name === 'full_corpus.jsonl') continue;

      const { q8Vec, q8Meta, texts } = await this.getCachePath(file.name);
      const [q8VInfo, q8MInfo, textsInfo] = await Promise.all([
        FileSystem.getInfoAsync(q8Vec),
        FileSystem.getInfoAsync(q8Meta),
        FileSystem.getInfoAsync(texts),
      ]);
      if (q8VInfo.exists && q8MInfo.exists && textsInfo.exists) {
        processed++;
        if (onCacheProgress) {
          onCacheProgress(processed, total, file.name + ' (cached)');
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
        continue;
      }

      await this._loadPartShard(file, i);

      processed++;
      if (onCacheProgress) {
        onCacheProgress(processed, total, file.name);
      }

      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    return processed;
  }
}

export const dbService = new DatabaseService();
