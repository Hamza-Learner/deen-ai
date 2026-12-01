const fs = require('fs');
const API_KEY = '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';

async function getEmbedding(text) {
  const res = await fetch('https://integrate.api.nvidia.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'nvidia/nemotron-3.5-embed-1b', input: [text], input_type: 'query', dimensions: 300, encoding_format: 'float', truncate: 'END' }),
  });
  const data = await res.json();
  return data.data?.[0]?.embedding || null;
}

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

async function chat(systemPrompt, userQuery) {
  const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
      messages: [{ role: 'user', content: systemPrompt + '\n\nUser Question: ' + userQuery }],
      temperature: 0.3,
      max_tokens: 1000,
      stream: false
    }),
  });
  const data = await res.json();
  const choice = data.choices?.[0]?.message || {};
  return choice.content || choice.reasoning_content || 'NO ANSWER';
}

const SCHOLAR_CHARACTER = 'You are Deen.ai, an Islamic knowledge assistant — an Ahl-e-Sunnat wa Jama\'at (Sunni Barelvi) alim. Tone: Gentle, compassionate, respectful. Language matching: Reply in SAME language as user. Keep answers concise and accurate. Answer based on context provided.';

const romanUrduWords = ["namaz","wuzu","rozay","zakat","hajj","talaq","qurbani","nikah","roza","sehri","iftar","eid","jummah","sadaqah","fitrah","qurban","mubarak","inshaAllah","mashaAllah","wallah","subhanAllah","alhamdulillah","salawat","durud","nabi","muhammad","isa","imran","yusuf","ayub","hud","nooh","safaa","marwa","saee","tawaf","sadaqah","fitrah","qurban","udhiyah","hady","mubarak","inshaAllah","mashaAllah","wallah","subhanAllah","alhamdulillah"];
const urduPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50\u00AD\uFEFF]/;
const gujaratiPattern = /[\u0A80-\u0AFF]/;
const hindiPattern = /[\u0900-\u097F]/;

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

function isSimpleGreeting(query) {
  const lower = query.trim().toLowerCase();
  const greetings = ["hi","hello","hey","good morning","good afternoon","good evening","good night","how are you","how are you doing","how's it going","what's up","whats up","greetings","salam","assalamualaikum","assalam o alaikum","walaikum assalam","walikum assalam","kese ho","kaisa ho","kaisi ho","kaise ho","kyun ho","kya haal hai","kya haal","haal kaisa hai","haal kaisi hai","kya chal raha hai","namaste","namaskar","ram ram","jai shri ram","shukriya","dhanyavad","thank you","thanks","bye","alvida","khuda hafiz","allah hafiz","goodbye","see you","phir milenge"];
  // Check exact match OR if any greeting word is contained in the query
  if (greetings.includes(lower)) return true;
  // Check if query starts with or contains a greeting word
  for (const g of greetings) {
    if (lower.includes(g)) return true;
  }
  return false;
}

async function testSimple() {
  console.log('=== TEST 1: Simple Question ===');
  console.log('Input: Salam kese ho aap');
  console.log('');

  const isGreeting = isSimpleGreeting('Salam kese ho aap');
  console.log('Is simple greeting:', isGreeting);

  if (isGreeting) {
    const lang = detectLanguage('Salam kese ho aap');
    console.log('Detected language:', lang);

    const responses = {
      roman_urdu: "Assalamualaikum! Allah ka shukr hai, main bekhair hoon, alhamdulillah. Aap kaise hain? Main aap ki kis qism se khidmat aur madad kar sakta hoon?",
    };
    console.log('\nAnswer (no corpus search):', responses[lang] || 'Assalamualaikum! Aap kaise hain?');
    console.log('\n=== SIMPLE TEST COMPLETE ===\n');
  } else {
    console.log('Not detected as greeting - would search corpus');
  }
}

async function testComplex() {
  console.log('\n=== TEST 2: Complex Islamic Question ===');
  console.log('Input: Zakat nisaab kitna hai aur gold par zakat kaise nikala jaye?');
  console.log('');

  const isGreeting = isSimpleGreeting('Zakat nisaab kitna hai aur gold par zakat kaise nikala jaye?');
  console.log('Is simple greeting:', isGreeting);

  if (!isGreeting) {
    const embedding = await getEmbedding('Zakat nisaab kitna hai aur gold par zakat kaise nikala jaye?');
    console.log('Embedding dims:', embedding?.length);

    const corpusPath = 'database/parts/embeddings_300dims_part_2.jsonl';
    const content = fs.readFileSync(corpusPath, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());

    const results = [];
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        const emb = obj.embedding;
        if (!emb || !Array.isArray(emb)) continue;
        const score = cosineSimilarity(embedding, emb);
        results.push({ source: obj.source, topic: obj.topic, text: obj.text.substring(0,150), score });
      } catch(e) {}
    }
    results.sort((a,b) => b.score - a.score);
    console.log('Corpus search done. Top 3 results:');
    results.slice(0,3).forEach((r,i) => console.log((i+1) + '. Score: ' + r.score.toFixed(4) + ' | ' + r.source + ' | ' + r.text));

    const context = results.slice(0,3).map(r => 'Source ' + r.source + ': ' + r.text).join('\n---');
    const answer = await chat(SCHOLAR_CHARACTER + '\n\nContext:\n' + context, 'Zakat nisaab kitna hai aur gold par zakat kaise nikala jaye?');
    console.log('\nAnswer:', answer.substring(0, 800));
  }
  console.log('\n=== COMPLEX TEST COMPLETE ===');
}

async function main() {
  await testSimple();
  await testComplex();
}
main().catch(e => console.error('Error:', e.message));
