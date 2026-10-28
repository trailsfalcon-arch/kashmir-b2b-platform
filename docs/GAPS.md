# Open Work & Known Gaps

Last reviewed: 2026-09-09, after the gap-closure pass on `week3-4-modules-and-security-fixes`.

## Closed in this pass

- Invite accept page (`/invite/:token`) and admin invite UI
- Outbound-visible default true + hotel profile toggle
- Search prices per night like booking, including `price_override`
- Agent cancel after confirm; hotel no-show
- Room-type soft-delete; rate-card delete in UI
- Admin Portal/Agents Choice toggles (correct paths)
- Upgrade reject body is `{ reason }`
- Cancel ACL: agent/hotel/admin only
- JWT revalidation via `GET /users/me`; password change revokes old tokens
- `/auth/profile`, forgot/reset password
- Rate-card bulk upsert catches overlap
- Calendar-date helpers (no UTC day-shift)
- Hotel GET no longer leaks KYC documents
- Agents only see their rate tier + rack
- Owner cannot write `platform_score`
- Hotel-wide rate-plan uniqueness
- Agent leaderboard, platform settings UI, admin bookings
- Transport portal + agent transport search
- Design rollout: every portal page on the shared PageHeader, card system and brand palette (2026-09-29)
- KYC uploads and an old local DB password purged from git history with git filter-repo before the first push (2026-10-28). Rotate that DB password.
- Transport jobs return a trimmed counterparty (no verification notes, login or invite metadata)
- Preferred-hotel action on search; recently-added rail
- React.lazy + index routes; 401 interceptor skips login
- Rate-plan edit in hotel UI; `preferred_agents` accepted on hotel PATCH

## Remaining (ops / later)

- **Demo passwords** — default portal logins must not ship to production.
- **Search still queries rate cards per room type** — inventory is batched; grouped SQL is optional until hotel count grows.
- **No last-room concurrency test** — claim-on-confirm and claim-on-expire are in code; add a real DB race test before scale.
- **Escrow** — still V2, `escrow_enabled = false`.
- **Transporter register wizard** — API allows `role: transporter`; login goes to `/transport/dashboard`. Register UI is still hotel/agent only.
- **Dual KYC paths** — admin approve still does not require document review. Invites can mark verified with a note.

Feature gaps against competing products are in [COMPETITIVE_ANALYSIS.md](COMPETITIVE_ANALYSIS.md).
