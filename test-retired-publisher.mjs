import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const script = read('./publish-scheduled.js')
const workflow = read('./.github/workflows/publish-scheduled.yml')
for (const env of [{}, {SANITY_AUTH_TOKEN: 'fixture-secret', CF_DEPLOY_HOOK_URL: 'https://fixture.invalid/hook'}]) {
  const errors = []
  let networkCalls = 0
  const process = {env, exitCode: 0}
  runInNewContext(script, {process, console: {error: message => errors.push(message)}, fetch: () => {
    networkCalls++
    throw new Error('Retired publisher attempted network access')
  }})
  assert.equal(process.exitCode, 1)
  assert.equal(networkCalls, 0)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /retired.*canonical partners-api/)
  assert.ok(!errors[0].includes('fixture-secret'))
}
assert.ok(!workflow.includes('secrets.'))
assert.match(workflow, /run: node publish-scheduled\.js/)
assert.ok(!/\n\s+schedule:/.test(workflow))

// Source integration proof only: this cannot establish hosted Worker deployment.
const api = read('../partners-api/src/index.ts')
const publisher = read('../partners-api/src/lib/scheduledCmsPublishing.ts')
const worker = read('../partners-api/wrangler.toml')
assert.match(api, /import \{ isScheduledCmsPublishingDue, processScheduledCmsPublishing \} from '\.\/lib\/scheduledCmsPublishing'/)
assert.match(api, /async scheduled\([\s\S]*if \(isScheduledCmsPublishingDue\(controller\.scheduledTime\)\) \{\s*ctx\.waitUntil\(processScheduledCmsPublishing\(env\)\)/)
assert.match(worker, /crons\s*=\s*\["\* \* \* \* \*"\]/)
assert.match(publisher, /date\.getUTCMinutes\(\) % 5 === 0/)
assert.ok(publisher.includes('ifRevisionID'))
assert.ok(publisher.includes('isCmsPublicationContentValid'))
assert.ok(publisher.includes('CMS_PUBLICATION_REFRESHES'))
console.log('PASS retired publisher refuses with or without credentials, performs no network access, receives no workflow secrets; canonical API scheduled publisher is wired in source.')
