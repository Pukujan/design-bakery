# Environment variables

Monorepo layout:

| Package | Folder | Env file |
|---------|--------|----------|
| **Frontend** | `frontend/` | `frontend/.env` |
| **Backend** | `backend/` | `backend/.env` |

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

- **Frontend** — `VITE_*` only (Firebase web config, feature flags, `VITE_BLOG_API_URL`, optional **`VITE_SUPABASE_URL`** + **`VITE_SUPABASE_ANON_KEY`** for fast public blog reads)
- **Backend** — secrets (`OPENROUTER_API_KEY`, Octo workspace key, optional legacy Supabase Storage)

**Blog images:** Octo file API via `OCTO_WORKSPACE_ID` + `OCTO_API_KEY`. A new upload is published to `https://files.design-bakery.com/<fileId>`. `ASSET_PUBLIC_BASE_URL` is only the legacy `/api/public/assets/:fileId` proxy. `SUPABASE_*` remains only so already-published Supabase object URLs can still be deleted.

**Public blog reads (browser):** `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` in `frontend/.env` / the frontend build env — use the **anon public** key from the dashboard, **not** `SUPABASE_SERVICE_ROLE_KEY`. See [Get the anon key](#get-the-supabase-anon-key) below.

**Legacy:** Firebase Storage still works if `IMAGE_STORAGE=firebase` and Firebase Admin creds are set.

Firebase callable source lives in `backend/services/` (optional deploy; the Express API container on the VPS is the prod path).

## Local dev

```bash
pnpm run dev          # frontend + optional Functions emulator
pnpm run dev:stack    # frontend + Express API (:8787)
pnpm run dev:web      # frontend only
pnpm run dev:api      # backend only
```

## Production

| Host | Root directory | Env |
|------|----------------|-----|
| **Frontend build** | `frontend` | `frontend/.env.example` |
| **API container (VPS)** | `backend` | `backend/.env.example` → `deploy/vps/.env.api` |

See [docs/self-hosting.md](../../docs/self-hosting.md).

### Copilot models

The chat and voice copilot try hosted models in order (`backend/src/copilot/providers.ts`); a model is used only when its key is set in `deploy/vps/.env.api`. `SMART_ANTHROPIC_KEY` (an Anthropic API key) puts Claude Haiku (`claude-haiku-5-5`, change with `SMART_ANTHROPIC_MODEL`) first, in chat and on a call alike (on a call the others behind it are ranked by measured reply time): about 1 s for a short answer, against about 2 to 3.5 s for DeepSeek. It is paid, and `COPILOT_DAILY_TOKENS` caps the day. Then come `SMART_DEEPSEEK_KEY`, `SMART_QWEN_KEY`, `SMART_WORKBUDDY_KEY` and `SMART_OPENROUTER_KEY`, and LFM3 on the Pro (`INFERHUB_API_KEY`) last. Unset the Anthropic key to go back to DeepSeek first. DeepSeek runs on two InferHub seats with one key (`SMART_DEEPSEEK_KEY`): `cb/deepseek-v4.1-flash-sg` (`SMART_DEEPSEEK_MODEL`) and `cbcn/deepseek-v4.1-flash` (`SMART_DEEPSEEK_MODEL_B`). The `ali/` seat is not used: on 2026-11-15 it answered 402 `no_provider_under_bid` (its cheapest seller was above the key's bid) while both `cb` seats answered. `SMART_ANTHROPIC_KEY` may be an Octo vault working key (`octo_tmp_…`), as the others are.

### Copilot voice call

`VOICE_LIVEKIT_KEY` and `VOICE_LIVEKIT_SECRET` in `deploy/vps/.env.api` (the copilot stack's LiveKit keys) make the API mint call tokens itself, for this repo's worker `voice-agent/` (`backend/src/copilot/voiceToken.ts`). Without them the copilot stack's own worker answers. `VOICE_AGENT_NAME` (default `design-bakery-voice`) names the worker the token asks for, `VOICE_LIVEKIT_PUBLIC_URL` (default `wss://copilot.design-bakery.com`) is the address the page dials, and `VOICE_STACK` (default `english-fast`) is the voice stack. The worker's own secrets are in `deploy/vps/.env.voice` (`.env.voice.example`); `docs/self-hosting.md` §5 has the switch-over.

### Copilot bot check (Turnstile)

`TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in `deploy/vps/.env.api` turn on Cloudflare Turnstile for the chat (`backend/src/copilot/guard.ts`): every chat call needs a signed pass, given only after the check. Addresses in `COPILOT_RATE_EXEMPT_IPS` (the owner's) skip it. The widget runs in interaction-only mode, so most visitors never see it. When it does ask, it appears in the chat itself, just above the box the visitor typed in, with a line saying why (`frontend/src/app/modules/copilot/TurnstileSlot.tsx`). It falls back to the page corner only when no chat is on screen.

To see it locally, run the API with Cloudflare's public test keys, `TURNSTILE_SITE_KEY=3x00000000000000000000FF` (always asks for a click) and `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA` (always passes), and with `COPILOT_RATE_EXEMPT_IPS` unset.

### Command center project posts

The homepage's Latest strip and `/journal` show the owner's project posts (Design Bakery's own command-center posts, Octo, NYC Map Agent, Owlswift) next to this site's blog (TASK-DB-0168). The API reads them from the command center (repo `pukujan-lab-2/command-center`, `GET <base>/api/sites/<project>/posts`, published posts and consented fields only) in `backend/src/commandCenter/projectPosts.ts` and serves them at `GET /api/public/project-posts`, cached 60 s; the browser never sees a key.

| Variable | Meaning |
|----------|---------|
| `COMMAND_CENTER_API_URL` | The read API's base, default `https://content.design-bakery.com`. `off`: no project posts, the pages show the blog only. A host that fails is asked again after a minute. |
| `COMMAND_CENTER_API_KEY` | Optional, sent as `Authorization: Bearer`; the read API needs none today. |
| `COMMAND_CENTER_PROJECTS` | Default `design-bakery` (keeps non-Design Bakery product posts off Design Bakery unless opted in). |
| (merging) | A post cross-posted to several sites shows once on design-bakery.com: copies with the same `moment` (command-center #15), kind and date are one (an article also needs the same title, since two different articles can share a moment); without a moment, the same kind, date and title. The Design Bakery copy wins. `crossPostKey` in `projectPosts.ts`. |
| `COMMAND_CENTER_SITE_URLS` | `project=url` pairs, comma separated: where a card links, over the defaults `octo=https://octodb.design-bakery.com/latest/{slug}` and `nyc-map-agent=https://nyc.design-bakery.com/about/{slug}` (command-center PR #10; Owlswift's post pages are not decided). `{slug}` and `{id}` become the post's (`octo=https://<octo-site>/latest/{slug}`); without them the card opens the site; a project with no entry shows its cards without a link. Names in a post's `mentions` are linked in its `/blogs` summary (a person's LinkedIn, a partner's site, or a consented profile on the project's site). |

## Get the Supabase anon key

Use the same Supabase project as `backend/.env` (`SUPABASE_URL`).

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project.
2. **Project Settings** (gear) → **API**.
3. Copy **Project URL** → `VITE_SUPABASE_URL` (same host as `SUPABASE_URL` in backend).
4. Under **Project API keys**, copy **`anon` `public`** (sometimes labeled “anon key” or “Publishable”).
5. Paste into `frontend/.env` as `VITE_SUPABASE_ANON_KEY=...` and in the frontend build env for production.

Do **not** copy **`service_role`** into the frontend — that key bypasses RLS and must stay in `backend/.env` / the API's `.env.api` on the VPS only.

After editing `frontend/.env`, restart `pnpm run dev` or `pnpm run dev:stack`.

## Split combined env

```bash
pnpm run env:split
```
