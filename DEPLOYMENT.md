# AgentWorks AI Deployment Guide

## Architecture

- Next.js App Router with streaming route handlers.
- OpenRouter via AI SDK v6 for multi-model chat.
- PostgreSQL and Prisma ORM for users, conversations, messages, agents, documents, embeddings, usage logs, subscriptions, and audit logs.
- Supabase Storage adapter for knowledge assets.
- Stripe webhook endpoint for subscriptions.
- Resend adapter for email notifications.
- React Query, Server Actions, and optimistic client state for responsive workflows.

## Required Environment

Copy `.env.example` to `.env.local` locally and configure the same variables in Vercel or your container runtime.

```bash
cp .env.example .env.local
```

Required for core chat:

- `DATABASE_URL`
- `OPENROUTER_API_KEY`

Required for optional integrations:

- Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_KNOWLEDGE_BUCKET`
- Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- Email: `RESEND_API_KEY`, `EMAIL_FROM`

## Database

```bash
npm run prisma:generate
npm run db:migrate
```

For development migrations:

```bash
npm run db:dev
```

## Local Development

```bash
npm install
npm run prisma:generate
npm run dev
```

Open `http://localhost:3000`.

## Docker

```bash
docker build -t agentworks-ai .
docker run --env-file .env.local -p 3000:3000 agentworks-ai
```

Run migrations before starting the production container, or as a separate release step:

```bash
npm run db:migrate
```

## Vercel

1. Create a Vercel project from this repository.
2. Add all environment variables from `.env.example`.
3. Provision a PostgreSQL database and set `DATABASE_URL`.
4. Run `npm run db:migrate` from CI or locally against the production database.
5. Deploy.

## Security Checklist

- Replace `lib/auth.ts` with your production authentication adapter if you already have one.
- Keep `OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, and webhook secrets server-side only.
- Configure Stripe webhook signing and verify events at `/api/stripe/webhook`.
- Review rate limits in `lib/rate-limit.ts` and move to Redis or Upstash for multi-instance deployments.
- Use admin roles for `/api/admin/stats` and audit sensitive mutations.

## Subscription Plans

- Free: 20 messages per day.
- Pro: unlimited messages and premium models.
- Business: team workspace, shared agents, and analytics.

The plan rules are centralized in `lib/subscriptions.ts`.
