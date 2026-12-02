
<div align="center">

# ☪️ DEEN.AI

### Islamic Knowledge. Powered by Intelligence.

**An AI-powered Islamic Knowledge Retrieval System**

[![Platform](https://img.shields.io/badge/Platform-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)](#)
[![Framework](https://img.shields.io/badge/React_Native-Expo-4630EB?style=for-the-badge&logo=expo)](#)
[![AI](https://img.shields.io/badge/AI-NVIDIA_NIM-76B900?style=for-the-badge&logo=nvidia)](#)
[![Architecture](https://img.shields.io/badge/Architecture-RAG-D5B66B?style=for-the-badge)](#)

<br/>

**A specialized Islamic RAG chatbot designed to retrieve, understand and present Islamic knowledge through intelligent semantic search and AI-powered answer generation.**

<br/>

[Overview](#-overview) •
[Architecture](#-rag-architecture) •
[Database](#-knowledge-database) •
[Pipeline](#-rag-pipeline) •
[Languages](#-language-support) •
[Installation](#-installation)

<br/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:07130F,50:12613F,100:D5B66B&height=140&section=header&text=DEEN.AI&fontSize=42&fontColor=FFFFFF&animation=fadeIn&fontAlignY=45" width="100%"/>

</div>

---

## ✨ Overview

**Deen.ai** is an Islamic AI chatbot application built using Retrieval-Augmented Generation (RAG).

The system combines a structured Islamic knowledge corpus, vector embeddings, semantic similarity search and NVIDIA NIM-powered language models to generate context-aware Islamic answers.

### 🎯 Core Objectives

- Retrieve relevant Islamic knowledge from a dedicated corpus.
- Support multilingual Islamic questions.
- Generate contextual answers using retrieved information.
- Provide references from indexed Islamic sources.
- Deliver an accessible Android experience.

---

## 📊 Project Statistics

<div align="center">

| Metric | Details |
|:---|---:|
| Total Database Size | ~1.9 GB |
| Embedded Vectors | 213,868 |
| Embedding Dimensions | 300 |
| Retrieval TOP_K | 50 |
| Main Pipeline | 1,461 Lines |
| Supported Languages | 6 |
| AI Provider | NVIDIA NIM |
| Platform | Android |

</div>

---

## 🧠 RAG Architecture

The Deen.ai pipeline follows a multi-stage retrieval and generation workflow.

```mermaid
flowchart TD
    A["User Question"] --> B["Language Detection"]
    B --> C["Query Translation"]
    C --> D["Embedding Generation"]
    D --> E["Vector Similarity Search"]
    E --> F["Top 50 Relevant Chunks"]
    F --> G["Source Context Assembly"]
    G --> H["NVIDIA NIM Chat API"]
    H --> I["Islamic Answer Generation"]
    I --> J["Markdown Formatting"]
    J --> K["Final Response"]

    style A fill:#12613F,color:#fff
    style E fill:#12613F,color:#fff
    style H fill:#12613F,color:#fff
    style K fill:#D5B66B,color:#111
```

### ⚙️ Pipeline Components

| Component | Function |
|:---|:---|
| Language Detection | Identifies the user's language |
| Translation | Converts supported queries to Urdu when required |
| Embedding Generation | Generates 300-dimensional query vectors |
| Vector Search | Performs cosine similarity search |
| Retrieval | Selects the top 50 relevant chunks |
| Answer Generation | Uses NVIDIA NIM Chat API |
| Markdown Formatting | Structures the final response |

---

## 📚 Knowledge Database

Deen.ai uses a dedicated Islamic knowledge corpus containing source text and corresponding vector embeddings.

### Database Structure

| File | Size | Description |
|:---|---:|:---|
| `embeddings_300dims.jsonl` | ~920 MB | Main vector embeddings |
| `full_corpus.jsonl` | ~195 MB | Full text corpus |
| `embeddings_300dims_part_*.jsonl` | ~1 GB | Split embedding files |

### 📖 Indexed Knowledge Sources

- **Bahar-e-Shariat**
- **Fatawa-e-Razvia**
- **Quran-e-Kareem**
- **Hadith**

### Embedding Schema

Each embedding record contains:

```json
{
  "chunk_id": "example_chunk_id",
  "source": "Bahar-e-Shariat",
  "doc_id": "example_document",
  "text": "Islamic knowledge text...",
  "embedding": [0.123, 0.456, 0.789],
  "topic": "Namaz"
}
```

*Illustrative schema only; actual record values depend on the database.*

### Corpus Metadata

The full corpus includes:

- `chunk_id`
- `source`
- `doc_id`
- `text`
- `topic`
- `surah_id`
- `ayat_number`

---

## 🌍 Language Support

Deen.ai supports multilingual query processing and automatic language detection.

<div align="center">

| Language | Script | Direction |
|:---|:---:|:---:|
| Roman Urdu | Roman | LTR |
| Urdu | اردو | RTL |
| English | English | LTR |
| Gujarati | ગુજરાતી | LTR |
| Hindi | हिन्दी | LTR |
| Mixed | Multiple | Automatic |

</div>

---

## 🏗️ Project Structure

```text
deen-ai-complete-project/
│
├── README.md
│
├── database/
│   ├── embeddings_300dims.jsonl
│   ├── full_corpus.jsonl
│   │
│   └── parts/
│       └── embeddings_300dims_part_*.jsonl
│
├── pipeline/
│   └── rag_full_pipeline.js
│
├── architecture/
│   ├── character.txt
│   ├── answer.txt
│   ├── RAG_DIAGNOSIS_REPORT.txt
│   ├── RAG_PIPELINE_COMPLETE_CODE.txt
│   └── RAG_PIPELINE_COMPLETE_GUIDE.txt
│
└── docs/
    └── BUILD_GUIDE.md
```

### 📂 Important Files

| File | Purpose |
|:---|:---|
| `rag_full_pipeline.js` | Main RAG pipeline |
| `character.txt` | Islamic scholar behavior instructions |
| `answer.txt` | Pipeline test documentation |
| `RAG_DIAGNOSIS_REPORT.txt` | RAG diagnosis |
| `RAG_PIPELINE_COMPLETE_CODE.txt` | Pipeline code documentation |
| `RAG_PIPELINE_COMPLETE_GUIDE.txt` | Complete pipeline guide |
| `BUILD_GUIDE.md` | Android build instructions |

---

## 🔄 RAG Pipeline Details

### 1. Query Processing

- Receives the user's Islamic question.
- Detects the input language.
- Translates the query to Urdu when required.

### 2. Embedding Generation

- Uses NVIDIA NIM API.
- Generates 300-dimensional embeddings.
- Prepares the query for vector retrieval.

### 3. Semantic Retrieval

- Uses cosine similarity.
- Searches the local embedding database.
- Retrieves up to 50 relevant chunks.

### 4. Answer Generation

- Loads scholar instructions from `character.txt`.
- Passes retrieved knowledge to the NVIDIA NIM Chat API.
- Generates a context-aware answer.
- Formats the response using Markdown.

### 5. Caching

- Stores generated answers for reuse.
- Supports access to previously cached answers offline.

---

## 🛠️ Technology Stack

| Technology | Usage |
|:---|:---|
| React Native | Android application |
| Expo | Mobile development framework |
| JavaScript | Application and pipeline logic |
| Node.js | RAG pipeline execution |
| NVIDIA NIM | Embedding and chat APIs |
| JSONL | Corpus and embedding storage |
| Cosine Similarity | Vector retrieval |
| Markdown | Answer formatting |

---

## 🚀 Installation

### Requirements

- Node.js
- NVIDIA API Key
- Android development environment
- Internet connection
- Project database files

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd deen-ai-complete-project
```

### 2. Configure NVIDIA API Key

```bash
export NVIDIA_API_KEY=nvapi-your-key
```

### 3. Run the RAG Pipeline

```bash
node pipeline/rag_full_pipeline.js
```

### 4. Prepare Android Build

```bash
npm install

npx expo prebuild --platform android

cd android

./gradlew assembleDebug
```

### 5. Locate APK

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

For complete build instructions, see:

`docs/BUILD_GUIDE.md`

---

## 🌐 Online & Offline Capabilities

| Feature | Online | Offline |
|:---|:---:|:---:|
| Query Translation | ✅ | ❌ |
| Embedding Generation | ✅ | ❌ |
| Live AI Generation | ✅ | ❌ |
| Cached Answers | ✅ | ✅ |
| Conversation History | ✅ | ✅ |
| Downloaded Corpus Metadata | ✅ | ✅ |
| Initial Database Download | ✅ | ❌ |

**Note:** Offline functionality is limited to previously cached answers, locally available metadata and stored conversation history. Live AI answer generation requires internet connectivity.

---

## 🔐 Configuration

The RAG pipeline requires an NVIDIA API key.

Set the environment variable:

```bash
NVIDIA_API_KEY=nvapi-your-key
```

**Security recommendations:**

- Never commit API keys to GitHub.
- Use environment variables for sensitive credentials.
- Add `.env` files to `.gitignore`.
- Never publish private credentials in source code.

---

## 📖 Documentation

Explore the project documentation:

| Document | Description |
|:---|:---|
| `character.txt` | Scholar behavior configuration |
| `RAG_DIAGNOSIS_REPORT.txt` | Pipeline diagnosis |
| `RAG_PIPELINE_COMPLETE_GUIDE.txt` | Complete architecture guide |
| `RAG_PIPELINE_COMPLETE_CODE.txt` | Pipeline code documentation |
| `BUILD_GUIDE.md` | Android APK build guide |

---

## ⚠️ Important Disclaimer

Deen.ai is an AI-assisted Islamic knowledge retrieval and response system.

- AI-generated answers may contain inaccuracies.
- Retrieved passages must be checked against their original sources.
- References and authenticity gradings require verification.
- Complex personal religious matters should be referred to qualified scholars and Muftis.
- AI-generated responses should not independently be treated as binding Fatwas.

**Authenticity and scholarly verification must always take priority over AI-generated confidence.**

---

## 🗺️ Project Roadmap

- [x] Islamic knowledge corpus integration
- [x] 300-dimensional embedding database
- [x] Multilingual query detection
- [x] Semantic vector retrieval
- [x] NVIDIA NIM integration
- [x] Markdown answer formatting
- [x] Answer caching
- [x] Android project architecture
- [ ] Advanced source verification
- [ ] Improved Arabic and Urdu typography
- [ ] Expanded offline capabilities
- [ ] More comprehensive Islamic source coverage

---

<div align="center">

## ☪️ DEEN.AI

**Making Islamic Knowledge Accessible Through Technology.**

*Built with the intention of serving Islamic knowledge.*

<br/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:D5B66B,50:12613F,100:07130F&height=110&section=footer" width="100%"/>

</div>
