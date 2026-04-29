<div align="center">

# 🤖 Axiom

### AI-Powered Chatbot — Built with the MERN Stack

[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![License](https://img.shields.io/badge/License-ISC-blue?style=flat-square)](LICENSE)

A full-stack conversational AI assistant that combines **Google Dialogflow ES** intent recognition with **Groq's Llama 3** large language models — delivering fast, context-aware responses with a polished, production-grade UI.

[Features](#-features) · [Tech Stack](#-tech-stack) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [API Reference](#-api-reference) · [Project Structure](#-project-structure)

</div>

---

## ✨ Features

### 🧠 Hybrid AI Engine
- **Dialogflow ES** handles high-confidence FAQ intents with precision
- **Groq Llama 3.3 70B** takes over for anything below the 0.75 confidence threshold — no dead ends, no fallback walls
- Seamless handoff between the two: users never notice the switch

### ⚡ Real-Time Streaming
- Bot responses stream token-by-token via **Server-Sent Events (SSE)**
- Typing indicator while waiting, live text rendering as it arrives
- **Stop generation** button — abort mid-stream at any point
- Zero polling, zero WebSocket overhead

### 🖼️ Vision & Image Analysis
- Upload any image directly in the chat
- Powered by **Groq Llama 3.2 Vision (11B)** for accurate scene understanding
- Attach a custom prompt alongside the image for targeted analysis

### 💬 Intelligent Autocomplete
- Debounced (420ms) sentence completion while you type
- Powered by **Llama 3.1 8B Instant** for sub-100ms completions
- Accept with `Tab`, ignore by continuing to type — zero friction

### 📎 Smart Follow-Up Chips
- After every bot response, three contextual follow-up questions surface automatically
- Click to send instantly — keeps conversations flowing
- Generated non-blocking (never delays the main response)

### 🕓 Persistent Chat History
- Every conversation is saved to MongoDB with full message fidelity
- Browse all past conversations on the **History page** with expandable previews
- Conversations are **auto-titled** using AI after the first exchange
- Active conversation is highlighted with a live badge

### 🔐 Auth System
- JWT-based authentication with 7-day expiry
- Passwords hashed with **bcryptjs** (cost factor 10)
- Per-user isolated conversation sessions with unique Dialogflow session IDs
- Axios interceptor auto-redirects to login on token expiry

### 🎨 Polished UI/UX
- **Dark / Light theme** with instant toggle, persisted to localStorage
- Fully **responsive** — mobile gets a full-screen bottom-sheet panel, desktop gets a floating widget
- Markdown rendering for bot replies: tables, lists, bold, blockquotes
- **Syntax-highlighted code blocks** (Prism) with language label and one-click copy
- Message reactions (👍 / 👎) on hover for feedback collection
- Smooth animations on every panel, bubble, and transition

### 🔒 Production-Ready Security
- `helmet` sets all recommended HTTP security headers
- Rate limiting: **20 req/15min** on auth, **60 req/min** on chat
- CORS locked to localhost (dev) + `FRONTEND_URL` env var (prod)
- 10KB JSON body limit; 10MB file upload cap via multer
- Third-party API status codes are never leaked through the error handler

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 8, React Router v7, Tailwind CSS v4 |
| **UI / DX** | Sonner toasts, react-markdown, react-syntax-highlighter, DM Sans + DM Mono fonts |
| **Backend** | Node.js, Express 5 |
| **Database** | MongoDB Atlas via Mongoose 9 |
| **Auth** | JWT (jsonwebtoken), bcryptjs |
| **AI — Chat** | Groq API · `llama-3.3-70b-versatile` |
| **AI — Fast** | Groq API · `llama-3.1-8b-instant` (autocomplete, titles, suggestions) |
| **AI — Vision** | Groq API · `llama-3.2-11b-vision-preview` |
| **Intent NLU** | Google Dialogflow ES |
| **Streaming** | Server-Sent Events (SSE) |
| **Security** | helmet, express-rate-limit, CORS |
| **File Uploads** | multer (memory storage) |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      React Frontend                      │
│   ChatWidget  ·  History  ·  Auth  ·  ThemeContext      │
└────────────────────────┬────────────────────────────────┘
                         │  REST + SSE (JWT Bearer)
┌────────────────────────▼────────────────────────────────┐
│                    Express Backend                       │
│                                                         │
│   /auth  ──────────────────────────── authController    │
│   /chat/stream  ──── Dialogflow ─┐                      │
│                                  ├── confidence ≥ 0.75  │
│                                  │   → Dialogflow reply │
│                                  └── confidence < 0.75  │
│                                      → Groq Llama 3     │
│   /chat/vision  ──────────────── Groq Vision            │
│   /chat/complete  ────────────── Groq 8B Instant        │
└──────────────────────────┬──────────────────────────────┘
                           │
              ┌────────────┴────────────┐
              │                         │
      ┌───────▼───────┐       ┌─────────▼──────┐
      │  MongoDB Atlas │       │   Groq Cloud   │
      │  Users·Messages│       │  Dialogflow ES │
      └───────────────┘       └────────────────┘
```

**Message flow:**
1. User sends a message → backend authenticates via JWT
2. Dialogflow ES detects intent and returns confidence score
3. If confidence ≥ 0.75 → use Dialogflow's fulfillment text
4. If confidence < 0.75 or fallback intent → stream Groq Llama 3 response via SSE
5. After the response, Groq 8B generates 3 follow-up suggestions (non-blocking)
6. On the first exchange, Groq 8B auto-generates a conversation title
7. Everything persisted to MongoDB with the user's conversation ID

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- [Groq API key](https://console.groq.com)
- Google Cloud project with Dialogflow ES enabled

### 1. Clone the repo

```bash
git clone https://github.com/your-username/axiom.git
cd axiom
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `.env`:

```env
PORT=5000
GROQ_API_KEY=gsk_...
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/axiom
JWT_SECRET=your_64_char_random_hex
GOOGLE_APPLICATION_CREDENTIALS=./config/dialogflow-credentials.json
DIALOGFLOW_PROJECT_ID=your-project-id
FRONTEND_URL=http://localhost:5173
```

Place your Dialogflow service account JSON at `backend/config/dialogflow-credentials.json`.

```bash
npm run dev       # development with nodemon
npm start         # production
```

### 3. Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

```bash
npm run dev       # development (http://localhost:5173)
npm run build     # production build → dist/
```

---

## 📡 API Reference

All chat routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/register` | Create account |
| `POST` | `/api/v1/auth/login` | Sign in, receive JWT |
| `POST` | `/api/v1/auth/logout` | Sign out |
| `POST` | `/api/v1/chat/stream` | Send message, stream SSE response |
| `POST` | `/api/v1/chat/new` | Start a fresh conversation |
| `POST` | `/api/v1/chat/complete` | Autocomplete partial message |
| `POST` | `/api/v1/chat/vision` | Upload image for analysis |
| `POST` | `/api/v1/chat/feedback` | Submit 👍/👎 reaction |
| `GET`  | `/api/v1/chat/history` | Fetch messages for a conversation |
| `GET`  | `/api/v1/chat/conversations` | List all past conversations |
| `GET`  | `/health` | Health check |

### SSE Event Stream (`POST /chat/stream`)

```
event: chunk
data: {"chunk": "Hello"}

event: chunk
data: {"chunk": ", how can"}

event: done
data: {"messageId": "...", "suggestions": [...], "usedGroq": true}

event: error
data: {"message": "Something went wrong"}
```

---

## 📁 Project Structure

```
axiom/
├── backend/
│   ├── config/
│   │   └── db.js                    # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js       # Register / login / logout
│   │   ├── chat.controller.js       # Message, stream, history, conversations
│   │   ├── autocomplete.controller.js
│   │   ├── feedback.controller.js
│   │   └── vision.controller.js     # Image analysis
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT verification
│   │   └── errorHandler.js         # Centralised error handler
│   ├── models/
│   │   ├── User.js
│   │   └── Message.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── chat.routes.js
│   ├── services/
│   │   ├── groq.service.js          # Groq LLM (chat + stream + titles + suggestions)
│   │   ├── autocomplete.service.js  # Groq 8B for inline completion
│   │   └── dialogflow.service.js    # Dialogflow ES intent detection
│   ├── .env.example
│   └── index.js                     # Express app entry point
│
└── frontend/
    └── src/
        ├── api/
        │   └── axios.js             # Axios instance + 401 interceptor
        ├── components/
        │   ├── ChatWidget.jsx       # Floating chat panel with SSE streaming
        │   ├── MessageBubble.jsx    # Markdown + syntax highlighting + reactions
        │   ├── Navbar.jsx           # Top bar with theme toggle + user menu
        │   └── TypingIndicator.jsx
        ├── context/
        │   ├── AuthContext.jsx
        │   └── ThemeContext.jsx
        ├── hooks/
        │   └── useIsMobile.js       # Responsive breakpoint hook
        └── pages/
            ├── Chat.jsx
            ├── History.jsx
            ├── Login.jsx
            └── Register.jsx
```

---

## 🔑 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default: 5000) |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret for signing JWTs (min 32 chars) |
| `GROQ_API_KEY` | Yes | API key from console.groq.com |
| `DIALOGFLOW_PROJECT_ID` | Yes | GCP project ID |
| `GOOGLE_APPLICATION_CREDENTIALS` | Yes | Path to service account JSON |
| `FRONTEND_URL` | Yes (prod) | Allowed CORS origin in production |

---

## 🚢 Deployment

### Backend → Render / Railway / Fly.io
1. Set all environment variables in the platform dashboard
2. Upload `dialogflow-credentials.json` as a secret file or encode as base64 env var
3. Start command: `npm start`
4. Health check: `GET /health`

### Frontend → Vercel / Netlify
1. Set `VITE_API_URL=https://your-backend.onrender.com/api/v1`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set `FRONTEND_URL` on the backend to match your Vercel domain

---

<div align="center">

Built with ❤️ using the MERN stack · Powered by Groq + Dialogflow

</div>
