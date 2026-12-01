import * as FileSystem from 'expo-file-system';
import CONFIG from '../config';

const CONVERSATIONS_PATH = FileSystem.documentDirectory + 'conversations.json';
const MESSAGES_PATH = FileSystem.documentDirectory + 'messages.json';
const DRAFTS_PATH = FileSystem.documentDirectory + 'drafts.json';

export class DatabaseService {
  constructor() {
    this.embeddings = [];
    this.corpusMap = new Map();
    this.isLoaded = false;
    this.conversations = [];
    this.messages = new Map();
    this.drafts = new Map();
  }

  async init() {
    await this.loadConversations();
    await this.loadMessages();
    await this.loadDrafts();
  }

  async checkDatabaseExists() {
    try {
      const info = await FileSystem.getInfoAsync(
        FileSystem.documentDirectory + CONFIG.dbDownload.localDir + '/embeddings_300dims_part_0.jsonl'
      );
      return info.exists;
    } catch (e) {
      return false;
    }
  }

  async isDatabaseReady() {
    return this.checkDatabaseExists();
  }

  async clearCache() {
    this.embeddings = [];
    this.corpusMap.clear();
    this.isLoaded = false;
  }

  async deleteDatabase() {
    await this.clearCache();
    const dir = FileSystem.documentDirectory + CONFIG.dbDownload.localDir;
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
  }

  /**
   * Load embeddings from local files (single file or parts)
   */
  async loadEmbeddings(limit = null) {
    if (this.isLoaded && !limit) return this.embeddings;

    const dir = CONFIG.dbDownload.localDir;
    const files = CONFIG.dbDownload.files;
    const embeddings = [];

    for (const file of files) {
      const path = dir + file.name;
      const info = await FileSystem.getInfoAsync(path);
      if (!info.exists) continue;

      try {
        const content = await FileSystem.readAsStringAsync(path);
        const lines = content.split('\n').filter((line) => line.trim());

        for (let i = 0; i < lines.length; i++) {
          if (limit && embeddings.length >= limit) break;
          try {
            const obj = JSON.parse(lines[i]);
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
      } catch (err) {
        console.warn('Failed to read ' + file.name, err.message);
      }

      if (limit && embeddings.length >= limit) break;
    }

    this.embeddings = embeddings;
    this.isLoaded = true;
    return embeddings;
  }

  async loadCorpus() {
    const dir = CONFIG.dbDownload.localDir;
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

  cosineSimilarity(vecA, vecB) {
    let dotProduct = 0, normA = 0, normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  async search(queryEmbedding, topK = 50, threshold = 0.45) {
    if (!this.isLoaded) {
      await this.loadEmbeddings();
    }

    const results = [];
    for (const emb of this.embeddings) {
      const sim = this.cosineSimilarity(queryEmbedding, emb.embedding);
      if (sim >= threshold) {
        results.push({ ...emb, similarity: sim });
      }
    }

    results.sort((a, b) => b.similarity - a.similarity);
    return results.slice(0, topK);
  }

  async getChunkById(chunkId) {
    return this.corpusMap.get(chunkId) || null;
  }

  // Conversation persistence (file-based)
  async loadConversations() {
    try {
      const info = await FileSystem.getInfoAsync(CONVERSATIONS_PATH);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(CONVERSATIONS_PATH);
        this.conversations = JSON.parse(content);
      }
    } catch (err) {
      this.conversations = [];
    }
  }

  async saveConversations() {
    await FileSystem.writeAsStringAsync(CONVERSATIONS_PATH, JSON.stringify(this.conversations));
  }

  async getConversations() {
    await this.loadConversations();
    return this.conversations;
  }

  async saveConversation(id, title, timestamp) {
    await this.loadConversations();
    const existing = this.conversations.find((c) => c.id === id);
    if (existing) {
      existing.title = title;
      existing.updated_at = timestamp;
    } else {
      this.conversations.push({ id, title, created_at: timestamp, updated_at: timestamp });
    }
    this.conversations.sort((a, b) => b.updated_at - a.updated_at);
    await this.saveConversations();
  }

  async saveMessage(conversationId, id, role, content, timestamp, sources = '[]') {
    await this.loadMessages();
    if (!this.messages.has(conversationId)) {
      this.messages.set(conversationId, []);
    }
    const convMessages = this.messages.get(conversationId);
    const existing = convMessages.find((m) => m.id === id);
    if (existing) {
      existing.content = content;
      existing.sources = sources;
    } else {
      convMessages.push({ id, conversationId, role, content, timestamp, sources });
    }
    convMessages.sort((a, b) => a.timestamp - b.timestamp);
    await this.saveMessages();

    await this.saveConversation(conversationId, conversationId, timestamp);
  }

  async loadMessages() {
    try {
      const info = await FileSystem.getInfoAsync(MESSAGES_PATH);
      if (info.exists) {
        const content = await FileSystem.readAsStringAsync(MESSAGES_PATH);
        const data = JSON.parse(content);
        this.messages = new Map(Object.entries(data));
      }
    } catch (err) {
      this.messages = new Map();
    }
  }

  async saveMessages() {
    const data = Object.fromEntries(this.messages);
    await FileSystem.writeAsStringAsync(MESSAGES_PATH, JSON.stringify(data));
  }

  async getMessages(conversationId) {
    await this.loadMessages();
    return this.messages.get(conversationId) || [];
  }

  async deleteConversation(id) {
    await this.loadConversations();
    this.conversations = this.conversations.filter((c) => c.id !== id);
    await this.saveConversations();

    await this.loadMessages();
    this.messages.delete(id);
    await this.saveMessages();

    await this.loadDrafts();
    this.drafts.delete(id);
    await this.saveDrafts();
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
}

export const dbService = new DatabaseService();
