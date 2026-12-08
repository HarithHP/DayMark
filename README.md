# DayMark — Localhost Encrypted Daily Book & Vault

**DayMark** is a localhost-first, zero-knowledge encrypted **Daily Book, Project Tracker, Password & File Vault, and Smart Reminder** application. It pairs a tactile open-book **React + TypeScript** frontend (`client/`) with a **Node.js + Express + TypeScript** local companion server (`server/`).

---

## Tech Stack

### Workspace & Tooling
- **npm Workspaces** (`client`, `server`) managed from the root `package.json`
- **Concurrently** (`concurrently`) to run the Vite dev server and companion API server together
- **TypeScript 5.7** across both client and server

### Frontend (`client/`)
- **React 19** (`react`, `react-dom`) with **TypeScript**
- **Vite** (`vite`, `@vitejs/plugin-react`) for fast HMR and production bundling, configured to proxy `/api` requests to `http://127.0.0.1:4747`
- **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/vite`) for styling and light/dark themes
- **Zustand v5** (`zustand`) for application state management (`client/src/store/useDayMarkStore.ts`)
- **Framer Motion** (`framer-motion`) for page transitions and UI animations
- **Lucide React** (`lucide-react`) for iconography

### Backend (`server/`)
- **Node.js** + **Express 4** (`express`, `cors`) bound strictly to `127.0.0.1:4747`
- **Node `node:crypto`** for zero-knowledge encryption:
  - **AES-256-GCM** authenticated encryption for `.enc` collections and `vault_blobs/*.bin`
  - **PBKDF2-HMAC-SHA512** (600,000 iterations) for in-memory Master Encryption Key (MEK) derivation
- **Multer** (`multer`) for handling file uploads into the encrypted vault
- **UUID** (`uuid`) for entity and session identifiers
- **tsx** (`tsx`) for TypeScript execution in development (`tsx watch`) and unit testing (`tsx --test`)

---

## Key Features

- **Zero-Knowledge Local Storage (`server/src/crypto/`):**
  - Every `.enc` JSON collection and uploaded vault file (`vault_blobs/*.bin`) is encrypted with **AES-256-GCM** using a random 256-bit Data Encryption Key (DEK).
  - Your Master Encryption Key (MEK) is derived in memory via **PBKDF2-HMAC-SHA512 (600,000 iterations)** and never written to disk.
  - Dual key wrapping in `meta.json`: your password wraps the DEK for daily unlock, and a one-time **Recovery Key** (`DM-XXXX-...`) wraps a second copy for zero-knowledge password resets.
- **Portable "New Laptop Ready" Folder:**
  - On first launch, choose any local or external folder as your DayMark database directory (configuration stored in `~/.daymark/config.json` or `DAYMARK_CONFIG_DIR`).
  - All encrypted collections, `.backups/`, and `vault_blobs/` live inside that single folder.
  - Atomic writes (`atomicStore.ts`) prevent file corruption.
- **Tactile Futuristic Book UI:**
  - Central book spine dividing the **Left Page** (Monthly Calendar with activity indicators, stats, active reminders) from the **Right Page** (Daily Diary, Projects, Encrypted Vault, Reminders, Profile).
  - **Light** and **Dark** themes.
  - Global Command Palette (`Ctrl + K`) to jump to dates, search diary notes, or copy vault credentials.
- **Smart Security:**
  - Configurable inactivity auto-lock (`useAutoLock.ts`) that clears the active session and DEK from server RAM.
  - Clipboard auto-clear (`useClipboardClear.ts`) after copying secrets from the Vault.

---

## Project Structure

```text
DayMarkRepo/
├── client/                  # React + Vite + Tailwind v4 frontend
│   ├── public/              # Static SVG logos
│   ├── src/
│   │   ├── components/      # Book layout, calendar, shared UI primitives
│   │   ├── features/        # Auth, diary, projects, vault, reminders, setup, profile
│   │   ├── hooks/           # useAutoLock, useClipboardClear, useReminders
│   │   ├── services/        # API client (api.ts)
│   │   ├── store/           # Zustand store (useDayMarkStore.ts)
│   │   └── types/           # Shared frontend TypeScript types
│   └── vite.config.ts       # Vite config & /api proxy to :4747
├── server/                  # Node.js + Express local companion server
│   ├── src/
│   │   ├── config/          # App & database directory config (appConfig.ts)
│   │   ├── crypto/          # AES-256-GCM & PBKDF2 engine (engine.ts)
│   │   ├── routes/          # setup, auth, collections, vault, profile
│   │   ├── session/         # In-memory session & DEK manager
│   │   ├── storage/         # Atomic encrypted file store (atomicStore.ts)
│   │   └── index.ts         # Express app & localhost server entrypoint
│   └── tests/               # Crypto & storage unit tests
├── package.json             # Root npm workspace scripts
└── .gitignore
```

---

## Getting Started

### Prerequisites
- **Node.js** v20+ and **npm** v10+

### Installation & Development

```bash
# 1. Install dependencies for root, server, and client
npm install

# 2. Run both the companion server (127.0.0.1:4747) and Vite client (localhost:5173)
npm run dev
```

Open **http://localhost:5173** in your browser.

### Production Build & Tests

```bash
# Run server crypto & atomic storage unit tests
npm test

# Build both server and client
npm run build
```
