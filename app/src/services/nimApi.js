import { Platform } from 'react-native';

// SECURITY WARNING: API key is hardcoded in client app.
// This is NOT secure. Any user with access to the app binary can extract this key.
// Recommended: User provides their own key via expo-secure-store.
// For now, using shared key as requested by user.

export const NVIDIA_API_KEY = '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';

export const NIM_ENDPOINTS = {
  embeddings: 'https://integrate.api.nvidia.com/v1/embeddings',
  chat: 'https://integrate.api.nvidia.com/v1/chat/completions',
  rerank: 'https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-8b/reranking',
};

export const MODELS = {
  embedding: 'nvidia/nemotron-3.5-embed-1b',
  chat: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
  translate: 'nvidia/nemotron-3.5-lightning-30b-a3b',
  rerank: 'nvidia/nemotron-3.5-rerank-8b',
};

export const headers = () => ({
  Authorization: `Bearer ${NVIDIA_API_KEY}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
});

export async function nimRequest(endpoint, body, options = {}) {
  const { signal, timeout = 30000 } = options;
  if (signal?.aborted) {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    throw abortErr;
  }
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`NVIDIA API ${res.status}: ${errText}`);
    }

    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  } finally {
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function generateEmbedding(text, signal) {
  const data = await nimRequest(NIM_ENDPOINTS.embeddings, {
    model: MODELS.embedding,
    input: text,
    input_type: 'query',
    truncate: 'END',
  }, { signal });
  return data.data?.[0]?.embedding || null;
}

export async function generateAnswer(messages, temperature = 0.3) {
  const data = await nimRequest(NIM_ENDPOINTS.chat, {
    model: MODELS.chat,
    messages,
    temperature,
    max_tokens: 2048,
    stream: false,
  });
  return data.choices?.[0]?.message?.content || '';
}

export async function streamAnswer(messages, onToken, temperature = 0.3) {
  // Non-streaming fallback: generate full answer then simulate tokens for UI
  const fullAnswer = await generateAnswer(messages, temperature);
  const words = fullAnswer.split(/\s+/);
  let accumulated = '';
  for (const word of words) {
    accumulated = accumulated ? accumulated + ' ' + word : word;
    onToken(word + ' ');
    // Small delay to simulate streaming feel
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  return fullAnswer;
}

export async function rerankDocuments(query, documents) {
  try {
    const data = await nimRequest(NIM_ENDPOINTS.rerank, {
      model: MODELS.rerank,
      query,
      documents: documents.map((d) => d.text),
      top_n: Math.min(documents.length, 10),
    });
    return data.data || [];
  } catch (err) {
    console.warn('Reranker failed, falling back to raw similarity:', err.message);
    return null;
  }
}

export default {
  NVIDIA_API_KEY,
  NIM_ENDPOINTS,
  MODELS,
  headers,
  nimRequest,
  generateEmbedding,
  generateAnswer,
  streamAnswer,
  rerankDocuments,
};
