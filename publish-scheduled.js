/**
 * Retired: scheduled CMS publishing belongs to partners-api's scheduled handler.
 * Keep this entrypoint so old external dispatches fail visibly without using
 * legacy Sanity credentials or bypassing revision/content/tenant checks and
 * durable publication-refresh recovery.
 */
console.error('Scheduled publishing from furries-ph-cron is retired. Use the canonical partners-api scheduled CMS publisher; remove this legacy external cron trigger. No documents were changed and no deploy hook was called.')
process.exitCode = 1
