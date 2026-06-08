# 🔬 Multi-Agent Research Team — LangGraph Stateful Workflow

A multi-agent AI system where a **Researcher** and **Analyst** collaborate through a shared StateGraph to produce comprehensive research reports. Features the **Reflection Pattern** for self-correcting research loops and conversation memory via **MemorySaver**.

## 🏗️ Architecture

```
                    ┌─────────────────────────────────────────────┐
                    │              StateGraph                      │
                    │         (Shared Whiteboard)                  │
                    │                                             │
   User Query ────► │  START ──► Researcher ──► Analyst ──► END   │
                    │                ▲              │              │
                    │                │   Reflection │              │
                    │                └──────────────┘              │
                    │           (Data insufficient?                │
                    │            Go back & search more)            │
                    └─────────────────────────────────────────────┘
                                       │
                              MemorySaver (Checkpointer)
                              Remembers past conversations
```

## 🧠 Key Concepts

### Agents (Nodes)

| Agent | Role | Description |
|-------|------|-------------|
| **Researcher** | 🔍 Information Gatherer | Searches the web using SerpAPI, summarizes findings, decides if web search is needed or can answer from memory |
| **Analyst** | 📊 Quality Evaluator | Evaluates research quality, decides if data is sufficient or needs refinement (Reflection) |

### Patterns Used

| Pattern | Implementation |
|---------|---------------|
| **StateGraph** | Shared state (`Annotation.Root`) acts as a whiteboard between agents |
| **Conditional Edges** | Analyst routes to `END` (sufficient data) or back to `Researcher` (Reflection) |
| **Reflection** | Self-correcting loop — Analyst provides refinement notes for Researcher |
| **MemorySaver** | Checkpointer preserves conversation context across questions (per `thread_id`) |
| **Smart Router** | Researcher decides: search web vs. answer from conversation history |

## 📁 Project Structure

```
multi-agent-research/
├── src/
│   ├── index.ts                 # Express server entry point
│   ├── config.ts                # Configuration (API keys, model, limits)
│   ├── graph/
│   │   ├── state.ts             # Shared State definition (Annotation.Root)
│   │   ├── graph.ts             # StateGraph builder — nodes, edges, conditionals
│   │   └── nodes/
│   │       ├── researcher.ts    # Researcher agent — web search + summarization
│   │       └── analyst.ts       # Analyst agent — evaluation + reflection
│   ├── tools/
│   │   └── web-search.ts        # SerpAPI web search tool
│   └── routes/
│       └── chat.routes.ts       # Chat API endpoints
├── public/
│   ├── index.html               # Web interface with step-by-step visualization
│   └── styles.css               # UI styles
├── package.json
└── tsconfig.json
```

## 🔄 Workflow Flow

```
1. User asks a research question
2. Smart Router: Does this need web search or can we answer from memory?
3. Researcher searches the web (SerpAPI) and summarizes findings
4. Analyst evaluates: Is the research comprehensive enough?
   ├── YES → Generate final report → END
   └── NO  → Write refinement notes → Back to Researcher (Reflection)
5. Researcher searches again with refined focus
6. Loop continues until data is sufficient or max attempts reached
```

## 📋 State (Shared Whiteboard)

```typescript
{
  userQuery: string,          // Original user question
  messages: BaseMessage[],    // Conversation history (memory)
  searchResults: SearchResult[], // Raw web search results
  searchSummary: string,      // Researcher's summary
  analysis: string,           // Analyst's final report
  isDataSufficient: boolean,  // Analyst's quality verdict
  refinementNotes: string,    // Feedback for Researcher (Reflection)
  searchAttempts: number,     // Loop counter (prevents infinite loops)
  steps: StepLog[],           // Activity log for UI visualization
}
```

## ⚡ Tech Stack

- **Framework**: LangGraph.js (StateGraph, Conditional Edges)
- **AI Model**: Google Gemini via LangChain
- **Web Search**: SerpAPI
- **Memory**: MemorySaver Checkpointer
- **Backend**: Node.js + Express + TypeScript

## 🚀 Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/beko2499/multi-agent-research.git
cd multi-agent-research

# 2. Install dependencies
npm install

# 3. Create .env file
echo "GOOGLE_API_KEY=your_gemini_api_key" > .env
echo "SERPAPI_KEY=your_serpapi_key" >> .env
echo "PORT=3002" >> .env

# 4. Run the system
npm run dev
```

Then open **http://localhost:3002** in your browser.

## 📝 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/chat` | Send a research question |
| `GET` | `/api/health` | Health check |

### Example Request

```bash
curl -X POST http://localhost:3002/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What are the latest developments in quantum computing?", "threadId": "session-1"}'
```

## 📄 License

MIT
