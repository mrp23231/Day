# Day Motion, Auth and Vercel Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans. Root integrates and verifies independent changes.

**Goal:** Refine motion, finish Google/email auth configuration, and update the existing Vercel deployment.
**Architecture:** Existing shared Motion/CSS components and persistent App Router shell; Supabase PKCE auth; existing Vercel project.
**Tech Stack:** Next 16.4.5, React 19, Motion, TypeScript, Supabase, Vercel.
**Spec:** docs/superpowers/specs/2026-11-21-motion-auth-vercel-design.md

## Global Constraints
- Preserve user data, authentication changes, RU/EN/IT and monochrome design.
- Do not expose secrets or create a replacement hosting project.
- Prefer reduced motion, transform/opacity and short transitions; persistent providers survive navigation.

## Review Focus
- Forms/timers/account scope must not reset on incidental renders.
- Reduced-motion must remove decorative movement.
- Auth denial, expired callback and unsafe redirect must leave a retry path.
- Production redirects must return to the verified public app origin.
- No publication claim before deployment and verification succeed.

### 1. Motion
- [x] Read installed Next docs; inspect shell/shared/dialog styling.
- [x] Implement route entry, restrained Enter and dialog/button transitions using existing dependencies.
- [x] Verify provider state, reduced motion and relevant UI tests.

### 2. Auth
- [x] Inspect current code and public provider settings; verify docs.
- [x] Pin concrete auth regressions with failing tests, implement minimal fixes, rerun scoped tests.
- [x] Inspect Supabase/Google configuration, preserve credentials, configure verified production callbacks when available.
- [ ] Correct the existing Google client's redirect URI under its owner account and verify real sign-in.

### 3. Vercel and verification
- [x] Identify the existing project, production domain and environment names through its authenticated dashboard without logging server secret values.
- [x] Run combined tests, lint/typecheck/build and review changes.
- [x] Deploy checked source commit `4eaa4ec` through the existing Git integration; Vercel status reports success.
- [x] Verify public home/settings and auth initiation; document remaining live checks.
- [x] Save intended production Supabase URL/public key; keep the old integration scoped to Preview.
- [x] Rebuild with the corrected environment and verify published Google initiation uses the intended Supabase callback.
- [ ] Complete Google authentication and real email delivery checks.

29 November: production commit `91d2190` deployed successfully as `7cXgQQT98FiZ3rnEBaeMeEuEV58i`. Public Day now reaches Google with the intended callback; Google still rejects it with `redirect_uri_mismatch`. Owner access to that existing OAuth client and custom SMTP remain required.

## Status — 28 November 2026

The public app opens at `https://day-liard-phi.vercel.app`. Supabase Site URL and exact production sign-in/recovery callbacks are now saved in project `czoybiitgacfpwfuxfak`. The published Google button still targets a different Supabase project, `umtsjbrrsovgexifeevv`, which failed DNS resolution. Vercel team configuration access is still denied (403); do not mark hosted environment or Google login complete. See `docs/google-sign-in.md` and `docs/release-status-2026-11-28.md`.
