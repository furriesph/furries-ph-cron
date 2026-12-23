/**
 * reconcile-social-entitlements.js
 *
 * Standalone Node.js script (no dependencies, Node 18+ built-in fetch).
 * Calls the partners-api internal reconciliation endpoint so attendee Discord
 * roles and Telegram member tags are retried for active regos after late
 * account linking, late server joins, or transient provider failures.
 *
 * Required env vars:
 *   CRON_SECRET      - shared secret set in partners-api
 *
 * Optional env vars:
 *   PARTNERS_API_URL - defaults to https://api.furries.ph
 *
 * Run:
 *   node reconcile-social-entitlements.js
 */

const API_URL = (process.env.PARTNERS_API_URL ?? 'https://api.furries.ph').replace(/\/$/, '')
const CRON_SECRET = process.env.CRON_SECRET

if (!CRON_SECRET) {
  console.error('Missing CRON_SECRET')
  process.exit(1)
}

async function reconcileSocialEntitlements(after) {
  const res = await fetch(`${API_URL}/api/internal/social-entitlements/reconcile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Cron-Secret': CRON_SECRET,
    },
    body: JSON.stringify(after ? { after } : {}),
  })

  if (!res.ok) {
    throw new Error(`social-entitlements reconcile responded ${res.status}: ${await res.text()}`)
  }

  return await res.json()
}

async function main() {
  console.log(`[${new Date().toISOString()}] Reconciling active social entitlements...`)
  const total = { scanned: 0, reconciled: 0, failed: 0 }
  const failures = []
  // One call checks one page of attendees. The answer says where the next call continues.
  for (let after = ''; ;) {
    const result = await reconcileSocialEntitlements(after)
    for (const key of Object.keys(total)) total[key] += result[key] ?? 0
    if (Array.isArray(result.failures)) failures.push(...result.failures)
    if (typeof result.next !== 'string' || result.next <= after) break
    after = result.next
  }
  console.log(`Scanned ${total.scanned} attendee(s); reconciled ${total.reconciled}; failed ${total.failed}.`)
  for (const failure of failures.slice(0, 20)) {
    console.log(`- ${failure.attendeeId}: ${failure.error}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})