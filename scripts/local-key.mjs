import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'

if (existsSync('.dev.vars')) {
  console.log('Keeping existing .dev.vars. Local login needs its LOCAL_KEY value.')
  process.exit(0)
}
writeFileSync('.dev.vars', 'LOCAL_KEY=' + randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 })
console.log('Local key created in .dev.vars. Paste its value at #admin on the local site.')
