export const CONFIG = {
  // App info
  appName: 'Deen.ai',
  appVersion: '1.0.0',

  // Backend / NVIDIA API — hardcoded for testing (remove before production)
  nvidiaApiKey: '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',
  nvidiaBaseUrl: 'https://integrate.api.nvidia.com/v1',

  // Models
  models: {
    embedding: 'nvidia/nemotron-3.5-embed-1b',
    chat: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    translate: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    rerank: 'nvidia/nemotron-3.5-rerank-8b',
  },

  // Database download — GitHub release/assets link (user will upload DB there)
  dbDownload: {
    baseUrl: 'https://github.com/Hamza-Learner/deen-ai/releases/download/v1.0/',
    files: [
      { name: 'embeddings_300dims_part_0.jsonl', url: 'embeddings_300dims_part_0.jsonl' },
      { name: 'embeddings_300dims_part_1.jsonl', url: 'embeddings_300dims_part_1.jsonl' },
      { name: 'embeddings_300dims_part_2.jsonl', url: 'embeddings_300dims_part_2.jsonl' },
      { name: 'embeddings_300dims_part_3.jsonl', url: 'embeddings_300dims_part_3.jsonl' },
      { name: 'embeddings_300dims_part_4.jsonl', url: 'embeddings_300dims_part_4.jsonl' },
      { name: 'embeddings_300dims_part_5.jsonl', url: 'embeddings_300dims_part_5.jsonl' },
      { name: 'embeddings_300dims_part_6.jsonl', url: 'embeddings_300dims_part_6.jsonl' },
      { name: 'embeddings_300dims_part_7.jsonl', url: 'embeddings_300dims_part_7.jsonl' },
      { name: 'embeddings_300dims_part_8.jsonl', url: 'embeddings_300dims_part_8.jsonl' },
      { name: 'embeddings_300dims_part_9.jsonl', url: 'embeddings_300dims_part_9.jsonl' },
      { name: 'embeddings_300dims_part_10.jsonl', url: 'embeddings_300dims_part_10.jsonl' },
      { name: 'embeddings_300dims_part_11.jsonl', url: 'embeddings_300dims_part_11.jsonl' },
      { name: 'embeddings_300dims_part_12.jsonl', url: 'embeddings_300dims_part_12.jsonl' },
      { name: 'embeddings_300dims_part_13.jsonl', url: 'embeddings_300dims_part_13.jsonl' },
      { name: 'embeddings_300dims_part_14.jsonl', url: 'embeddings_300dims_part_14.jsonl' },
      { name: 'embeddings_300dims_part_15.jsonl', url: 'embeddings_300dims_part_15.jsonl' },
      { name: 'embeddings_300dims_part_16.jsonl', url: 'embeddings_300dims_part_16.jsonl' },
      { name: 'embeddings_300dims_part_17.jsonl', url: 'embeddings_300dims_part_17.jsonl' },
      { name: 'embeddings_300dims_part_18.jsonl', url: 'embeddings_300dims_part_18.jsonl' },
      { name: 'embeddings_300dims_part_19.jsonl', url: 'embeddings_300dims_part_19.jsonl' },
      { name: 'embeddings_300dims_part_20.jsonl', url: 'embeddings_300dims_part_20.jsonl' },
      { name: 'embeddings_300dims_part_21.jsonl', url: 'embeddings_300dims_part_21.jsonl' },
      { name: 'full_corpus.jsonl', url: 'full_corpus.jsonl' },
      { name: 'embeddings_300dims.jsonl', url: 'embeddings_300dims.jsonl' },
    ],
    localDir: 'DeenAI_DB',
  },

  // RAG settings
  rag: {
    topK: 50,
    rerankTopN: 10,
    similarityThreshold: 0.45,
    maxContextLength: 4000,
  },

  // UI
  theme: {
    primary: '#10B981',
    primaryDark: '#059669',
    surfaceDark: '#0A0A0C',
    surfaceLight: '#FFFFFF',
  },
};

export default CONFIG;
