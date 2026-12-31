# Habituate

A habit tracker that makes progress physical and visible: every habit is a tower in your skyline, and checking in builds a floor. An AI coach answers questions grounded in your real check-in data, and friends build towers together with a visible shared-streak rule.

## Why this exists

Most habit trackers are glorified checklists: log a habit, get a streak number, feel guilty when it breaks. Habituate is built around three ideas that most trackers skip:

1. **A skyline, not a checklist.** Daily habits are towers with floors and a lit current run; weekly/monthly-target habits are lots (houses-on-pads or rings). A missed day is a soft "open" outline — never a hole, a crack, or a red X. Streak freezes ("Shield Days") get their own glass-floor visual, never just a color change.
2. **An AI coach, not a generic chatbot.** "Ask Habituate" answers questions grounded in your real check-in data (e.g. "you complete Morning Walk on 90% of the days you also complete Morning Coffee"), framed honestly as conditional frequency — never as a causal claim — and can propose a concrete habit adjustment that only takes effect once you confirm it.
3. **Shared accountability.** Shared Habits show member towers together with an explicit streak rule and a group-run status chip (Safe today / At risk today / Frozen — never red). Challenges are a separate mechanic: a landmark built together toward a time-boxed goal, not a running streak.

## Current state

The app is mid-rebuild from an older list-and-ring UI to the Skyline UI described above — the backend, data model, and product rules are unchanged; only the visual layer and some wording changed. `SKYLINE.md` is the active build plan and the source of truth for what's done; `SKILLS.md` is kept as a historical record of the phases before the rebuild and isn't the plan to follow. `design/skyline/*.png` is the UI spec.

**Planned, not yet built:** Habituate Wrapped — a monthly/annual auto-generated recap with shareable image cards, restyled to match the Skyline UI (`SKYLINE.md` section 14 #6).

## Tech stack

| Layer | Choice |
|---|---|
| Mobile | React Native (Expo SDK 57), New Architecture |
| Backend API | Spring Boot (Java 21) |
| Database | PostgreSQL, Flyway migrations alongside `ddl-auto=update` |
| AI coach | Anthropic Messages API (server-side only) |
| Auth | Firebase Auth (email/password, Google, Facebook, Apple) |
| Push notifications | Expo push service (not FCM directly) |
| Payments | RevenueCat (monthly/yearly/lifetime) |
| Hosting | Railway (API + Postgres today); Terraform + AWS planned, not yet provisioned |
| Crash reporting | Sentry (backend + mobile, DSN not yet provisioned) |

## Architecture

- **Write path:** Mobile app → Spring Boot API → Postgres (source of truth), in the same request. Group streaks recompute synchronously right after a group-linked check-in is written — no message broker, no async pipeline.
- **Ask Habituate (AI coach) path:** request-driven — on each chat message, the backend reads current per-habit stats straight from Postgres and sends them to Anthropic's Messages API as grounding context. No stream processing, no nightly job.

Full data model and diagrams live in `docs/background.md`. Conventions and the active plan live in `CLAUDE.md` and `SKYLINE.md`.

## Repo structure

```
/mobile              React Native app
/api                 Spring Boot service
/infra               Terraform (planned, not yet provisioned)
/design/skyline       UI mockups — the current build spec
/docs                 Long-form rationale, full data model, hosted privacy/terms pages
CLAUDE.md             Architecture, conventions, and build context for AI-assisted development
SKYLINE.md            Active build plan and phase checklist (read this first)
SKILLS.md             Historical record of phases 0-10, predates the Skyline rebuild — not the plan
README.md             This file
```

## Getting started

```bash
# clone and set up local infra
docker compose up -d        # postgres

# backend
cd api && ./mvnw spring-boot:run

# mobile
cd mobile && npx expo start
```

### Running on a physical phone

Test on an EAS development client, not Expo Go — Expo Go can't load the home-screen widget targets or the native Google/Facebook sign-in modules this app uses.

The mobile client derives the API host from Expo's manifest (`Constants.expoConfig.hostUri`,
with the Metro bundle URL as a fallback), so on a real device it calls
`http://<your-dev-machine-LAN-IP>:8080` automatically — no code edit needed. The
resolved address is logged on startup as `[habituate] API base URL: …`, which is the
first thing to check when a request fails.

Two things still have to be true:

1. Phone and dev machine are on the same Wi-Fi network, and Metro is running in LAN
   mode (the default — not `--localhost`, not `--tunnel`).
2. Windows Firewall allows inbound TCP 8080 for the JDK running the API. If requests
   time out while Metro still loads fine, add an explicit rule from an **admin** PowerShell:

   ```powershell
   New-NetFirewallRule -DisplayName "Habituate API 8080 (dev)" -Direction Inbound `
     -Protocol TCP -LocalPort 8080 -Action Allow -Profile Any
   ```

To point the app at a different host (tunnel, staging, USB/`adb reverse`), either set
`EXPO_PUBLIC_API_URL` before starting Metro:

```bash
EXPO_PUBLIC_API_URL=http://10.0.0.5:8080 npx expo start
```

or add `expo.extra.apiUrl` in `mobile/app.json`. Both take precedence over auto-detection.

## Branches

`develop` is where feature work lands and merges; `main` is a staging tier `develop` merges into; `release/vX.Y.Z` is the branch that actually ships to the App Store and Play Store, advanced by merging a ready `main` into it.
