<<<<<<< HEAD
================================================================================
                    DEEN.AI — COMPLETE PROJECT ARCHIVE
================================================================================

Project: Islamic RAG Chatbot App (deen.ai)
Platform: Android (React Native + Expo + JavaScript)
Date: 29 Nov 2026
Author: OpenCode Assistant + User

================================================================================
1. FOLDER STRUCTURE
================================================================================

deen-ai-complete-project/
├── README.md                          (This file - complete project overview)
├── database/                          (Islamic corpus - ~1.9 GB)
│   ├── embeddings_300dims.jsonl       (~920 MB - main embeddings, 300 dims)
│   ├── full_corpus.jsonl              (~195 MB - corpus text with chunks)
│   └── parts/                         (~1 GB - 20 embedding part files)
│       └── embeddings_300dims_part_*.jsonl (parts 2-21)
├── pipeline/                          (RAG pipeline code)
│   └── rag_full_pipeline.js           (MAIN PIPELINE - 62 KB, 1461 lines)
├── architecture/                      (Design & documentation)
│   ├── character.txt                  (Scholar behavior guidelines - 32 KB, 33 points)
│   ├── answer.txt                     (Pipeline test results & documentation - 5 KB)
│   ├── RAG_DIAGNOSIS_REPORT.txt       (Diagnosis report - 14 KB)
│   ├── RAG_PIPELINE_COMPLETE_CODE.txt (Complete code documentation - 8 KB)
│   └── RAG_PIPELINE_COMPLETE_GUIDE.txt (Complete guide - 17 KB)
└── docs/                              (Build documentation)
    └── BUILD_GUIDE.md                 (Step-by-step APK build instructions)

================================================================================
2. MAIN RAG PIPELINE FILE
================================================================================

📄 pipeline/rag_full_pipeline.js  (62 KB / 1461 lines)

This is the COMPLETE RAG pipeline code I used last time. It includes:

- Language detection (Roman Urdu, Urdu script, English, Gujarati, Hindi, Mixed)
- Translation to Urdu via NVIDIA NIM API
- Embedding generation via NVIDIA NIM API (300 dims)
- Cosine similarity vector search on local JSONL
- TOP_K=50 retrieval
- Answer generation via NVIDIA NIM Chat API
- Scholar prompt loaded from character.txt at runtime
- Dynamic token allocation
- Answer caching
- Source credibility scoring
- Markdown answer formatting

Other pipeline files have been removed. Only rag_full_pipeline.js remains.

================================================================================
3. DATABASE FILES
================================================================================

3.1 embeddings_300dims.jsonl (~920 MB)
   - Main embeddings file with 300-dimensional vectors
   - JSONL format: each line has chunk_id, source, doc_id, text, embedding, topic
   - 213,868 vectors embedded

3.2 full_corpus.jsonl (~195 MB)
   - Full corpus text with chunk metadata
   - Source: Bahar-e-Shariat, Fatawa-e-Razvia, Quran, Hadith
   - Fields: chunk_id, source, doc_id, text, topic, surah_id, ayat_number

3.3 embeddings_300dims_part_*.jsonl (~1 GB total, 20 parts)
   - Split embedding files for easier download management
   - Same schema as main embeddings file

================================================================================
4. HOW TO USE
================================================================================

4.1 Run the Pipeline (Node.js)
   node pipeline/rag_full_pipeline.js

   # Requires NVIDIA_API_KEY environment variable
   export NVIDIA_API_KEY=nvapi-...

4.2 Build the Android App
   See docs/BUILD_GUIDE.md for step-by-step instructions.
   Quick summary:
   - Copy app code to PC (need to recreate from source)
   - npm install
   - npx expo prebuild --platform android
   - cd android && ./gradlew assembleDebug
   - APK: android/app/build/outputs/apk/debug/app-debug.apk

4.3 First Launch
   - Database (~1.9 GB) downloads once on first launch
   - User enters NVIDIA API key
   - Internet required for answers (embedding + chat APIs)
   - Offline: cached answers only

================================================================================
5. SUPPORTED LANGUAGES
================================================================================
- Roman Urdu (LTR)
- Urdu Script (اردو) (RTL)
- English (LTR)
- Gujarati (ગુજરાતી) (LTR)
- Hindi (हिन्दी) (LTR)
- Mixed (Auto-detect)

================================================================================
6. KEY FILES
================================================================================

🧠 MAIN RAG PIPELINE CODE:
   pipeline/rag_full_pipeline.js  ← THIS IS THE MAIN ONE

🗄️ DATABASE:
   database/embeddings_300dims.jsonl   (920 MB vectors)
   database/full_corpus.jsonl          (195 MB text)
   database/parts/                     (20 split part files)

📖 DOCUMENTATION:
   architecture/character.txt          (Scholar behavior - 33 points)
   architecture/RAG_PIPELINE_COMPLETE_GUIDE.txt (Complete guide)
   architecture/RAG_PIPELINE_COMPLETE_CODE.txt (Code docs)

================================================================================
7. OFFLINE / ONLINE BEHAVIOR
================================================================================

✅ OFFLINE:
- Reading cached answers
- Reading previously downloaded corpus metadata
- Conversation history (stored locally)

❌ ONLINE REQUIRED:
- Query translation (if not Urdu script)
- Query embedding generation
- Answer generation (NVIDIA NIM Chat API)
- Database download (first launch only)

================================================================================
END OF README
================================================================================
