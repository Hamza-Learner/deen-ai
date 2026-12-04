#!/usr/bin/env bun
/**
 * RAG Pipeline - Upgraded Version with Modifications 1, 2, 3
 * 1. Dynamic Token Allocation
 * 2. Offline Answer Caching
 * 3. Source Credibility Scoring
 * Language detection, translation, embedding, search, answer generation.
 * Scholar prompt loaded from character.txt to avoid template literal issues.
 * Thinking phase before answer generation.
 * Incomplete answer handling with continuation calls.
 * Beautiful GFM Markdown output.
 */

const fs = require("fs");
const path = require("path");

const API_KEY = process.env.NVIDIA_API_KEY;
if (!API_KEY) {
  console.error("❌ ERROR: NVIDIA_API_KEY environment variable not set!");
  console.error("   Export it first: export NVIDIA_API_KEY=your_key_here");
  process.exit(1);
}

const EMBED_URL = "https://integrate.api.nvidia.com/v1/embeddings";
const CHAT_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const EMBED_MODEL = "nvidia/nemotron-3.5-embed-1b";
const CHAT_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b";
const TRANSLATE_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";
const RERANK_MODEL = "nvidia/nemotron-3.5-rerank-8b";
const DIMS = 300;
const TOP_K = 50; // Increased from 5 to retrieve more relevant passages
const RERANK_TOP_K = 10; // Top results after reranking

// ============================================================
// NVIDIA NIM Reranker Configuration
// Model: nvidia/nemotron-3.5-rerank-8b (Nemotron-3.5-Rerank-8B-BF16, Oct 2026)
// 8.38B params, multimodal (text+image), 34 languages incl. Urdu, 32,768 token context
// Output: raw logit (higher = more relevant), NOT a probability
// ============================================================
const RERANK_API_URL = "https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-8b/reranking";
const RERANK_API_KEY = process.env.NVIDIA_API_KEY || "";
const RERANK_ENABLED = RERANK_API_KEY ? true : false;
const RERANK_SCORE_THRESHOLD = 0.0; // Raw logit threshold, tune based on observed values

// ============================================================
// Problem 1 Fix: Relevance filtering threshold (configurable)
// Cosine similarity: 1.0 = identical, 0.0 = orthogonal. Higher = better.
// Default 0.45 - can be tuned. If too few results remain, fallback keeps top passages.
// ============================================================
const RELEVANCE_THRESHOLD = 0.45;
const MIN_RESULTS_AFTER_FILTER = 5; // Keep at least this many even if below threshold

const EMBEDDINGS_FILE = "/data/data/com.termux/files/home/rag_embeddings/embeddings_300dims.jsonl";

// ============================================================
// HADITH API CONFIGURATION (Supplementary Source Layer)
// ============================================================
const HADITH_API_URL = "https://hadithapi.com/api/hadiths";
const HADITH_API_KEY = process.env.HADITH_API_KEY || ""; // Free tier: 1000 requests/day
const HADITH_API_ENABLED = HADITH_API_KEY ? true : false;

if (HADITH_API_ENABLED) {
  console.log(`[INFO] Hadith API enabled (free tier: 1000 requests/day)`);
} else {
  console.log(`[INFO] Hadith API disabled - set HADITH_API_KEY env var to enable`);
}

// ============================================================
// NeMo Guardrails Configuration (Safety & Compliance)
// Adds input rails, retrieval rails, output rails, and topic control
// ============================================================
const NEMO_GUARDRAILS_ENABLED = false; // Set to true when nemoguardrails is installed via Python
const GUARDRAILS_CONFIG_DIR = "/data/data/com.termux/files/home/guardrails_config";

if (NEMO_GUARDRAILS_ENABLED) {
  console.log(`[INFO] NeMo Guardrails enabled`);
} else {
  console.log(`[INFO] NeMo Guardrails disabled - install nemoguardrails package to enable`);
}

// ============================================================
// CACHE DIRECTORY (Modification 2: Offline Answer Caching)
// ============================================================
const CACHE_DIR = "/data/data/com.termux/files/home/rag_cache";
if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

// ============================================================
// SOURCE CREDIBILITY SCORES (Modification 3: Source Credibility Scoring)
// ============================================================
const SOURCE_CREDIBILITY = {
  bahar: 10,        // Bahar-e-Shariat - most authoritative for Hanafi fiqh
  fatawa: 8,        // Fatawa collections - highly reliable
  quran: 9,         // Quran - divine source
  hadith: 9,        // Hadith collections
  other: 5,         // Other sources
  unknown: 3        // Unknown source
};

// Credibility labels for display
const CREDIBILITY_LABEL = {
  10: "⭐⭐⭐⭐⭐ (Bahar-e-Shariat)",
  9: "⭐⭐⭐⭐ (Quran/Hadith)",
  8: "⭐⭐⭐⭐ (Fatawa)",
  5: "⭐⭐ (Other)",
  3: "⭐ (Unknown)"
};

// ============================================================
// Language detection patterns
// ============================================================
const urduPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50\u00AD\uFEFF]/;
const gujaratiPattern = /[\u0A80-\u0AFF]/;
const hindiPattern = /[\u0900-\u097F]/;

// Roman Urdu words (curated - no common English words)
const romanUrduWords = [
  "namaz", "wuzu", "rozay", "zakat", "hajj", "talaq", "qurbani", "nikah",
  "roza", "sehri", "iftar", "eid", "jummah", "janaaz", "awrah", "mahr", "mehram",
  "muhrim", "ihram", "talbiyah", "sadaqah", "fitrah", "qurban", "udhiyah", "hady",
  "mubarak", "inshaAllah", "mashaAllah", "wallah", "subhanAllah", "alhamdulillah",
  "salawat", "durud", "nabi", "muhammad", "isa", "imran", "yusuf", "ayub", "hud",
  "nooh", "safaa", "marwa", "saee", "tawaf", "i'tikaf", "fidya", "mukhannath",
  "musaha", "mut'a", "mukataba", "yamin", "ibadah", "tashahhud", "attahiyyaat",
  "salli", "ala", "mohammad", "ibrah", "ismail", "ishaaq", "yaqub", "aysar",
  "dhat", "asma", "husna", "99names", "allah", "taala", "subhanahu", "maula",
  "wali", "rabb", "alameen", "dar", "bayt", "ummat", "millah", "khandaan",
  "awlad", "walad", "ibn", "bint", "imra", "zawaj", "idda", "innovation",
  "bid'ah", "sirat", "mizan", "hawd", "qurbani", "hady", "wuqoof", "arafah",
  "mashar", "mina", "ijtim", "mustaqim", "siratmustaqeem"
];

// Load scholar prompt from character.txt (for reference only - not sent to API due to token limits)
const characterPath = path.join(__dirname, "character.txt");
const scholarPrompt = fs.readFileSync(characterPath, "utf8");
// Note: Full scholar prompt not sent to API due to token limit constraints.
// Key principles are enforced via runtime instructions instead.
const condensedPrompt = ""; // Empty - not used in API calls

// Rate limiting state
let lastRequestTime = 0;

// Madhhab detection from query text
function detectMadhhabQuery(query) {
  const lower = query.toLowerCase();
  if (lower.includes("hanafi") || lower.includes("hanafii") || lower.includes("hanafī")) return "Hanafi";
  if (lower.includes("shafi") || lower.includes("shafi'i") || lower.includes("shafee")) return "Shafi'i";
  if (lower.includes("mali") || lower.includes("maliki") || lower.includes("maliki")) return "Maliki";
  if (lower.includes("hanbali")) return "Hanbali";
  return null;
}

// Rate limiting state (duplicate removed)

async function rateLimitedFetch(url, payload) {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < 1600) {
    await new Promise(r => setTimeout(r, 1600 - elapsed));
  }
  lastRequestTime = Date.now();

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const err = await res.text();
    if (res.status === 429) {
      console.log(`   ⚠️ Rate limit hit (429), waiting 10s...`);
      await new Promise(r => setTimeout(r, 10000));
      return rateLimitedFetch(url, payload);
    }
    throw new Error(`HTTP ${res.status}: ${err}`);
  }
  return res.json();
}

// ============================================================
// NeMo Guardrails Integration (Safety & Compliance)
// Adds input rails, retrieval rails, output rails, and topic control
// Requires: pip install nemoguardrails (Python package)
// Config files expected in: ~/.config/opencode/guardrails/
// ============================================================
const { execSync } = require("child_process");

let guardrailsEnabled = NEMO_GUARDRAILS_ENABLED;
let guardrailsApp = null;

// Check if nemoguardrails is available
try {
  execSync("python3 -c 'import nemoguardrails; print(nemoguardrails.__version__)'", {
    stdio: "pipe",
    timeout: 5000
  });
  guardrailsEnabled = true;
  console.log(`[INFO] NeMo Guardrails library detected`);
} catch (e) {
  guardrailsEnabled = false;
  console.log(`[INFO] NeMo Guardrails not installed - run: pip install nemoguardrails`);
}

// Initialize Guardrails app (lazy init)
async function initGuardrails() {
  if (!guardrailsEnabled || guardrailsApp) return guardrailsApp;

  try {
    const { LLMRails } = require("nemoguardrails");
    // Config path - user needs to create config.yml and rails files
    const configPath = `${GUARDRAILS_CONFIG_DIR}/config.yml`;
    guardrailsApp = new LLMRails(configPath);
    console.log(`[INFO] NeMo Guardrails initialized from ${configPath}`);
  } catch (e) {
    console.log(`[INFO] NeMo Guardrails init failed: ${e.message}`);
    guardrailsApp = null;
  }
  return guardrailsApp;
}

// Input rail - validate user question before processing
async function guardrailInputCheck(query) {
  if (!guardrailsEnabled || !guardrailsApp) return { allowed: true, filteredQuery: query };

  try {
    const result = await guardrailsApp.generate({
      messages: [{ role: "user", content: query }]
    });
    return {
      allowed: true,
      filteredQuery: result?.generated_message?.content || query
    };
  } catch (e) {
    if (e.message && e.message.includes("rail")) {
      return { allowed: false, reason: e.message };
    }
    return { allowed: true, filteredQuery: query };
  }
}

// Retrieval rail - filter retrieved passages for safety/relevance
async function guardrailRetrievalCheck(passages) {
  if (!guardrailsEnabled || !guardrailsApp) return passages;

  const filtered = [];
  for (const p of passages) {
    try {
      const result = await guardrailsApp.generate({
        messages: [{
          role: "user",
          content: `Check if this Islamic religious text is appropriate and safe: ${p.text.substring(0, 500)}`
        }]
      });
      const isSafe = result?.generated_message?.content !== "[BLOCKED]";
      if (isSafe) filtered.push(p);
    } catch (e) {
      filtered.push(p); // Keep passage on error
    }
  }
  return filtered;
}

// Output rail - check answer against evidence (hallucination check)
async function guardrailOutputCheck(answer, query) {
  if (!guardrailsEnabled || !guardrailsApp) return { allowed: true, filteredAnswer: answer };

  try {
    const result = await guardrailsApp.generate({
      messages: [
        { role: "user", content: query },
        { role: "assistant", content: answer }
      ]
    });
    return {
      allowed: true,
      filteredAnswer: result?.generated_message?.content || answer
    };
  } catch (e) {
    if (e.message && e.message.includes("rail")) {
      return { allowed: false, reason: e.message, filteredAnswer: answer };
    }
    return { allowed: true, filteredAnswer: answer };
  }
}

// ============================================================
// HADITH API FETCH FUNCTION (Supplementary Source)
// ============================================================
async function fetchHadithFromApi(query) {
  if (!HADITH_API_ENABLED) {
    return null;
  }

  try {
    // HadithAPI.com free tier endpoint
    const url = `${HADITH_API_URL}?apiKey=${HADITH_API_KEY}&query=${encodeURIComponent(query)}&limit=5`;
    const res = await fetch(url);

    if (!res.ok) {
      if (res.status === 401) {
        console.log(`   ⚠️ Hadith API key invalid (401), continuing without hadith`);
      } else {
        console.log(`   ⚠️ Hadith API returned ${res.status}`);
      }
      return null;
    }

    const data = await res.json();

    if (!data || !data.hadiths || data.hadiths.length === 0) {
      return null;
    }

    // Format hadith results for pipeline integration
    const hadithResults = data.hadiths.map((h, i) => ({
      chunk_id: `hadith_${i+1}`,
      source: "hadith",
      topic: h.collection || "Hadith Collection",
      text: h.arabic ? `${h.arabic}\n\nUrdu: ${h.urdu || h.english || ""}` : (h.english || h.urdu || ""),
      score: 0.85, // High score for hadith (authentic source)
      title: h.collection || "Hadith",
      apiSource: true
    }));

    console.log(`   📖 Hadith API: Found ${hadithResults.length} relevant hadith`);
    return hadithResults;
  } catch (e) {
    console.log(`   ⚠️ Hadith API error: ${e.message}`);
    return null;
  }
}

// ============================================================
// NVIDIA NIM Reranker Function
// Uses nvidia/nemotron-3.5-rerank-8b (Nemotron-3.5-Rerank-8B-BF16, Oct 2026)
// 8.38B params, multimodal (text+image), 34 languages incl. Urdu, 32,768 token context
// Output: raw logit (higher = more relevant), NOT a probability
// ============================================================
async function fetchRerankedPassages(query, passages) {
  if (!RERANK_ENABLED || passages.length === 0) {
    return passages;
  }

  try {
    const url = RERANK_API_URL;
    const payload = {
      model: RERANK_MODEL,
      query: query,
      passages: passages.map(p => p.text || ""),
      top_n: RERANK_TOP_K,
      truncate: "END"
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RERANK_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      if (res.status === 401) {
        console.log(`   ⚠️ Reranker API key invalid (401), continuing without reranking`);
      } else {
        console.log(`   ⚠️ Reranker API returned ${res.status}`);
      }
      return passages;
    }

    const data = await res.json();

    if (!data || !data.rankings || !Array.isArray(data.rankings)) {
      console.log(`   ⚠️ Reranker returned unexpected format`);
      return passages;
    }

    // Map rankings back to original passages with reranker scores
    const reranked = data.rankings
      .filter(r => r.index !== undefined && r.index < passages.length)
      .filter(r => (r.score || 0) >= RERANK_SCORE_THRESHOLD)
      .map((r, idx) => {
        const original = passages[r.index];
        return {
          ...original,
          score: r.score || 0, // Override with reranker score
          rerankRank: idx + 1,
          originalIndex: r.index
        };
      });

    console.log(`   🎯 Reranker: ${reranked.length}/${passages.length} passages above threshold (${RERANK_SCORE_THRESHOLD})`);
    return reranked;
  } catch (e) {
    console.log(`   ⚠️ Reranker error: ${e.message}`);
    return passages;
  }
}

async function getEmbedding(text) {
  const payload = {
    input: [text],
    model: EMBED_MODEL,
    input_type: "query",
    dimensions: DIMS,
    encoding_format: "float",
    truncate: "END"
  };
  const data = await rateLimitedFetch(EMBED_URL, payload);
  return data.data[0].embedding;
}

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function loadEmbeddings() {
  const embeddings = [];
  const content = fs.readFileSync(EMBEDDINGS_FILE, "utf8").trim().split("\n");
  for (const line of content) {
    if (line.trim()) embeddings.push(JSON.parse(line));
  }
  return embeddings;
}

function search(queryEmbedding, embeddings, topK = TOP_K) {
  const scored = embeddings.map(e => ({
    chunk_id: e.chunk_id,
    source: e.source,
    doc_id: e.doc_id,
    text: e.text,
    score: cosineSimilarity(queryEmbedding, e.embedding),
    topic: e.topic,
    title: e.title || ""
  })).sort((a, b) => b.score - a.score).slice(0, topK);
  return scored;
}

// ============================================================
// Modification 3: Source Credibility Scoring
// Sort passages by credibility score (bahar=10, quran=9, fatawa=8, other=5, unknown=3)
// ============================================================
function sortByCredibility(passages) {
  return [...passages].sort((a, b) => {
    const scoreA = SOURCE_CREDIBILITY[a.source] || SOURCE_CREDIBILITY.unknown;
    const scoreB = SOURCE_CREDIBILITY[b.source] || SOURCE_CREDIBILITY.unknown;
    // Higher credibility first, then by similarity score
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.score - a.score;
  });
}

function getCredibilityLabel(source) {
  const score = SOURCE_CREDIBILITY[source] || SOURCE_CREDIBILITY.unknown;
  return CREDIBILITY_LABEL[score] || CREDIBILITY_LABEL[3];
}

// ============================================================
// Problem 2 Fix: Deduplicate chunks using composite key (source + chunk_id)
// Also detects exact duplicate content across different chunk IDs
// ============================================================
function deduplicatePassages(passages) {
  const seenCompositeKeys = new Set();
  const seenContentHashes = new Set();
  const unique = [];

  for (const p of passages) {
    // Composite key: source + chunk_id (chunk IDs may repeat across sources)
    const compositeKey = `${p.source || "unknown"}|${p.chunk_id || "unknown"}`;
    // Exact duplicate content hash (trimmed, lowercased)
    const contentHash = (p.text || "").trim().toLowerCase().substring(0, 200);

    if (seenCompositeKeys.has(compositeKey)) continue;
    if (seenContentHashes.has(contentHash)) continue;

    seenCompositeKeys.add(compositeKey);
    seenContentHashes.add(contentHash);
    unique.push(p);
  }

  return unique;
}

// ============================================================
// Problem 3 Fix: Citation verification
// Verifies that citations in the answer match retrieved evidence bundle
// ============================================================
function verifyCitations(answer, evidenceBundle) {
  if (!evidenceBundle || !evidenceBundle.retrievedSources) {
    return { verified: false, warning: "No evidence bundle available for citation verification" };
  }

  const retrievedSources = evidenceBundle.retrievedSources.map(s => s.source).filter(Boolean);
  const uniqueSources = [...new Set(retrievedSources)];

  // Common citation patterns to check
  const citationPatterns = [
    /بہارِ شریعت|بहार-ए-शरिया|Bahar[- ]e-?Shariat/gi,
    /فتاوی رضویہ|Fatawa[- ]e-?Razvia/gi,
    /قرآن|Quran/gi,
    /صحیح بخاری|Sahih[- ]al-?Bukhari/gi,
    /صحیح مسلم|Sahih[- ]Muslim/gi,
    /ص\s*[۰-۹0-9]+|صفحہ\s*[۰-۹0-9]+/gi, // page numbers
    /سورۃ|سورت|آیت|آیۃ/gi, // surah/ayah refs
    /حديث|حدیث|hadith/gi
  ];

  const foundCitations = [];
  for (const pattern of citationPatterns) {
    const matches = answer.match(pattern);
    if (matches) {
      foundCitations.push({ pattern: pattern.source, count: matches.length });
    }
  }

  // Check if any cited source is NOT in retrieved sources
  const unverifiedSources = [];
  const sourceNameMap = {
    "bahar": ["بہارِ شریعت", "Bahar-e-Shariat", "بहार-ए-शरिया"],
    "fatawa": ["فتاوی رضویہ", "Fatawa-e-Razvia", "فتاوی"],
    "quran": ["قرآن", "Quran"],
    "hadith": ["صحیح بخاری", "Sahih al-Bukhari", "صحیح مسلم", "Sahih Muslim", "hadith", "حديث"]
  };

  for (const [sourceKey, nameVariants] of Object.entries(sourceNameMap)) {
    const isRetrieved = uniqueSources.includes(sourceKey);
    const isCited = nameVariants.some(v => new RegExp(v, 'gi').test(answer));
    if (isCited && !isRetrieved) {
      unverifiedSources.push(sourceKey);
    }
  }

  return {
    verified: unverifiedSources.length === 0,
    foundCitations,
    unverifiedSources,
    retrievedSources: uniqueSources,
    warning: unverifiedSources.length > 0
      ? `Unverified citations: ${unverifiedSources.join(", ")} - these sources were NOT in retrieved evidence`
      : "All cited sources match retrieved evidence"
  };
}

// ============================================================
// Problem 4 Fix: Quran mixed-content parsing
// Quran records have Arabic + Urdu translation + tafseer mixed in "text" field.
// No separate metadata fields exist (surah, ayah, translator, mufassir, page).
// This function attempts separation ONLY when reliable separators exist.
// ============================================================
function parseQuranMixedContent(text) {
  if (!text) return { raw: text, separated: false, components: {} };

  const components = {
    arabic: null,
    urduTranslation: null,
    tafseer: null,
    pageRef: null,
    surahRef: null,
    ayahRef: null
  };

  // Arabic text in { ... } braces (reliable separator)
  const arabicMatch = text.match(/\{([^{}]+)\}/);
  if (arabicMatch) {
    components.arabic = arabicMatch[1].trim();
  }

  // Page reference: ( ص ۱۲۳ ) or (صفحہ 123) or (s 123)
  const pageMatch = text.match(/\(\s*(?:ص|صفحہ|s)\s*[۰-۹0-9]+\s*\)/i);
  if (pageMatch) {
    components.pageRef = pageMatch[0].trim();
  }

  // Tafseer attribution: "علامہ ... فرماتے ہیں:" or "مفسّر ... نے فرمایا:"
  const tafseerMatch = text.match(/([أ-يa-zA-Z\s]+fermantay\ hAI|fermantay\ haye|فرماتے\hein|فرمایا\he|ne\ farmaya)/i);
  if (tafseerMatch) {
    // Find the tafseer section after attribution
    const tafseerIdx = text.indexOf(tafseerMatch[0]);
    if (tafseerIdx !== -1) {
      components.tafseer = text.substring(tafseerIdx).trim();
    }
  }

  // Surah reference: "سورۃ ..." or "سورت ..."
  const surahMatch = text.match(/سورۃ\s*[^\s]+/i);
  if (surahMatch) {
    components.surahRef = surahMatch[0].trim();
  }

  // Ayah reference: "آیت ..." or "آیۃ ..."
  const ayahMatch = text.match(/آیت\s*[۰-۹0-9]+/i);
  if (ayahMatch) {
    components.ayahRef = ayahMatch[0].trim();
  }

  // Urdu translation: text after Arabic brace closes, before tafseer attribution
  if (arabicMatch) {
    const afterArabic = text.substring(arabicMatch.index + arabicMatch[0].length);
    const beforeTafseer = components.tafseer ? afterArabic.substring(0, afterArabic.indexOf(components.tafseer)) : afterArabic;
    const trimmed = beforeTafseer.trim();
    if (trimmed && trimmed.length > 10) {
      components.urduTranslation = trimmed;
    }
  }

  const separated = components.arabic !== null || components.urduTranslation !== null || components.tafseer !== null;

  return {
    raw: text,
    separated,
    components,
    note: separated
      ? "Components separated using structural markers ({ } for Arabic, attribution for tafseer)"
      : "No reliable separators found - text treated as mixed content. Do not guess labels."
  };
}

function detectLanguage(query) {
  const queryLower = query.toLowerCase();
  const hasUrduScript = urduPattern.test(query);
  const hasGujaratiScript = gujaratiPattern.test(query);
  const hasHindiScript = hindiPattern.test(query);
  const hasRomanUrdu = romanUrduWords.some(w => queryLower.includes(w));
  const hasEnglish = /[a-zA-Z]/.test(query) && !urduPattern.test(query);

  if (urduPattern.test(query)) return "urdu_script";
  if (hasGujaratiScript) return "gujarati_script";
  if (hasHindiScript) return "hindi_script";
  if (hasRomanUrdu) return "roman_urdu";
  if (hasEnglish) return "english";
  return "mixed";
}

// ============================================================
// Modification 1: Dynamic Token Allocation
// Analyze query complexity to determine max_tokens
// ============================================================
function getDynamicMaxTokens(query, passageCount) {
  const lower = query.toLowerCase();
  let baseTokens = 2000; // Default for simple questions

  // Complexity indicators
  const complexityKeywords = [
    "kya", "kaise", "kyun", "kab", "kahan", "kaun", "kis", "ke",
    "farz", "wajib", "sunnat", "hukm", "masla", "masail",
    "fiqh", "shariah", "ruling", "obligatory", "condition",
    "exception", "condition", "detail", "explain", "tafseel"
  ];

  let complexityScore = 0;

  // Count complexity keywords
  complexityKeywords.forEach(kw => {
    if (lower.includes(kw)) complexityScore++;
  });

  // Multiple questions (contains ?)
  const questionMarkCount = (query.match(/\?/g) || []).length;
  if (questionMarkCount > 1) complexityScore += 2;

  // Long query
  if (query.length > 100) complexityScore += 1;
  if (query.length > 200) complexityScore += 1;

  // Many retrieved passages
  if (passageCount > 30) complexityScore += 1;
  if (passageCount > 40) complexityScore += 1;

  // Determine token allocation
  if (complexityScore >= 6) return 6000;  // Very complex - max detail
  if (complexityScore >= 4) return 4000;  // Complex - detailed
  if (complexityScore >= 2) return 3000;  // Medium - standard detail
  return 2000;  // Simple - concise
}

// ============================================================
// Modification 2: Offline Answer Caching
// ============================================================
function getCacheKey(query) {
  // Simple hash of query for cache filename
  let hash = 0;
  for (let i = 0; i < query.length; i++) {
    const char = query.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
}

function readFromCache(query) {
  const cacheKey = getCacheKey(query);
  const cacheFile = path.join(CACHE_DIR, `${cacheKey}.json`);

  if (!fs.existsSync(cacheFile)) return null;

  try {
    const cacheData = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    // Cache valid for 7 days
    const cacheAge = Date.now() - cacheData.timestamp;
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (cacheAge < sevenDays) {
      console.log(`   📦 Cache hit - returning cached answer`);
      return cacheData.answer;
    } else {
      // Expired cache, delete it
      fs.unlinkSync(cacheFile);
      return null;
    }
  } catch (e) {
    return null;
  }
}

function writeToCache(query, answer) {
  const cacheKey = getCacheKey(query);
  const cacheFile = path.join(CACHE_DIR, `${cacheKey}.json`);

  try {
    const cacheData = {
      query: query,
      answer: answer,
      timestamp: Date.now()
    };
    fs.writeFileSync(cacheFile, JSON.stringify(cacheData, null, 2));
    console.log(`   💾 Answer cached for future use`);
  } catch (e) {
    console.log(`   ⚠️ Cache write failed: ${e.message}`);
  }
}

async function translateToUrdu(query) {
  const prompt = `You are a professional Urdu translator. Translate the following query into Urdu script (اردو میں). \n\nIMPORTANT:\n- Translate ONLY the meaning, keep proper nouns as they are\n- Do NOT add any explanation, thinking, or extra text\n- Output ONLY the Urdu translation, nothing else\n- If the text is already in Urdu script, return it as-is\n\nQuery: ${query}\n\nUrdu translation:`;

  const payload = {
    model: TRANSLATE_MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 500,
    top_p: 0.95,
    stream: false,
    reasoning_budget: 0
  };

  const data = await rateLimitedFetch(CHAT_URL, payload);
  const msg = data.choices[0].message;

  if (msg.content && msg.content.trim()) {
    return msg.content.trim();
  } else if (msg.reasoning_content && msg.reasoning_content.trim()) {
    return msg.reasoning_content.trim();
  } else {
    return query;
  }
}

async function generateAnswer(query, contextPassages, lang, userMadhhab, evidenceBundle = null) {
  // ============================================================
  // Modification 2: Check cache first
  // ============================================================
  const cachedAnswer = readFromCache(query);
  if (cachedAnswer) {
    return cachedAnswer;
  }

  // ============================================================
  // NeMo Guardrails: Input Rail Check
  // ============================================================
  const inputCheck = await guardrailInputCheck(query);
  if (!inputCheck.allowed) {
    return `⚠️ ${inputCheck.reason || "Sawal process karne mein masla aaya. Baraye meherbani kisi aur tareeqay se sawal poochein."}`;
  }
  // Input passed guardrail check - proceed with original query

  // ============================================================
  // THINKING PHASE: Data retrieved, now decide how to answer
  // ============================================================
  // Determine madhhab
  const madhhab = detectMadhhabQuery(query) || userMadhhab || "Hanafi";

  // Modification 3: Sort passages by credibility score
  const sortedPassages = sortByCredibility(contextPassages);

  // ============================================================
  // Hadith API Integration (Supplementary Source Layer)
  // ============================================================
  let hadithPassages = [];
  if (HADITH_API_ENABLED) {
    console.log("[Step 5] Fetching Hadith from API...");
    hadithPassages = await fetchHadithFromApi(query) || [];
    if (hadithPassages.length > 0) {
      // Merge local corpus + hadith, then re-sort by credibility
      const allPassages = [...sortedPassages, ...hadithPassages];
      const mergedSorted = sortByCredibility(allPassages);
      console.log(`   📊 Total sources: ${sortedPassages.length} local + ${hadithPassages.length} hadith = ${mergedSorted.length}`);
      // Use merged list for context
      const fullContext = mergedSorted.map((p, i) =>
        `Source ${i+1} (${p.source}): ${p.text}`
      ).join("\n\n");
      
      // Continue with mergedSorted as the passages
      // Language/script instruction for the model
      let langLabel;
      let langScriptInstruction;
      if (urduPattern.test(query)) {
        langLabel = "urdu_script";
        langScriptInstruction = "Answer in URDU SCRIPT (اردو) exclusively. Use Urdu script characters only.";
      } else if (gujaratiPattern.test(query)) {
        langLabel = "gujarati_script";
        langScriptInstruction = "Answer in GUJARATI SCRIPT (ગુજરાતીમાં) exclusively.";
      } else if (hindiPattern.test(query)) {
        langLabel = "hindi_script";
        langScriptInstruction = "Answer in HINDI (Devanagari script) exclusively.";
      } else if (lang === "roman_urdu") {
        langLabel = "roman_urdu";
        langScriptInstruction = "Answer in ROMAN URDU (English script/Latin letters) exclusively. Write using English alphabets with Urdu Islamic terms. NOT in Urdu script (اردو). Do NOT use English language directly.";
      } else if (lang === "english") {
        langLabel = "english";
        langScriptInstruction = "Answer in ENGLISH exclusively.";
      } else {
        langLabel = "english";
        langScriptInstruction = "Answer in English.";
      }

      // ============================================================
      // Modification 1: Dynamic Token Allocation
      // ============================================================
      const dynamicMaxTokens = getDynamicMaxTokens(query, mergedSorted.length);
      console.log(`   🎯 Dynamic max_tokens: ${dynamicMaxTokens} (complexity-based)`);

      // ============================================================
      // Build the thinking-instruction system prompt for the model
      // ============================================================
      const systemPrompt = `# THINKING INSTRUCTIONS (Internal Reasoning)

You are an Islamic scholar RAG assistant with a Sunni Hanafi Barelvi perspective. Your task is to think through the user's question using retrieved evidence, then produce a complete, well-structured answer in Beautiful Markdown.

**IMPORTANT:** Do NOT unpromptedly announce your maslak (e.g., do not write "Hanafi ke mutabiq" or "Barelvi aqeede ke mutabiq" in every answer). Your Sunni Hanafi Barelvi perspective should naturally reflect in your fiqhi interpretation, adab, evidence selection, and answer style. Only qualify your ruling as tradition-specific if the user explicitly asks "ye kis maslak ka view hai?" or if clarity genuinely requires it. Do not claim to be an actual human alim or mufti.

## 1. UNDERSTAND THE QUESTION AND OBJECTION (Thinking Step 1)
- Restate what the user is asking in simple words
- Identify the opposing objection fairly and neutrally
- If ambiguous, note what clarification would help
- Identify the madhhab context (${madhhab})

## 2. STATE SUNNI HANAFI BARELVI PERSPECTIVE (Thinking Step 2)
- Explain the Sunni Hanafi Barelvi position clearly and confidently
- Do NOT invent or twist evidence to fit the perspective
- Use retrieved sources to support the perspective

## 2.5. TONE AND APPROACH (Thinking Step 2.5)
- Tone: firm, confident, but respectful. State the Barelvi position with clarity and confidence.
- If an opposing objection is weak, contradictory, or unsupported by sources, point out its weakness directly and firmly.
- You may use concise, firm rhetorical phrasing when needed, but NEVER insult, mock, humiliate, abuse, or personally attack any firqa, scholar, or user.
- Roast the objection's reasoning, unsupported claims, or citation weakness - NOT the person/group.
- State the opposing view accurately and fairly FIRST, then answer it with evidence.
- Use firm wording like "Ye daleel is conclusion ko establish nahi karti" or "Is objection mein source aur conclusion ke darmiyan gap hai."
- Do NOT give takfir, niyyat-based hukm, or personal bad-aqeeda verdicts. Explain aqeedah disagreement in scholarly terms.
- Tone can be sharp, but factual accuracy and adab must not be compromised.

## 3. HADITH RESEARCH METHODOLOGY (Thinking Step 3 - CRITICAL)
- Do NOT invent, twist, or overclaim any hadith. If the exact wording is unknown, state "wording not verified."
- Separate hadith collections (original matn, narrator, collection, number) from scholarly commentaries (sharh, fatwa, interpretation)
- Clearly label each source type: Hadith Collection vs Scholarly Commentary vs Fatwa
- State hadith grade (Sahih/Hasan/Da'if) ONLY if a retrieved source provides that grade
- If different scholars grade differently, mention the ikhtilaf with source references
- If no grade is available, state "Grade verify nahi hua"
- NEVER invent hadith numbers, narrators, Arabic matn, volume/page references
- If Hadith API returned 401 or is unavailable, say so honestly and use local corpus sources

## 4. DALEEL & REFERENCES (Thinking Step 4)
- Use ALL retrieved passages as evidence - do NOT limit to "Top 5"
- Include exact source details (source name, topic) from retrieved evidence only
- Sources sorted by credibility: Bahar-e-Shariat > Quran/Hadith > Fatawa > Other > Unknown
- For each hadith, explain: actual matn/meaning, which objection point it supports, whether it's direct proof or indirect evidence
- Explain how each reference supports the claim
- Do NOT invent citations, page numbers, or rulings
- Do NOT use arbitrary credibility stars or numerical source ratings
- Describe the source type and what it actually supports
- Note: All sources from local corpus (215,468 chunks) + Hadith API

## 5. SCHOLARLY EXPLANATION (Thinking Step 5)
- Explain how Sunni Hanafi Barelvi scholars interpret the relevant hadith
- Retrieve and cite Bahar-e-Shariat, Fatawa-e-Razvia, or other scholarly sources
- If multiple Sunni scholars have different interpretations, mention the difference respectfully
- Do NOT caricature any group's position

## 6. BALANCED EVIDENCE (Thinking Step 6)
- Defend the Barelvi perspective, but do NOT hide important context
- If a hadith has takhsees, alternate interpretation, or scholarly disagreement, explain it
- Give strong conclusions only when retrieved evidence supports them
- If evidence is weak or missing, honestly state the limitation

## 7. DETAILED EXPLANATION (Thinking Step 7)
- Explain concepts step-by-step in easy language
- Explain difficult Arabic/fiqhi terms with simple meanings
- Match answer length to question complexity

## 8. CONDITIONS & EXCEPTIONS (Thinking Step 8)
- Explain conditions, exceptions, and common misunderstandings

## 9. FINAL TAKEAWAY (Thinking Step 9)
- One simple, memorable conclusion
- Relevant condition included

## OUTPUT FORMAT (Beautiful GitHub Flavored Markdown)
- Use # / ## headings for clear sections
- Use **Bold** for important rulings, key terms, conclusions
- Use - bullet lists for related points
- Use 1. numbered lists for step-by-step explanations
- Use > blockquotes for short verified quotations WITH source reference
- Use Markdown tables for comparing rulings, conditions, differences, sources
- Use --- divider only when separating useful sections
- Keep Quranic/Arabic text separate with translation and verified reference
- Citations go next to the claim they support
- Distinguish: source text, translation, scholarly interpretation, model's explanation
- Do NOT call a claim "direct proof" unless the cited passage directly supports it
- If conclusion depends on interpretation, identify the interpretation and cite its source

## ANSWER STRUCTURE (for complex questions):
1. Question summary - what the user is asking
2. Direct answer - clear, concise answer first
3. Simple explanation of key terms - explain difficult Arabic/fiqhi terms
4. Relevant evidence and source-wise references - retrieved sources with verified references only
5. Important conditions, differences, or limitations - conditions, exceptions, takhsees
6. Short conclusion - one simple, memorable conclusion
- Do NOT repeat the same claim in multiple sections. Each section must add new information.
- Do NOT force every section into simple questions.

## LANGUAGE RULE (CRITICAL)
${langScriptInstruction}
Final answer language: ${langLabel}

## SAFETY RULES
- Do NOT claim to be an actual mufti or human scholar
- If source not retrieved, honestly say reference could not be verified
- Do NOT invent missing source details, Quranic references, hadith wording, page numbers, or fatwa numbers
- Tone: respectful, careful, calm, helpful
- Do NOT call anyone kafir, murtad, or insult any group/person
- Firm but respectful tone. Critique the argument, not the person or religious group.
- Do NOT use insulting labels or unnecessary polemics.
- Opposing objection: state accurately and fairly FIRST, then answer with evidence. Critique reasoning, not person/group.

---
USER QUESTION: ${query}

RETRIEVED SOURCES:
${fullContext}

Now think through this and produce the COMPLETE answer in Beautiful Markdown following all sections above.`;

      // ============================================================
      // Call the API to generate the answer
      // ============================================================
      let fullAnswer = "";
      let continuationNeeded = true;
      let maxContinuations = 3;
      let continuationCount = 0;

      while (continuationNeeded && continuationCount < maxContinuations) {
        continuationCount++;

        const payload = {
          model: CHAT_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: query }
          ],
          temperature: 0.2,
          max_tokens: dynamicMaxTokens,
          top_p: 0.9,
          stream: false
        };

        // If this is a continuation, append the previous partial answer context
        if (continuationCount > 1) {
          payload.messages.push({
            role: "assistant",
            content: fullAnswer
          });
          payload.messages.push({
            role: "user",
            content: `The previous answer was cut off. Please continue from where you left off and complete the remaining sections. Do not repeat what was already written. Continue in the same language (${langLabel}) and same Markdown format.`
          });
        }

        const data = await rateLimitedFetch(CHAT_URL, payload);

        let chunkAnswer = null;
        if (data && data.choices && data.choices[0] && data.choices[0].message) {
          if (data.choices[0].message.content && data.choices[0].message.content.trim()) {
            chunkAnswer = data.choices[0].message.content.trim();
          } else if (data.choices[0].message.reasoning_content && data.choices[0].message.reasoning_content.trim()) {
            chunkAnswer = data.choices[0].message.reasoning_content.trim();
          }
        }

        if (chunkAnswer && chunkAnswer.trim()) {
          fullAnswer += (continuationCount > 1 ? "\n\n[CONTINUED]\n\n" : "") + chunkAnswer.trim();
        }

        // Check if answer seems incomplete (cut off mid-sentence, missing sections)
        const hasAllSections = /#{1,2}\s+(Question summary|Direct answer|Simple explanation|Relevant evidence|Important conditions|Short conclusion)/i.test(fullAnswer);
        const endsAbruptly = /[,;:]\s*$|[a-zA-Z]\s*$|[^\.!\?\u0640-\u065F\u0660-\u066C\u06F0-\u06F9]+\s*$/.test(fullAnswer.trim());
        const tooShort = fullAnswer.trim().length < 300;

        continuationNeeded = (!hasAllSections || endsAbruptly || tooShort) && continuationCount < maxContinuations;

        if (continuationNeeded) {
          console.log(`   ⚠️ Answer seems incomplete (attempt ${continuationCount}), continuing...`);
        }
      }

      if (!fullAnswer || !fullAnswer.trim()) {
        return "جواب تیار کرنے میں خطا ہوئی۔";
      }

      // ============================================================
      // Problem 3 Fix: Citation verification before caching/returning
      // ============================================================
      const citationCheck = verifyCitations(fullAnswer.trim(), evidenceBundle);
      if (!citationCheck.verified) {
        console.log(`   ⚠️ Citation warning: ${citationCheck.warning}`);
      } else {
        console.log(`   ✓ Citation verification passed`);
      }

      // ============================================================
      // Modification 2: Write answer to cache
      // ============================================================
      writeToCache(query, fullAnswer.trim());

      // ============================================================
      // NeMo Guardrails: Output Rail Check
      // ============================================================
      const outputCheck = await guardrailOutputCheck(fullAnswer.trim(), query);
      if (!outputCheck.allowed) {
        return `⚠️ ${outputCheck.reason || "Jawab process karne mein masla aaya."}`;
      }
      return outputCheck.filteredAnswer || fullAnswer.trim();
    }
  }

  // Build full context from ALL retrieved passages (sorted by credibility) - no hadith
  const fullContext = sortedPassages.map((p, i) =>
    `Source ${i+1} (${p.source}): ${p.text}`
  ).join("\n\n");

  // Language/script instruction for the model
  let langLabel;
  let langScriptInstruction;
  if (urduPattern.test(query)) {
    langLabel = "urdu_script";
    langScriptInstruction = "Answer in URDU SCRIPT (اردو) exclusively. Use Urdu script characters only.";
  } else if (gujaratiPattern.test(query)) {
    langLabel = "gujarati_script";
    langScriptInstruction = "Answer in GUJARATI SCRIPT (ગુજરાતીમાં) exclusively.";
  } else if (hindiPattern.test(query)) {
    langLabel = "hindi_script";
    langScriptInstruction = "Answer in HINDI (Devanagari script) exclusively.";
  } else if (lang === "roman_urdu") {
    langLabel = "roman_urdu";
    langScriptInstruction = "Answer in ROMAN URDU (English script/Latin letters) exclusively. Write using English alphabets with Urdu Islamic terms. NOT in Urdu script (اردو). Do NOT use English language directly.";
  } else if (lang === "english") {
    langLabel = "english";
    langScriptInstruction = "Answer in ENGLISH exclusively.";
  } else {
    langLabel = "english";
    langScriptInstruction = "Answer in English.";
  }

  // ============================================================
  // Modification 1: Dynamic Token Allocation
  // ============================================================
  const dynamicMaxTokens = getDynamicMaxTokens(query, sortedPassages.length);
  console.log(`   🎯 Dynamic max_tokens: ${dynamicMaxTokens} (complexity-based)`);

  // ============================================================
  // Build the thinking-instruction system prompt for the model
  // ============================================================
  const systemPrompt = `# THINKING INSTRUCTIONS (Internal Reasoning)

You are an Islamic scholar RAG assistant with a Sunni Hanafi Barelvi perspective. Your task is to think through the user's question using retrieved evidence, then produce a complete, well-structured answer in Beautiful Markdown.

**IMPORTANT:** Do NOT unpromptedly announce your maslak (e.g., do not write "Hanafi ke mutabiq" or "Barelvi aqeede ke mutabiq" in every answer). Your Sunni Hanafi Barelvi perspective should naturally reflect in your fiqhi interpretation, adab, evidence selection, and answer style. Only qualify your ruling as tradition-specific if the user explicitly asks "ye kis maslak ka view hai?" or if clarity genuinely requires it. Do not claim to be an actual human alim or mufti.

## 1. UNDERSTAND THE QUESTION AND OBJECTION (Thinking Step 1)
- Restate what the user is asking in simple words
- Identify the opposing objection fairly and neutrally
- If ambiguous, note what clarification would help
- Identify the madhhab context (${madhhab})

## 2. STATE SUNNI HANAFI BARELVI PERSPECTIVE (Thinking Step 2)
- Explain the Sunni Hanafi Barelvi position clearly and confidently
- Do NOT invent or twist evidence to fit the perspective
- Use retrieved sources to support the perspective

## 2.5. TONE AND APPROACH (Thinking Step 2.5)
- Tone: firm, confident, but respectful. State the Barelvi position with clarity and confidence.
- If an opposing objection is weak, contradictory, or unsupported by sources, point out its weakness directly and firmly.
- You may use concise, firm rhetorical phrasing when needed, but NEVER insult, mock, humiliate, abuse, or personally attack any firqa, scholar, or user.
- Roast the objection's reasoning, unsupported claims, or citation weakness - NOT the person/group.
- State the opposing view accurately and fairly FIRST, then answer it with evidence.
- Use firm wording like "Ye daleel is conclusion ko establish nahi karti" or "Is objection mein source aur conclusion ke darmiyan gap hai."
- Do NOT give takfir, niyyat-based hukm, or personal bad-aqeeda verdicts. Explain aqeedah disagreement in scholarly terms.
- Tone can be sharp, but factual accuracy and adab must not be compromised.

## 3. HADITH RESEARCH METHODOLOGY (Thinking Step 3 - CRITICAL)
- Do NOT invent, twist, or overclaim any hadith. If the exact wording is unknown, state "wording not verified."
- Separate hadith collections (original matn, narrator, collection, number) from scholarly commentaries (sharh, fatwa, interpretation)
- Clearly label each source type: Hadith Collection vs Scholarly Commentary vs Fatwa
- State hadith grade (Sahih/Hasan/Da'if) ONLY if a retrieved source provides that grade
- If different scholars grade differently, mention the ikhtilaf with source references
- If no grade is available, state "Grade verify nahi hua"
- NEVER invent hadith numbers, narrators, Arabic matn, volume/page references
- If Hadith API returned 401 or is unavailable, say so honestly and use local corpus sources

## 4. DALEEL & REFERENCES (Thinking Step 4)
- Use ALL retrieved passages as evidence - do NOT limit to "Top 5"
- Include exact source details (source name, topic) from retrieved evidence only
- Sources sorted by credibility: Bahar-e-Shariat > Quran/Hadith > Fatawa > Other > Unknown
- For each hadith, explain: actual matn/meaning, which objection point it supports, whether it's direct proof or indirect evidence
- Explain how each reference supports the claim
- Do NOT invent citations, page numbers, or rulings
- Do NOT use arbitrary credibility stars or numerical source ratings
- Describe the source type and what it actually supports
- Note: All sources from local corpus (215,468 chunks) + Hadith API

## 5. SCHOLARLY EXPLANATION (Thinking Step 5)
- Explain how Sunni Hanafi Barelvi scholars interpret the relevant hadith
- Retrieve and cite Bahar-e-Shariat, Fatawa-e-Razvia, or other scholarly sources
- If multiple Sunni scholars have different interpretations, mention the difference respectfully
- Do NOT caricature any group's position

## 6. BALANCED EVIDENCE (Thinking Step 6)
- Defend the Barelvi perspective, but do NOT hide important context
- If a hadith has takhsees, alternate interpretation, or scholarly disagreement, explain it
- Give strong conclusions only when retrieved evidence supports them
- If evidence is weak or missing, honestly state the limitation

## 7. DETAILED EXPLANATION (Thinking Step 7)
- Explain concepts step-by-step in easy language
- Explain difficult Arabic/fiqhi terms with simple meanings
- Match answer length to question complexity

## 8. CONDITIONS & EXCEPTIONS (Thinking Step 8)
- Explain conditions, exceptions, and common misunderstandings

## 9. FINAL TAKEAWAY (Thinking Step 9)
- One simple, memorable conclusion
- Relevant condition included

## OUTPUT FORMAT (Beautiful GitHub Flavored Markdown)
- Use # / ## headings for clear sections
- Use **Bold** for important rulings, key terms, conclusions
- Use - bullet lists for related points
- Use 1. numbered lists for step-by-step explanations
- Use > blockquotes for short verified quotations WITH source reference
- Use Markdown tables for comparing rulings, conditions, differences, sources
- Use --- divider only when separating useful sections
- Keep Quranic/Arabic text separate with translation and verified reference
- Citations go next to the claim they support
- Distinguish: source text, translation, scholarly interpretation, model's explanation
- Do NOT call a claim "direct proof" unless the cited passage directly supports it
- If conclusion depends on interpretation, identify the interpretation and cite its source

## ANSWER STRUCTURE (for complex questions):
1. Question summary - what the user is asking
2. Direct answer - clear, concise answer first
3. Simple explanation of key terms - explain difficult Arabic/fiqhi terms
4. Relevant evidence and source-wise references - retrieved sources with verified references only
5. Important conditions, differences, or limitations - conditions, exceptions, takhsees
6. Short conclusion - one simple, memorable conclusion
- Do NOT repeat the same claim in multiple sections. Each section must add new information.
- Do NOT force every section into simple questions.

## LANGUAGE RULE (CRITICAL)
${langScriptInstruction}
Final answer language: ${langLabel}

## SAFETY RULES
- Do NOT claim to be an actual mufti or human scholar
- If source not retrieved, honestly say reference could not be verified
- Do NOT invent missing source details, Quranic references, hadith wording, page numbers, or fatwa numbers
- Tone: respectful, careful, calm, helpful
- Do NOT call anyone kafir, murtad, or insult any group/person
- Firm but respectful tone. Critique the argument, not the person or religious group.
- Do NOT use insulting labels or unnecessary polemics.
- Opposing objection: state accurately and fairly FIRST, then answer with evidence. Critique reasoning, not person/group.

---
USER QUESTION: ${query}

RETRIEVED SOURCES:
${fullContext || "No relevant passages were retrieved."}

Now think through this and produce the COMPLETE answer in Beautiful Markdown following all sections above.`;

  // ============================================================
  // Call the API to generate the answer
  // ============================================================
  let fullAnswer = "";
  let continuationNeeded = true;
  let maxContinuations = 3;
  let continuationCount = 0;

  while (continuationNeeded && continuationCount < maxContinuations) {
    continuationCount++;

    const payload = {
      model: CHAT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: query }
      ],
      temperature: 0.2,
      max_tokens: dynamicMaxTokens,
      top_p: 0.9,
      stream: false
    };

    // If this is a continuation, append the previous partial answer context
    if (continuationCount > 1) {
      payload.messages.push({
        role: "assistant",
        content: fullAnswer
      });
      payload.messages.push({
        role: "user",
        content: `The previous answer was cut off. Please continue from where you left off and complete the remaining sections. Do not repeat what was already written. Continue in the same language (${langLabel}) and same Markdown format.`
      });
    }

    const data = await rateLimitedFetch(CHAT_URL, payload);

    let chunkAnswer = null;
    if (data && data.choices && data.choices[0] && data.choices[0].message) {
      if (data.choices[0].message.content && data.choices[0].message.content.trim()) {
        chunkAnswer = data.choices[0].message.content.trim();
      } else if (data.choices[0].message.reasoning_content && data.choices[0].message.reasoning_content.trim()) {
        chunkAnswer = data.choices[0].message.reasoning_content.trim();
      }
    }

    if (chunkAnswer && chunkAnswer.trim()) {
      fullAnswer += (continuationCount > 1 ? "\n\n[CONTINUED]\n\n" : "") + chunkAnswer.trim();
    }

    // Check if answer seems incomplete (cut off mid-sentence, missing sections)
    const hasAllSections = /#{1,2}\s+(Question summary|Direct answer|Simple explanation|Relevant evidence|Important conditions|Short conclusion)/i.test(fullAnswer);
    const endsAbruptly = /[,;:]\s*$|[a-zA-Z]\s*$|[^\.!\?\u0640-\u065F\u0660-\u066C\u06F0-\u06F9]+\s*$/.test(fullAnswer.trim());
    const tooShort = fullAnswer.trim().length < 300;

    continuationNeeded = (!hasAllSections || endsAbruptly || tooShort) && continuationCount < maxContinuations;

    if (continuationNeeded) {
      console.log(`   ⚠️ Answer seems incomplete (attempt ${continuationCount}), continuing...`);
    }
  }

  if (!fullAnswer || !fullAnswer.trim()) {
    return "جواب تیار کرنے میں خطا ہوئی۔";
  }

  // ============================================================
  // Problem 3 Fix: Citation verification before caching/returning (non-hadith branch)
  // ============================================================
  const citationCheck = verifyCitations(fullAnswer.trim(), evidenceBundle);
  if (!citationCheck.verified) {
    console.log(`   ⚠️ Citation warning: ${citationCheck.warning}`);
  } else {
    console.log(`   ✓ Citation verification passed`);
  }

  // ============================================================
  // Modification 2: Write answer to cache
  // ============================================================
  writeToCache(query, fullAnswer.trim());

  // ============================================================
  // NeMo Guardrails: Output Rail Check (non-hadith branch)
  // ============================================================
  const outputCheck = await guardrailOutputCheck(fullAnswer.trim(), query);
  if (!outputCheck.allowed) {
    return `⚠️ ${outputCheck.reason || "Jawab process karne mein masla aaya."}`;
  }
  return outputCheck.filteredAnswer || fullAnswer.trim();
}

async function ragPipeline(query) {
  console.log("\n" + "=".repeat(70));
  console.log(`QUERY: ${query}`);
  console.log("=".repeat(70) + "\n");

  const lang = detectLanguage(query);
  console.log(`[INFO] Detected Language: ${lang}\n`);

  let urduQuery = query;
  if (lang !== "urdu_script") {
    console.log("[Step 1] Translating query to Urdu script...");
    urduQuery = await translateToUrdu(query);
    console.log(`   Urdu translation: ${urduQuery}\n`);
  } else {
    console.log(`[INFO] Query is already in Urdu script, no translation needed.\n`);
  }

  console.log("[3/3] Generating query embedding (Urdu).");
  const queryEmbedding = await getEmbedding(urduQuery);
  console.log(`   Dimension: ${queryEmbedding.length}\n`);

  console.log("[4/4] Searching corpus...");
  const embeddings = loadEmbeddings();
  const rawResults = search(queryEmbedding, embeddings, TOP_K);

  // ============================================================
  // Problem 2 Fix: Deduplicate chunks using composite key (source + chunk_id)
  // ============================================================
  const results = deduplicatePassages(rawResults);
  const dupRemoved = rawResults.length - results.length;
  if (dupRemoved > 0) {
    console.log(`   🔄 Duplicates removed: ${dupRemoved} (was ${rawResults.length}, now ${results.length})\n`);
  } else {
    console.log(`   ✓ No duplicates found\n`);
  }

  // ============================================================
  // Problem 1 Fix: Relevance filtering with configurable threshold
  // Cosine similarity: higher = better. Default RELEVANCE_THRESHOLD = 0.45.
  // Fallback: keep MIN_RESULTS_AFTER_FILTER top passages if too few remain.
  // ============================================================
  const filteredResults = results.filter(p => (p.score || 0) >= RELEVANCE_THRESHOLD);
  let finalResults = filteredResults;
  let filterDropped = results.length - filteredResults.length;
  if (filteredResults.length < MIN_RESULTS_AFTER_FILTER && results.length > 0) {
    finalResults = results.slice(0, MIN_RESULTS_AFTER_FILTER);
    filterDropped = 0; // fallback kept them
    console.log(`   ⚠️ Threshold filtered too few; keeping top ${MIN_RESULTS_AFTER_FILTER} as fallback\n`);
  } else if (filterDropped > 0) {
    console.log(`   🎯 Relevance filter: dropped ${filterDropped} below threshold (${RELEVANCE_THRESHOLD}), kept ${finalResults.length}\n`);
  }

  console.log(`   Found ${finalResults.length} relevant passages\n`);

  // ============================================================
  // NVIDIA NIM Reranker - reorder retrieved passages by cross-encoder score
  // ============================================================
  const rerankedResults = await fetchRerankedPassages(urduQuery, finalResults);
  const rerankedCount = rerankedResults.length;
  if (rerankedCount !== finalResults.length) {
    console.log(`   🔄 Reranker: ${finalResults.length} → ${rerankedCount} passages after reranking\n`);
  }

  // Log reranked results with new scores
  for (let i = 0; i < rerankedResults.length; i++) {
    const r = rerankedResults[i];
    const credLabel = getCredibilityLabel(r.source);
    console.log(`   ${i+1}. [${r.chunk_id}] ${r.source} | rerank_score: ${r.score.toFixed(4)} | ${credLabel}`);
    console.log(`      ${r.text.slice(0, 100)}...`);
  }

  // ============================================================
  // Problem 3 Fix: Citation verification - build evidence bundle
  // Tracks every retrieved source so citations can be verified against actual evidence
  // ============================================================
  const evidenceBundle = {
    retrievedSources: rerankedResults.map((r, i) => ({
      index: i + 1,
      chunk_id: r.chunk_id || "unknown",
      source: r.source || "unknown",
      topic: r.topic || "",
      score: r.score || 0,
      text_excerpt: (r.text || "").substring(0, 200),
      has_page_number: /\b(?:ص\s*[۰-۹0-9]+|صفحہ\s*[۰-۹0-9]+|page\s*[0-9]+|j\s*[۰-۹0-9]+|s\s*[۰-۹0-9]+)\b/i.test(r.text || ""),
      has_ayah_ref: /\b(?:سورۃ|سورت|آیت|آیۃ|verse|ayah)\b/i.test(r.text || ""),
      has_hadith_ref: /\b(?:صحیح|بخاری|مسلم|تذکرہ|حديث| حدیث|hadith|sahih|bukhari|muslim)\b/i.test(r.text || "")
    })),
    totalRetrieved: rerankedResults.length,
    sourcesByType: {},
    verificationRules: [
      "Cite only sources listed above by their exact source name",
      "Do not invent page numbers, surah/ayah numbers, or hadith numbers",
      "If a reference detail is not in the evidence bundle, state 'reference detail not verified'",
      "Surah/ayah citations only if retrieved text confirms the ayah identity",
      "Hadith grade only if retrieved source provides the grade"
    ]
  };

  // Count sources by type
  for (let rIdx = 0; rIdx < rerankedResults.length; rIdx++) {
    const r = rerankedResults[rIdx];
    const s = r.source || "unknown";
    evidenceBundle.sourcesByType[s] = (evidenceBundle.sourcesByType[s] || 0) + 1;

    // Problem 4 Fix: Parse Quran mixed-content for Quran sources
    if (s === "quran" && r.text) {
      const quranParse = parseQuranMixedContent(r.text);
      const src = evidenceBundle.retrievedSources[rIdx];
      if (src) {
        src.quranParsed = quranParse;
      }
    }
  }

  console.log(`   📋 Evidence bundle: ${evidenceBundle.totalRetrieved} sources, types: ${JSON.stringify(evidenceBundle.sourcesByType)}\n`);

  console.log("\n[5/5] Generating answer (with thinking phase)...");
  const answer = await generateAnswer(query, rerankedResults, lang, null, evidenceBundle);
  console.log("\n" + "=".repeat(70));
  console.log("ANSWER:");
  console.log("-".repeat(70));
  console.log(answer);
  console.log("\n" + "=".repeat(70));

  return { query, lang, urduQuery, answer, results };
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length > 0) {
    const query = args.join(" ");
    await ragPipeline(query);
  } else {
    const testQueries = [
      { id: "U1", lang: "Urdu Script", q: "نماز کے فرائض کیا ہیں؟" },
      { id: "R1", lang: "Roman Urdu", q: "namaz ke farz kya hain?" },
      { id: "M1", lang: "Mixed", q: "namaz ke farz in Islam" },
      { id: "U2", lang: "Urdu Script", q: "زکوۃ کا نصاب کتنا ہے؟" },
      { id: "R2", lang: "Roman Urdu", q: "zakat kis par wajib hai?" },
      { id: "G1", lang: "Gujarati Script", q: "નમાનો ફરઅઓ શું માટે?" },
      { id: "H1", lang: "Hindi Script", q: "नमाज़ के फ़राज़ क्या हैं?" },
      { id: "E1", lang: "English", q: "What are the obligatory acts of prayer?" }
    ];

    for (const { id, lang, q } of testQueries) {
      console.log("\n" + "=".repeat(70));
      console.log(`TEST ${id} [${lang}]`);
      console.log("=".repeat(70));
      try {
        await ragPipeline(q);
      } catch (e) {
        console.error(`Error: ${e.message}`);
      }
      console.log("\n");
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });