// Simple test pipeline
const fs = require("fs");

const API_KEY = process.env.NVIDIA_API_KEY;
if (!API_KEY) { console.error("Need NVIDIA_API_KEY"); process.exit(1); }

const urduPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50\u00AD\uFEFF]/;
const gujaratiPattern = /[\u0A80-\u0AFF]/;
const hindiPattern = /[\u0900-\u097F]/;

const romanUrduWords = ["namaz","wuzu","rozay","zakat","hajj","talaq","qurbani","nikah"];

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

async function translateToUrdu(query) {
  return "تموز کے فرض کیے ہیں؟";
}

async function main() {
  const query = "What are the obligatory acts of prayer?";
  const lang = detectLanguage(query);
  console.log("Detected Language:", lang);
  const urdu = await translateToUrdu(query);
  console.log("Urdu translation:", urdu);
}

main();
