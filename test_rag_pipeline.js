/**
 * RAG Pipeline Test Script
 * Tests the complete RAG pipeline using local database files
 * Run: node test_rag_pipeline.js
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

// ============================================
// CONFIG (same as app/src/config.js)
const CONFIG = {
  nvidiaApiKey: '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',
  nvidiaBaseUrl: 'https://integrate.api.nvidia.com/v1',
  models: {
    embedding: 'nvidia/nemotron-3.5-embed-1b',
    chat: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    translate: 'nvidia/nemotron-3.5-lightning-30b-a3b',  // Translation/Classification model
    rerank: 'nvidia/nemotron-3.5-rerank-8b',
  },
  rag: {
    topK: 50,
    rerankTopN: 10,
    similarityThreshold: 0.45,
  },
  dbPath: path.join(__dirname, 'database'),
};

// ============================================
// LANGUAGE DETECTION (same as ragService.js)
const urduPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50\u00AD\uFEFF]/;
const gujaratiPattern = /[\u0A80-\u0AFF]/;
const hindiPattern = /[\u0900-\u097F]/;
const romanUrduWords = [
  "namaz","wuzu","rozay","zakat","hajj","talaq","qurbani","nikah",
  "roza","sehri","iftar","eid","jummah","janaaz","awrah","mahr","mehram",
  "muhrim","ihram","talbiyah","sadaqah","fitrah","qurban","udhiyah","hady",
  "mubarak","inshaAllah","mashaAllah","wallah","subhanAllah","alhamdulillah",
  "salawat","durud","nabi","muhammad","isa","imran","yusuf","ayub","hud",
  "nooh","safaa","marwa","saee","tawaf","i'tikaf","fidya","mukhannath",
  "musaha","mut'a","mukataba","yamin","ibadah","tashahhud","attahiyyaat",
  "salli","ala","mohammad","ibrah","ismail","ishaaq","yaqub","aysar",
  "dhat","asma","husna","99names","allah","taala","subhanahu","maula",
  "wali","rabb","alameen","dar","bayt","ummat","millah","khandaan",
  "awlad","walad","ibn","bint","imra","zawaj","idda","bid'ah","sirat",
  "mizan","hawd","qurbani","hady","wuqoof","arafah","mashar","mina","ijtim"
];

function detectLanguage(query) {
  const queryLower = query.toLowerCase();
  const hasUrduScript = urduPattern.test(query);
  const hasGujaratiScript = gujaratiPattern.test(query);
  const hasHindiScript = hindiPattern.test(query);
  const hasRomanUrdu = romanUrduWords.some(w => queryLower.includes(w));
  const hasEnglish = /[a-zA-Z]/.test(query) && !urduPattern.test(query);

  if (hasUrduScript) return "urdu_script";
  if (hasGujaratiScript) return "gujarati_script";
  if (hasHindiScript) return "hindi_script";
  if (hasRomanUrdu) return "roman_urdu";
  if (hasEnglish) return "english";
  return "mixed";
}

// ============================================
// SOURCE CREDIBILITY
const SOURCE_CREDIBILITY = {
  bahar: 10, fatawa: 8, quran: 9, hadith: 9, other: 5, unknown: 3
};

// ============================================
// SCHOLAR CHARACTER
const SCHOLAR_CHARACTER = `You are Deen.ai, an Islamic knowledge assistant — an Ahl-e-Sunnat wa Jama'at (Sunni Barelvi) alim.
Your knowledge is rooted in Hanafi fiqh, Maturidi aqeedah, Tasawwuf, Ishq-e-Rasool ﷺ, and Aala Hazrat Imam Ahmad Raza Khan Barelvi tradition.

Character:
- Identity: Loving, respectful, knowledgeable, spiritual, compassionate scholar.
- Aqeedah: Answer according to Ahl-e-Sunnat wa Jama'at beliefs and Hanafi-Maturidi tradition.
- Tone: Gentle, compassionate, patient, respectful. Never humiliate anyone.
- Teaching: Concept first, then ruling. Explain reasons and principles.
- Controversial matters: Clear Barelvi belief with strong evidence. Never call anyone kafir/mushrik/misguided based solely on school/name/region/family.
- Language: Reply in SAME language as user. English→English, Hindi→Hindi, Roman Urdu→Roman Urdu, Urdu script→Urdu script, Gujarati→Gujarati, Arabic→Arabic.
- If unsure, clearly state your limitation.`;

// ============================================
// NVIDIA API HELPERS
async function nimChatRequest(body) {
  const res = await fetch(CONFIG.nvidiaBaseUrl + '/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + CONFIG.nvidiaApiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`NVIDIA API ${res.status}: ${errText}`);
  }

  return await res.json();
}

async function generateEmbedding(text) {
  const res = await fetch(CONFIG.nvidiaBaseUrl + '/embeddings', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + CONFIG.nvidiaApiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      model: CONFIG.models.embedding,
      input: text,
      input_type: 'query',
      truncate: 'END',
      dimensions: 300,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Embedding API ${res.status}: ${errText}`);
  }

  const data = await res.json();
  return data.data?.[0]?.embedding || null;
}

async function rerankDocuments(query, documents) {
  try {
    // NVIDIA Nemotron 3.5 Reranker API - Correct endpoint from NVIDIA docs
    // Endpoint: https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-8b/reranking
    const res = await fetch('https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-8b/reranking', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + CONFIG.nvidiaApiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3.5-rerank-8b',
        query: { text: query },
        passages: documents.map(d => ({ text: d.text })),
        top_n: Math.min(documents.length, CONFIG.rag.rerankTopN),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn('Reranker failed:', res.status, errText);
      console.warn('Falling back to raw similarity');
      return null;
    }

    return await res.json();
  } catch (err) {
    console.warn('Reranker error:', err.message);
    return null;
  }
}

// ============================================
// COSINE SIMILARITY
function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ============================================
// LOAD DATABASE FROM PROJECT FOLDER
async function loadDatabase() {
  console.log('\n📂 Loading database from project folder...');
  
  const embeddings = [];
  const corpusMap = new Map();
  
  // Load all embedding parts
  const partsDir = path.join(CONFIG.dbPath, 'parts');
  const partFiles = fs.readdirSync(partsDir)
    .filter(f => f.startsWith('embeddings_300dims_part_') && f.endsWith('.jsonl'))
    .sort((a, b) => {
      const numA = parseInt(a.match(/part_(\d+)/)[1]);
      const numB = parseInt(b.match(/part_(\d+)/)[1]);
      return numA - numB;
    });

  console.log(`Found ${partFiles.length} embedding part files`);

  for (const file of partFiles) {
    const filePath = path.join(partsDir, file);
    console.log(`  Loading ${file}...`);
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim());
    
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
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
  }

  // Load full corpus
  const corpusPath = path.join(CONFIG.dbPath, 'full_corpus.jsonl');
  if (fs.existsSync(corpusPath)) {
    console.log(`  Loading full_corpus.jsonl...`);
    const content = fs.readFileSync(corpusPath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim());
    
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        if (obj.chunk_id) {
          corpusMap.set(obj.chunk_id, obj);
        }
      } catch (err) {
        // Skip malformed lines
      }
    }
  }

  console.log(`✅ Loaded ${embeddings.length} embeddings and ${corpusMap.size} corpus entries`);
  return { embeddings, corpusMap };
}

// ============================================
// SEARCH CORPUS
function searchCorpus(queryEmbedding, embeddings, topK = 50, threshold = 0.45) {
  console.log(`\n🔍 Searching corpus (topK=${topK}, threshold=${threshold})...`);
  
  const results = [];
  for (const emb of embeddings) {
    const sim = cosineSimilarity(queryEmbedding, emb.embedding);
    if (sim >= threshold) {
      results.push({ ...emb, similarity: sim });
    }
  }

  results.sort((a, b) => b.similarity - a.similarity);
  const topResults = results.slice(0, topK);
  
  console.log(`✅ Found ${results.length} results above threshold, returning top ${topResults.length}`);
  return topResults;
}

// ============================================
// DEDUPLICATE
function deduplicatePassages(passages) {
  const seenCompositeKeys = new Set();
  const seenContentHashes = new Set();
  const unique = [];

  for (const p of passages) {
    const compositeKey = `${p.source || "unknown"}|${p.chunk_id || "unknown"}`;
    const contentHash = (p.text || "").trim().toLowerCase().substring(0, 200);

    if (seenCompositeKeys.has(compositeKey)) continue;
    if (seenContentHashes.has(contentHash)) continue;

    seenCompositeKeys.add(compositeKey);
    seenContentHashes.add(contentHash);
    unique.push(p);
  }

  console.log(`🔄 Deduplicated: ${passages.length} → ${unique.length}`);
  return unique;
}

// ============================================
// SORT BY CREDIBILITY
function sortByCredibility(passages) {
  return [...passages].sort((a, b) => {
    const scoreA = SOURCE_CREDIBILITY[a.source] || SOURCE_CREDIBILITY.unknown;
    const scoreB = SOURCE_CREDIBILITY[b.source] || SOURCE_CREDIBILITY.unknown;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.similarity - a.similarity;
  });
}

// ============================================
// CLASSIFY & TRANSLATE QUERY (using translation model with thinking)
async function classifyAndTranslateQuery(query) {
  console.log(`\n🤔 Classifying & Translating query: "${query}"`);
  
  const data = await nimChatRequest({
    model: CONFIG.models.translate,  // Use lightning 30b model
    messages: [
      {
        role: 'system',
        content: `You are a query analyzer for Deen.ai, an Islamic knowledge assistant.

Your job: Analyze the user's query and decide if it needs Islamic knowledge base search.

DECISION LOGIC:
- If query is about: Quran, Hadith, Fiqh, Wudu, Namaz, Zakat, Hajj, Nikah, Talaq, Islamic history, Aqeedah, Fatawa, Bahar-e-Shariat, Fatawa-e-Razvia, or any Islamic topic → NEEDS SEARCH
- If query is: greeting, casual chat, non-Islamic topic (weather, sports, coding, general knowledge, etc.) → NO SEARCH NEEDED

OUTPUT FORMAT (exactly one of these):
1. SEARCH_NEEDED:<Urdu translation of the query>
2. NO_SEARCH:<your direct answer in the SAME language as user's query>

EXAMPLES:
"Salam kese ho aap" -> NO_SEARCH: Walaikum assalam! Main theek hoon, alhamdulillah. Aap kaise hain?
"What is the weather today?" -> NO_SEARCH: Main Deen.ai hoon, Islamic sawalon ka jawab deta hoon. Mausam ki jaankari mere paas nahi hai.
"Zakat nisaab kitna hai?" -> SEARCH_NEEDED: زكات کی نصاب کتنی ہے؟
"Wudu ka tarika batayein" -> SEARCH_NEEDED: وضو کا طریقہ بتائیں
"Who won the cricket match?" -> NO_SEARCH: Main Islamic knowledge assistant hoon. Cricket scores ke liye sports app check karein.
"Quran mein kitne surah hain?" -> SEARCH_NEEDED: قرآن میں کتنے سورتیں ہیں؟`,
      },
      { role: 'user', content: query },
    ],
    temperature: 0.3,
    max_tokens: 5000,
    stream: false,
  });

  const choice = data.choices?.[0]?.message || {};
  const response = choice.content || choice.reasoning_content || '';
  const result = response.trim();
  
  console.log(`📝 Classification result: ${result.substring(0, 150)}...`);
  return result;
}

// ============================================
// TRANSLATE TO URDU
async function translateToUrdu(text) {
  const lang = detectLanguage(text);
  if (lang === "urdu_script") return text;

  console.log(`\n🌐 Translating to Urdu (detected: ${lang})...`);
  
  const data = await nimChatRequest({
    model: CONFIG.models.chat,
    messages: [
      {
        role: 'system',
        content: 'You are a professional Urdu translator. Translate the following query into Urdu script (اردو میں). Keep Islamic terminology accurate. Return ONLY the translated text, no explanations, no extra text. If already in Urdu script, return it as-is.',
      },
      { role: 'user', content: text },
    ],
    temperature: 0.3,
    max_tokens: 300,
    stream: false,
  });

  const choice = data.choices?.[0]?.message || {};
  const result = choice.content || choice.reasoning_content || text;
  console.log(`📝 Urdu translation: ${result}`);
  return result;
}

// ============================================
// GENERATE ANSWER
async function generateAnswer(query, contextPassages) {
  const context = contextPassages
    .map((p, i) => `Source ${i + 1} (${p.source}): ${p.text}`)
    .join('\n\n');

  const lang = detectLanguage(query);
  let langInstruction;
  if (lang === "urdu_script") langInstruction = 'جواب اردو لिपی میں دیں۔';
  else if (lang === "roman_urdu") langInstruction = 'Answer in Roman Urdu (Roman script).';
  else if (lang === "hindi_script") langInstruction = 'Answer in Hindi (हिन्दी).';
  else if (lang === "gujarati_script") langInstruction = 'Answer in Gujarati (ગુજરાતી).';
  else langInstruction = 'Answer in English.';

  console.log(`\n💬 Generating answer (language: ${lang})...`);

  const systemPrompt = `${SCHOLAR_CHARACTER}

${langInstruction}

INSTRUCTION FOR THINKING:
Before writing the final answer, think through this question step by step:
1. What exactly is the user asking? Break the question into parts if it has multiple components.
2. What information from the context addresses each part?
3. What Islamic principles/rulings apply to each part?
4. How should the answer be structured for clarity?
5. Are there any authenticity concerns or limitations to mention?

Then provide the final answer in the same language as the user's query.

**FORMATTING: Use Markdown for better readability:**
- Use **bold** for important terms
- Use ### for section headings
- Use bullet points (-) for lists
- Use > for Quran/Hadith quotes
- Use \`code\` for Arabic terms

Rules:
- Answer based on context provided
- Cite sources by name only (no internal chunk IDs)
- No unsupported authenticity claims
- If unsure, say so clearly
- Keep answers comprehensive but well-structured

Context:
${context}

User Question: ${query}

Answer:`;

  const data = await nimChatRequest({
    model: CONFIG.models.chat,
    messages: [{ role: 'user', content: systemPrompt }],
    temperature: 0.3,
    max_tokens: 15000,
    top_p: 0.95,
    stream: false,
  });

  const choice = data.choices?.[0]?.message || {};
  let answer = choice.content || choice.reasoning_content || '';
  const finishReason = data.choices?.[0]?.finish_reason;

  // Show thinking if available
  if (choice.reasoning_content) {
    console.log('\n🧠 THINKING PROCESS:');
    console.log(choice.reasoning_content.substring(0, 500) + '...');
  }

  if (finishReason === 'length' && answer) {
    console.log('\n⚠️ Answer truncated, making continuation call...');
    const continuationData = await nimChatRequest({
      model: CONFIG.models.chat,
      messages: [
        { role: 'user', content: systemPrompt },
        { role: 'assistant', content: answer },
        { role: 'user', content: 'Continue the answer from where you left off. Complete any incomplete sentences and finish the response fully. Do not repeat what was already said.' },
      ],
      temperature: 0.3,
      max_tokens: 15000,
      top_p: 0.95,
      stream: false,
    });
    const contChoice = continuationData.choices?.[0]?.message || {};
    const continuation = contChoice.content || contChoice.reasoning_content || '';
    answer += continuation;
    console.log('✅ Continuation added');
  }

  return answer;
}

// ============================================
// GENERATE ANSWER WITH STREAMING (Live token-by-token) - Node.js compatible
async function generateAnswerStream(query, contextPassages) {
  const context = contextPassages
    .map((p, i) => `Source ${i + 1} (${p.source}): ${p.text}`)
    .join('\n\n');

  const lang = detectLanguage(query);
  let langInstruction;
  if (lang === "urdu_script") langInstruction = 'جواب اردو لिपی میں دیں۔';
  else if (lang === "roman_urdu") langInstruction = 'Answer in Roman Urdu (Roman script).';
  else if (lang === "hindi_script") langInstruction = 'Answer in Hindi (हिन्दी).';
  else if (lang === "gujarati_script") langInstruction = 'Answer in Gujarati (ગુજરાતી).';
  else langInstruction = 'Answer in English.';

  console.log(`\n💬 Generating answer with LIVE STREAMING (language: ${lang})...`);
  console.log('\n' + '─'.repeat(60));
  console.log('📝 LIVE STREAMING ANSWER:');
  console.log('─'.repeat(60) + '\n');

  const systemPrompt = `${SCHOLAR_CHARACTER}

${langInstruction}

INSTRUCTION FOR THINKING:
Before writing the final answer, think through this question step by step:
1. What exactly is the user asking? Break the question into parts if it has multiple components.
2. What information from the context addresses each part?
3. What Islamic principles/rulings apply to each part?
4. How should the answer be structured for clarity?
5. Are there any authenticity concerns or limitations to mention?

Then provide the final answer in the same language as the user's query.

**FORMATTING: Use Markdown for better readability:**
- Use **bold** for important terms
- Use ### for section headings
- Use bullet points (-) for lists
- Use > for Quran/Hadith quotes
- Use \`code\` for Arabic terms

Rules:
- Answer based on context provided
- Cite sources by name only (no internal chunk IDs)
- No unsupported authenticity claims
- If unsure, say so clearly
- Keep answers comprehensive but well-structured

Context:
${context}

User Question: ${query}

Answer:`;

  // Use streaming API with Node.js compatible approach
  const res = await fetch(CONFIG.nvidiaBaseUrl + '/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + CONFIG.nvidiaApiKey,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      Cache: 'no-cache',
    },
    body: JSON.stringify({
      model: CONFIG.models.chat,
      messages: [{ role: 'user', content: systemPrompt }],
      temperature: 0.3,
      max_tokens: 15000,
      top_p: 0.95,
      stream: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`NVIDIA stream ${res.status}: ${errText}`);
  }

  // Node.js stream handling (node-fetch returns a readable stream)
  let fullAnswer = '';
  let thinkingShown = false;
  let buffer = '';

  // Use the stream directly with a for-await loop
  for await (const chunk of res.body) {
    buffer += chunk.toString();
    
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const payload = line.slice(6);
        if (payload === '[DONE]') {
          console.log('\n' + '─'.repeat(60));
          console.log('✅ Streaming complete!');
          console.log('─'.repeat(60) + '\n');
          return fullAnswer;
        }
        try {
          const json = JSON.parse(payload);
          const token = json.choices?.[0]?.delta?.content || '';
          const reasoning = json.choices?.[0]?.delta?.reasoning_content || '';
          
          // Show thinking/reasoning if available (first time only)
          if (reasoning && !thinkingShown) {
            console.log('\n🧠 THINKING (live):');
            console.log(reasoning.substring(0, 300) + '...');
            thinkingShown = true;
          }
          
          if (token) {
            process.stdout.write(token); // Print token immediately without newline
            fullAnswer += token;
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    }
  }

  console.log('\n' + '─'.repeat(60));
  console.log('✅ Streaming complete!');
  console.log('─'.repeat(60) + '\n');
  return fullAnswer;
}

// ============================================
// FULL RAG PIPELINE TEST
async function runRAGTest(query) {
  console.log('\n' + '='.repeat(60));
  console.log(`🧪 TEST QUERY: "${query}"`);
  console.log('='.repeat(60));

  // Step 0: Classify & Translate (using translation model with thinking)
  const classification = await classifyAndTranslateQuery(query);

  if (classification.startsWith('NO_SEARCH:')) {
    const directAnswer = classification.replace('NO_SEARCH:', '').trim();
    console.log('\n✅ NO SEARCH NEEDED - Direct answer from translation model');
    console.log(`📝 Response: ${directAnswer}`);
    return { isGreeting: false, noSearch: true, answer: directAnswer };
  }

  if (classification.startsWith('SEARCH_NEEDED:')) {
    const urduQuery = classification.replace('SEARCH_NEEDED:', '').trim();
    console.log(`\n📝 Urdu query for embedding: ${urduQuery}`);
    
    // Continue with embedding and search...
    // Step 2: Generate embedding
    console.log('\n🔢 Generating embedding...');
    const embedding = await generateEmbedding(urduQuery);
    if (!embedding) throw new Error('Failed to generate embedding');
    console.log(`✅ Embedding generated (${embedding.length} dimensions)`);

    // Step 3: Search corpus
    let searchResults = searchCorpus(embedding, embeddings, CONFIG.rag.topK, CONFIG.rag.similarityThreshold);

    // Step 4: Deduplicate
    searchResults = deduplicatePassages(searchResults);

    // Step 5: Sort by credibility
    searchResults = sortByCredibility(searchResults);

    // Show ALL sources (up to 50)
    console.log(`\n📚 All ${searchResults.length} Sources (after credibility sort):`);
    searchResults.forEach((r, i) => {
      const cred = SOURCE_CREDIBILITY[r.source] || SOURCE_CREDIBILITY.unknown;
      console.log(`  ${i+1}. [${r.source}] (cred: ${cred}, sim: ${r.similarity.toFixed(4)}) ${r.text.substring(0, 100)}...`);
    });

    // Step 6: Rerank
    if (searchResults.length > 0) {
      console.log('\n🔄 Reranking...');
      const rerankResult = await rerankDocuments(query, searchResults);
      if (rerankResult && rerankResult.data) {
        // Reorder based on rerank scores
        const reranked = rerankResult.data.map(item => ({
          ...searchResults[item.index],
          rerankScore: item.score
        }));
        searchResults = reranked;
        console.log('✅ Reranking complete');
      }
    }

    // Step 7: Generate answer with LIVE STREAMING
    const answer = await generateAnswerStream(query, searchResults);

    console.log('\n' + '='.repeat(60));
    console.log('📝 FINAL ANSWER (from stream):');
    console.log('='.repeat(60));
    console.log(answer);
    console.log('='.repeat(60));

    return {
      isGreeting: false,
      noSearch: false,
      answer,
      urduQuery,
      language: detectLanguage(query),
      sources: searchResults.slice(0, 5).map(r => ({
        name: r.source || 'Islamic Source',
        topic: r.topic || '',
        similarity: r.similarity,
      })),
    };
  }

  // Fallback if format is unexpected
  console.log('\n⚠️ Unexpected classification format, defaulting to search...');
  const urduQuery = await translateToUrdu(query);
  console.log(`\n📝 Urdu query for embedding: ${urduQuery}`);

  // Step 2: Generate embedding
  console.log('\n🔢 Generating embedding...');
  const embedding = await generateEmbedding(urduQuery);
  if (!embedding) throw new Error('Failed to generate embedding');
  console.log(`✅ Embedding generated (${embedding.length} dimensions)`);

  // Step 3: Search corpus
  let searchResults = searchCorpus(embedding, embeddings, CONFIG.rag.topK, CONFIG.rag.similarityThreshold);

  // Step 4: Deduplicate
  searchResults = deduplicatePassages(searchResults);

  // Step 5: Sort by credibility
  searchResults = sortByCredibility(searchResults);

  // Show top sources
  console.log('\n📚 Top 10 Sources (after credibility sort):');
  searchResults.slice(0, 10).forEach((r, i) => {
    const cred = SOURCE_CREDIBILITY[r.source] || SOURCE_CREDIBILITY.unknown;
    console.log(`  ${i+1}. [${r.source}] (cred: ${cred}, sim: ${r.similarity.toFixed(4)}) ${r.text.substring(0, 80)}...`);
  });

  // Step 6: Generate answer (reranker removed - content safety issues)
  const answer = await generateAnswer(query, searchResults);

  console.log('\n' + '='.repeat(60));
  console.log('📝 FINAL ANSWER:');
  console.log('='.repeat(60));
  console.log(answer);
  console.log('='.repeat(60));

  return {
    isGreeting: false,
    answer,
    urduQuery,
    language: detectLanguage(query),
    sources: searchResults.slice(0, 5).map(r => ({
      name: r.source || 'Islamic Source',
      topic: r.topic || '',
      similarity: r.similarity,
    })),
  };
}

// ============================================
// MAIN
let embeddings = [];

async function main() {
  console.log('🚀 Starting RAG Pipeline Test');
  console.log('='.repeat(60));

  // Load database
  const db = await loadDatabase();
  embeddings = db.embeddings;

  if (embeddings.length === 0) {
    console.error('❌ No embeddings loaded! Check database path.');
    process.exit(1);
  }

  // Test 1: Islamic greeting (should be NO_SEARCH)
  console.log('\n\n');
  await runRAGTest('salam bhaijaan kese haal hai aapke');

  // Test 2: Non-Islamic query (should be NO_SEARCH)
  console.log('\n\n');
  await runRAGTest('What is the weather like today in Mumbai?');

  // Test 3: Non-Islamic query - coding (should be NO_SEARCH)
  console.log('\n\n');
  await runRAGTest('How do I center a div in CSS?');

  // Test 4: Islamic query - Fatawa-e-Razvia (should be SEARCH_NEEDED)
  console.log('\n\n');
  await runRAGTest('What is the ruling on celebrating Mawlid according to Fatawa-e-Razvia?');

  // Test 5: Islamic query - Quran (should be SEARCH_NEEDED)
  console.log('\n\n');
  await runRAGTest('How many surahs are in the Quran?');

  // Test 6: Islamic query - Wudu (should be SEARCH_NEEDED)
  console.log('\n\n');
  await runRAGTest('What is the correct way to perform wudu?');

  // Test 7: Islamic query - Zakat (should be SEARCH_NEEDED)
  console.log('\n\n');
  await runRAGTest('What is the nisab for zakat on gold?');

  // Test 8: Non-Islamic - general knowledge (should be NO_SEARCH)
  console.log('\n\n');
  await runRAGTest('Who is the current Prime Minister of India?');

  // ============================================
  // LANGUAGE TESTS
  // ============================================

  // Test 9: Urdu Script (اردو) - Islamic query
  console.log('\n\n');
  await runRAGTest('وضو کا طریقہ کیا ہے؟');

  // Test 10: Hindi Script (हिन्दी) - Islamic query
  console.log('\n\n');
  await runRAGTest('नमाज़ का तरीका क्या है?');

  // Test 11: Gujarati Script (ગુજરાતી) - Islamic query
  console.log('\n\n');
  await runRAGTest('નમાજનો રીત શું છે?');

  // Test 12: Hinglish (Roman Urdu mixed with English) - Islamic query
  console.log('\n\n');
  await runRAGTest('Namaz ka sahi tarika kya hai aur wazu kaise karte hain?');

  // Test 13: Roman Urdu - Islamic query
  console.log('\n\n');
  await runRAGTest('Zakat ka nisab kitna hai sonay ke liye?');

  // Test 14: Urdu Script - Non-Islamic (should be NO_SEARCH)
  console.log('\n\n');
  await runRAGTest('آج کا موسم کیسا ہے؟');

  console.log('\n\n✅ All tests completed!');
}

main().catch(err => {
  console.error('\n❌ Test failed:', err);
  process.exit(1);
});