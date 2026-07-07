# Bill & Invoice Tracker

A simple, easy-to-read webapp that finds your bills and invoices — from your
Gmail inbox, from email attachments, or from a photo you take yourself — and
puts them all in one place. It shows you what's due, how much, and when,
and keeps track of recurring subscriptions and their monthly cost.

It was designed to be comfortable for beginners and elderly users:
large text, big buttons, plain language, and adjustable text size / high
contrast mode.

## What it does

- **Connect Gmail** and click "Check email for new bills" — the app searches
  your inbox for anything that looks like a bill, invoice, receipt, or
  subscription notice, reads the email and any attached PDF/image, and pulls
  out who it's from, how much is owed, and when it's due.
- **Add a bill by photo or PDF** — take a photo of a paper bill, or upload a
  PDF, and the app reads it the same way. A single file that lists several
  bills or subscriptions at once (like a subscription summary/statement) gets
  split out into one entry per bill automatically.
- **Add a bill by hand** — or just type the details in yourself: who it's
  from, how much, when it's due, and how often (including yearly/annual
  subscriptions) — no file needed.
- **Dashboard** — see overdue bills, bills due soon, and upcoming bills at a
  glance, sorted so the most urgent thing is always at the top. Mark bills as
  paid with one tap.
- **Subscriptions** — recurring bills (streaming, memberships, insurance,
  etc.) are tracked separately with your total monthly spend.
- **Accessibility** — adjustable text size (Normal / Large / Extra-large) and
  a high-contrast mode, in Settings.

All data is stored locally in a SQLite database file — nothing is sent
anywhere except to Google (to read your Gmail) and OpenRouter (to read the
bill text/image and extract the details).

## Tech stack

- [Next.js](https://nextjs.org/) (App Router, TypeScript) — one app for both
  the UI and the backend API routes.
- [Prisma](https://www.prisma.io/) + SQLite — local database, no separate
  server to run.
- [NextAuth.js](https://next-auth.js.org/) with Google OAuth — sign-in and
  Gmail access.
- [OpenRouter](https://openrouter.ai/) (via the `openai` SDK, pointed at
  OpenRouter's API) — reads email text, PDFs, and photos and extracts
  structured bill details. Defaults to a free vision model; swap in a paid
  model (including Claude) by changing one environment variable.
- [Tailwind CSS](https://tailwindcss.com/) — styling.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create your `.env` file

```bash
cp .env.example .env
```

Then fill in the values described below.

### 3. Generate a NextAuth secret

```bash
openssl rand -base64 32
```

Paste the result into `NEXTAUTH_SECRET` in `.env`.

### 4. Create a Google Cloud OAuth client (for "Connect Gmail")

This lets the app sign you in and read your Gmail inbox on your behalf. You
only need to do this once.

1. Go to the [Google Cloud Console](https://console.cloud.google.com/) and
   create a new project (or pick an existing one).
2. In the left sidebar, go to **APIs & Services → Library**, search for
   **Gmail API**, and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**.
   - Choose **External** (unless you have a Google Workspace org), fill in
     an app name, your email, etc.
   - Under **Scopes**, add `.../auth/gmail.readonly`.
   - Under **Test users** (while the app is in "Testing" mode), add the
     Gmail address(es) you'll actually use with this app.
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth
   client ID**.
   - Application type: **Web application**.
   - Under **Authorized redirect URIs**, add:
     `http://localhost:3000/api/auth/callback/google`
     (and the equivalent `https://your-domain.com/api/auth/callback/google`
     if you deploy it somewhere).
5. Copy the **Client ID** and **Client secret** into `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET` in your `.env` file.

> Note: while your OAuth consent screen is in "Testing" mode, only the test
> users you added can sign in. That's fine for personal/family use — you can
> publish the app later if you want anyone to be able to sign in.

### 5. Get an OpenRouter API key

This is what powers the "reading" of your bills — turning a photo, PDF, or
email into a vendor name, amount, and due date.

1. Go to [openrouter.ai](https://openrouter.ai/) and sign up (free).
2. Go to [openrouter.ai/keys](https://openrouter.ai/keys) and create an API
   key.
3. Paste it into `OPENROUTER_API_KEY` in your `.env` file.

By default (`OPENROUTER_MODEL="openrouter/free"`), the app uses OpenRouter's
free router, which picks a free vision-capable model for you. Free models are
rate-limited (20 requests/minute, 50/day — or 1,000/day once you've bought at
least $10 of OpenRouter credit, even if you never spend it) and are somewhat
less accurate than a paid model, especially on blurry or angled photos of
paper bills.

If you'd like noticeably better accuracy and don't mind a small per-bill
cost, set `OPENROUTER_MODEL="anthropic/claude-sonnet-5"` instead — this is
billed through your OpenRouter credit balance (top up at
[openrouter.ai/credits](https://openrouter.ai/credits)).

> PDFs are parsed by whichever model you choose; if that model can't read
> PDFs natively, OpenRouter automatically OCRs the file for a small fee
> (about $2 per 1,000 pages) rather than failing outright.

### 6. Set up the database

```bash
npx prisma migrate dev
```

This creates a local `dev.db` SQLite file with all the right tables.

### 7. Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in with Google,
and either click "Check email for new bills" or go to "Add a Bill" to upload
a photo/PDF.

## Project structure

```
prisma/schema.prisma       Database schema (User, Account, Session, Bill)
src/app/                   Pages and API routes (Next.js App Router)
src/components/            UI building blocks (bill cards, upload form, etc.)
src/lib/
  auth.ts                  NextAuth configuration (Google OAuth + Gmail scope)
  gmail.ts                 Searches Gmail and fetches message/attachment content
  extraction.ts            Calls OpenRouter to extract structured bill data
  storage.ts                Saves uploaded/attached files to disk
  dates.ts                  Due-date/urgency and money formatting helpers
```

## Notes for going further

- **Deploying**: this app needs a persistent filesystem (for the SQLite file
  and uploaded attachments), so it's best deployed to a regular Node host
  (a VM, Railway, Render, Fly.io, etc.) rather than a serverless platform
  where the filesystem resets between requests. If you want serverless
  hosting, swap `DATABASE_URL` for a hosted Postgres/MySQL database and
  point file storage at an object store (S3, etc.).
- **Multiple family members**: each signed-in Google account gets its own
  private list of bills, so this works fine for a couple of people sharing
  the same computer, each signing in with their own Google account.
