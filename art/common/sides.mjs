// Mark the solid surfaces of a model as single-sided, so that the browser never
// draws the inside of a wall or a pot. Blender exports everything as double-sided.
//
//   node art/common/sides.mjs [model.glb…]
//
// solids.json lists the materials of each island that never show a back face from
// anywhere the camera can go. Leave out sheets, open shells and anything new until
// it has been checked. Without arguments, this goes over the models of all islands.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

const solids = JSON.parse(readFileSync(new URL('solids.json', import.meta.url), 'utf8'))
const assets = new URL('../../src/assets/', import.meta.url).pathname
const given = process.argv.slice(2)
const models = given.length
  ? given
  : readdirSync(assets, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.glb'))
      .map((name) => join(assets, name))

for (const path of models) {
  const closed = new Set(solids[basename(dirname(resolve(path)))])
  if (!closed.size) continue
  const file = readFileSync(path)
  const end = 20 + file.readUInt32LE(12)
  const json = JSON.parse(file.toString('utf8', 20, end))
  for (const material of json.materials)
    if (closed.has(material.name)) delete material.doubleSided
  const text = Buffer.from(JSON.stringify(json))
  const padded = Buffer.concat([text, Buffer.alloc(-text.length & 3, 0x20)])
  const header = Buffer.from(file.subarray(0, 20))
  header.writeUInt32LE(20 + padded.length + file.length - end, 8)
  header.writeUInt32LE(padded.length, 12)
  writeFileSync(path, Buffer.concat([header, padded, file.subarray(end)]))
}
