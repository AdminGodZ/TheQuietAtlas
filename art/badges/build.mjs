// Draws every level medal, or only the ones named: npm run art:badges -- still-water
import { readFile } from 'node:fs/promises'
const { badges } = JSON.parse(await readFile(new URL('../../src/game/honours.json', import.meta.url), 'utf8'))
const named = process.argv.slice(2)
for (const id of named)
  if (!(id in badges)) throw new Error('There is no level called ' + id)
for (const id of named.length ? named : Object.keys(badges)) await import('./' + id + '.mjs')
