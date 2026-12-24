import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

// GoDaddy runs `npm run build` with its own environment. Validate the site
// without treating host-provided variable names as local secrets.
const keep = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'USER', 'LOGNAME', 'SYSTEMROOT']
const env = {}
for (const key of keep) {
  if (process.env[key]) env[key] = process.env[key]
}
if (!env.PATH) env.PATH = '/usr/local/bin:/usr/bin:/bin'
if (!env.HOME) env.HOME = '/tmp'

const root = fileURLToPath(new URL('..', import.meta.url))
const result = spawnSync(process.execPath, ['tools/validate.js'], {
  cwd: root,
  env,
  stdio: 'inherit'
})
process.exit(result.status ?? 1)
