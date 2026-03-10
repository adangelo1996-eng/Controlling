# Controlling BI Platform

Piattaforma cloud-based multi-tenant per il controlling finanziario: ingestione dati da fonti eterogenee, ETL potenziato da AI (OpenAI + Claude) per pulizia/trasformazione in linguaggio naturale, e dashboard BI procedurale che si adatta ai dati.

## Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Framer Motion
- **Backend**: Next.js API Routes, Supabase (PostgreSQL + Storage + Auth)
- **AI**: OpenAI GPT-4o-mini / Anthropic Claude (switchabile per org)

## Setup

### 1. Clona e installa

```bash
git clone <repo>
cd Controlling
npm install
```

### 2. Supabase

1. Crea un progetto su [supabase.com](https://supabase.com)
2. Copia URL e anon key dalla dashboard
3. Esegui le migration in `supabase/migrations/001_initial_schema.sql` dalla SQL Editor di Supabase

### 3. Variabili d'ambiente

Copia `.env.example` in `.env.local`:

```bash
cp .env.example .env.local
```

Compila:

- `NEXT_PUBLIC_SUPABASE_URL` - URL del progetto Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Chiave anonima
- `OPENAI_API_KEY` oppure `ANTHROPIC_API_KEY` - Per l'ETL AI
- `AI_PROVIDER` - `openai` o `anthropic` (opzionale, default: openai se presente)

### 4. Avvio

```bash
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000). Registrati e inizia a caricare dati.

## Flusso

1. **Carica dati** - Upload Excel, CSV o PDF. I dati vengono salvati nel layer raw immutabile.
2. **ETL AI** - Trasformazioni in linguaggio naturale (rinomina, filtra, normalizza). Output in derived dataset.
3. **Analisi** - Dashboard procedurale generata automaticamente dai derived dataset.

## Deploy su Vercel

1. Collega il repo GitHub a Vercel
2. Aggiungi le variabili d'ambiente nel progetto Vercel
3. Deploy automatico su ogni push

## Privacy e sicurezza

- I dati non vengono mai usati per addestrare i modelli AI (OpenAI: data retention off; Anthropic: default no training)
- I dati originali restano integri nel layer raw; le trasformazioni creano una copia derivata
- Supabase offre encryption at rest e in transit
