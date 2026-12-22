<div align="center">

# steady.

### *La force des petits retours.*

**A calm, minimalist habit tracker built around consistency — not perfection.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=FF7B54)](https://habits-tracker-sable.vercel.app)
[![API](https://img.shields.io/badge/API-Railway-0B0D0E?style=for-the-badge&logo=railway&logoColor=FF7B54)](https://steady-habits-production-e16e8c8a.up.railway.app)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-1A1A1A?style=for-the-badge&logo=typescript&logoColor=FF7B54)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-1A1A1A?style=for-the-badge&logo=react&logoColor=FF7B54)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-1A1A1A?style=for-the-badge&logoColor=FF7B54)](./LICENSE)

> *"Choisis une pratique que tu auras plaisir à retrouver chaque jour."*

</div>

---

## ✦ Overview

**steady.** is a full-stack habit-tracking web application designed with a dark, elegant interface and warm coral accents. Instead of noisy gamification, it focuses on **steady progress**, daily rituals, and mindful consistency.

Built as a **pnpm monorepo**, it separates the frontend, backend API, database layer, and shared generated clients while keeping strict end-to-end type safety.

---

## ✦ Live Application

| Service | URL |
| :--- | :--- |
| **Frontend (Vercel)** | [habits-tracker-sable.vercel.app](https://habits-tracker-sable.vercel.app) |
| **Backend API (Railway)** | [steady-habits-production-e16e8c8a.up.railway.app](https://steady-habits-production-e16e8c8a.up.railway.app) |

---

## ✦ Features

- **Inscrire une habitude** — Create habits with a clear name, personal intention/reminder, cadence (`daily` / `weekly`), notebook tint, symbol/icon, and activation moment (*Aujourd'hui* / *Pour demain*).
- **Dashboard — Reprendre le fil** — A calm overview of daily rituals and progress.
- **Calendar & Logs** — Track completion history day by day.
- **Authentication** — Session-based auth with cookie handling and protected routes.
- **Minimalist Dark UI** — Custom dark palette (`#0D0D0D` / charcoal) with coral orange (`#FF7B54`) accents and editorial serif typography.
- **One Piece inspired icon** — A custom coral Straw Hat / Jolly Roger-inspired emblem matching the app's identity.

---

## ✦ Monorepo Architecture

```text
steady-habits/
├── artifacts/
│   ├── habits-tracker/        # Vite + React frontend (deployed on Vercel)
│   └── api-server/            # Express 5 + TypeScript API (deployed on Railway)
├── lib/
│   ├── db/                    # Drizzle ORM schema & MySQL connection
│   ├── api-spec/              # OpenAPI specification
│   ├── api-zod/               # Shared Zod validation schemas
│   └── api-client-react/      # Generated React Query API client
├── database/
│   └── schema.sql             # MySQL schema reference
├── nixpacks.toml              # Railway build & start config
├── pnpm-workspace.yaml        # Monorepo workspace definition
└── vercel.json                # Frontend deploy & API rewrite config
```

---

## ✦ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), Wouter, TanStack Query v5 |
| **Backend** | Node.js, Express 5, TypeScript, Pino, Cookie Parser, CORS |
| **Database** | MySQL 8, Drizzle ORM, `mysql2` |
| **Validation & API** | Zod, OpenAPI, `@workspace/api-client-react` |
| **Deployment** | Vercel (Frontend + `/api` rewrites), Railway (API + MySQL) |
| **Tooling** | pnpm workspaces, Nixpacks, Git |

---

## ✦ Getting Started (Local)

### Prerequisites

- Node.js 20+
- pnpm 10+ (`npm install -g pnpm` or `corepack enable`)
- MySQL 8+ (or XAMPP / Docker / Railway MySQL)

### 1. Clone & install

```bash
git clone https://github.com/adamchaabate/steady-habits.git
cd steady-habits
pnpm install
```

### 2. Environment variables

Create a `.env` file from `.env.example`:

```env
DATABASE_URL="mysql://user:password@localhost:3306/habits_tracker"
PORT=5000
VITE_PORT=5173
```

### 3. Database setup

```bash
pnpm --filter @workspace/db push
```

Or import `database/schema.sql` into MySQL manually.

### 4. Run in development

```bash
# Backend API
pnpm --filter @workspace/api-server dev

# Frontend (in a second terminal)
pnpm --filter @workspace/habits-tracker dev
```

Frontend runs on `http://localhost:5173` and proxies `/api` to `http://localhost:5000`.

---

## ✦ Deployment

### Frontend — Vercel

- **Root Directory:** `artifacts/habits-tracker`
- **Framework Preset:** Vite
- **Output Directory:** `dist/public`
- **Build Command:** `pnpm --filter @workspace/habits-tracker build`
- **Rewrites:** `/api/*` → Railway API URL

### Backend — Railway

- **Builder:** Nixpacks
- **Build:** `pnpm install --no-frozen-lockfile && pnpm --filter @workspace/api-server build`
- **Start:** `node artifacts/api-server/dist/index.mjs`
- **Variables:** `DATABASE_URL=${{MySQL.MYSQL_URL}}`, `NODE_ENV=production`

---

## ✦ Design Identity

| Token | Value | Usage |
| :--- | :--- | :--- |
| **Background** | `#0D0D0D` / `#141414` | Dark charcoal canvas |
| **Accent** | `#FF7B54` | Coral orange — CTAs, highlights, icon |
| **Typography** | Editorial serif + clean sans | *"La force des petits retours."* |

---

<div align="center">

**steady.** — *small returns, every day.*

Built by [Adam Chaabate](https://github.com/adamchaabate)

</div>
