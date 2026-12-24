# furries-ph-cron

Small standalone cron runners for the Furries PH platform.

## Scripts

- `node archive-expired-events.js`
  - Calls `POST /api/rego/internal/archive-expired` on `partners-api`.
  - Requires `CRON_SECRET`.

- `node reconcile-social-entitlements.js`
  - Calls `POST /api/internal/social-entitlements/reconcile` on `partners-api`.
  - Replays Discord role and Telegram member-tag reconciliation for attendees with active regos, which covers late social linking, late Discord server joins, and transient sync failures.
  - Requires `CRON_SECRET`.

## Retired scheduled CMS publisher

`publish-scheduled.js` and the **Retired Scheduled Publisher** workflow now stop
with exit code `1`, explain the retirement, and make no network requests. They
remain only to make existing manual or external dispatches fail visibly. Remove
external cron triggers targeting `publish-scheduled.yml`; this workflow receives
no Sanity token or Pages deploy-hook secret.

Scheduled post/guide publication belongs to `partners-api`'s scheduled handler.
Its source config runs the Worker every minute and checks publication every five
minutes, with revision/content/tenant checks and durable refresh recovery. Source
wiring does not prove that the current Worker is deployed or its credentials and
triggers are configured in production.

Run the offline retirement regression from this directory, with the sibling
`partners-api` checkout present:

```sh
node test-retired-publisher.mjs
git diff --check
```

The regression executes the retired script with and without fixture credentials,
rejects any network access, and checks canonical scheduling integration in the
sibling API source. Other cron runners retain their existing behavior.

## Environment

- `CRON_SECRET`
- `PARTNERS_API_URL` optional, defaults to `https://api.furries.ph`
