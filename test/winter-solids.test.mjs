import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Matrix4, Line3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { withIsland } from '../art/winter-quarters/assembly.mjs'
import layout from '../src/levels/winter-quarters/layout.json' with { type: 'json' }
import { rotationAt } from '../src/levels/winter-quarters/gearing.ts'
import { aligned, pack } from '../src/levels/winter-quarters/rules.ts'
import { winterWorld } from '../src/levels/winter-quarters/workings.ts'
import { ready, position, pointOn, vec } from '../src/physics/world.ts'
import { reachable } from './navigation.mjs'
import { clearance as checkGroups } from './solids.mjs'

// Each rigid part is tested against the rest of the actual assembled island,
// including procedural objects like the snowy banks and the bridge piers.
// Do not count the joined faces *within* a casting or its fasteners.
function clearance(root) {
  const parts = new Set([
    'Digit0',
    'Digit1',
    'Digit2',
    'Digit3',
    'Thumb',
    'ShutterLeft',
    'ShutterRight',
    'Rising table',
    'Lid',
    'Roll',
    'Winder',
    'Sledge',
    'TrunkLid',
    'CopperPot',
    'Needle',
    'Inspection hatch',
    'Escapement',
    'Suspended boards',
    'Pendant',
    'Clock pendant',
    'Altitude bearing',
    'Aperture leaf',
    'Sighting needle',
    'Cantilever',
  ])
  const nodes = []
  const bounds = new WeakMap()
  const rigid = new Map()
  const trees = new WeakMap()
  const relative = new Matrix4()
  const line = new Line3()
  const tree = (g) => {
    if (!trees.has(g)) trees.set(g, new MeshBVH(g, { indirect: true }))
    return trees.get(g)
  }
  root.traverseVisible((node) => {
    if (
      !node.isMesh ||
      node.isInstancedMesh ||
      node.material.isShaderMaterial ||
      !node.material.colorWrite
    )
      return
    let owner = node.parent
    while (owner && !parts.has(owner.name)) owner = owner.parent
    rigid.set(node, owner)
    nodes.push(node)
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox()
    bounds.set(node, new Box3())
  })
  const movable = nodes.filter((n) => rigid.get(n))
  assert.ok(movable.length > 50)
  const item = (node) => rigid.get(node)?.name || node.parent.name || node.name
  return () => {
    root.updateMatrixWorld(true)
    for (const mesh of nodes)
      bounds.get(mesh).copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
    for (const a of movable)
      for (const b of nodes) {
        if (rigid.get(a) === rigid.get(b) || !bounds.get(a).intersectsBox(bounds.get(b))) continue
        if (rigid.get(b) && b.id < a.id) continue
        relative.copy(a.matrixWorld).invert().multiply(b.matrixWorld)
        const overlap = tree(a.geometry).bvhcast(tree(b.geometry), relative, {
          intersectsTriangles: (t, u) => t.intersectsTriangle(u, line),
        })
        if (overlap) {
          const point = line.start
            .applyMatrix4(a.matrixWorld)
            .toArray()
            .map((v) => v.toFixed(3))
          assert.fail(item(a) + ' intersects ' + item(b) + ' near ' + point.join(', '))
        }
      }
  }
}

test('Moving parts clear the other fittings, tools, branches and terrain across their travel', async () => {
  const { camp, palm } = layout
  await withIsland((root, island) => {
    const check = clearance(root)
    const node = (name) => root.getObjectByName(name)
    const wheels = root.getObjectsByProperty('name', 'Escapement')
    const blades = root.getObjectsByProperty('name', 'Aperture leaf')
    const dials = root.getObjectsByProperty('name', 'Sighting needle')
    assert.equal(wheels.length, 3)
    assert.equal(dials.length, 4)
    assert.equal(blades.length, 13)
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        phase = t * 2 - 1
      island.animate(t * 9, 0.087)
      palm.offsets.forEach((x, i) => {
        node('Digit' + i).rotation.set(
          palm.pitch + palm.throw * (i % 2 ? t : 1 - t),
          x * palm.splay,
          0,
          'YXZ',
        )
      })
      node('Thumb').rotation.set(palm.thumbPitch + 0.216 * t, palm.thumbYaw, 0, 'YXZ')
      node('Sledge').position.x = camp.sledge[0] + phase * camp.travel
      node('Lid').rotation.x = -camp.angle * t
      node('TrunkLid').rotation.x = -camp.trunkLimit * t
      node('Roll').rotation.x = 2 * Math.PI * t
      node('Winder').rotation.x = -2 * Math.PI * t
      node('CopperPot').rotation.y = 1.33 * phase
      node('Clock pendant').rotation.z = 1.32 * phase
      node('Altitude bearing').rotation.y = 1.61 * phase
      node('Inspection hatch').rotation.y = -1.956 * t
      node('Needle').rotation.z = 1.916 - 3.89 * t
      wheels.forEach((w, i) => (w.rotation.z = rotationAt(i, (t * Math.PI) / 6)))
      blades.forEach((b) => (b.rotation.z = 0.982 - 0.919 * t))
      dials.forEach((d) => (d.rotation.z = t * Math.PI * 2))
      const a = 0.316 * phase
      node('Suspended boards').rotation.z = a
      node('Pendant').rotation.z = 0.703 * phase - a
      check()
      node('Pendant').rotation.z = -0.703 * phase - a
      check()
    }
    // Replay the real end sequence at fixed simulation increments. The
    // mechanism remains full scale while the two halves of its case open.
    const { state } = reachable().find(({ state }) => aligned(state))
    island.open(pack(true, state, true))
    const table = node('Rising table')
    for (let j = 1; j <= 36; j++) {
      island.animate(j / 15, 1 / 15)
      assert.equal(table.scale.x, 1)
      check()
    }
    assert.ok(table.position.z > 0.3)
  }, false)
})

test('The lid follows its moving runners, holds open and stops at both ends', async (t) => {
  await ready()
  const sim = winterWorld()
  t.after(() => sim.dispose())
  const c = sim.freight,
    { travel, trunkLimit } = layout.camp
  const pivot = position(c.lid).sub(position(c.runner))
  for (let i = 0; i < 12; i++) {
    c.slide(i % 2 ? 30 : -30)
    c.open(i % 3 ? 10 : -1)
    for (let j = 0; j < 240; j++) {
      sim.advance()
      assert.ok(Math.abs(c.distance) <= travel + 0.001)
      assert.ok(c.tilt >= -0.001 && c.tilt <= trunkLimit + 0.001)
      assert.ok(pointOn(c.runner, pivot).distanceTo(pointOn(c.lid, vec())) < 0.0005)
    }
    assert.ok(Math.abs(c.tilt - c.angle) < 0.001)
    assert.ok(Math.abs(c.distance - c.target) < 0.001)
  }
})

test('Snow-laden boughs clear the camp, bridge and shell at the extremes of a gust', async () => {
  await withIsland((root) => {
    const branches = [],
      solids = [],
      local = new Matrix4(),
      relative = new Matrix4(),
      bounds = new Box3()
    const props = new Set([
      'Canvas bivouac',
      'Survey flag',
      'Hand',
      'Trestle',
      'Sledge',
      'Visor',
      'Vault',
      'Recorder',
      'The washed-out bridge',
      'Pole light',
      'Waypost',
      'Suspended boards',
      'Broken actuators',
    ])
    root.traverseVisible((mesh) => {
      if (!mesh.isMesh || mesh.material.isShaderMaterial) return
      if (mesh.isInstancedMesh) {
        if (mesh.parent.name === 'Snowy fir branches') branches.push(mesh)
        return
      }
      let owner = mesh.parent
      while (owner && !props.has(owner.name)) owner = owner.parent
      if (!owner) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      solids.push({
        mesh,
        name: owner.name,
        box: mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld),
      })
    })
    assert.ok(branches.length >= 3 && solids.length >= 30)
    const cache = new WeakMap()
    const bvh = (g) => {
      if (!cache.has(g)) cache.set(g, new MeshBVH(g, { indirect: true }))
      return cache.get(g)
    }
    for (const angle of [-0.121, 0, 0.121]) {
      const wind = new Matrix4().makeRotationX(angle)
      for (const part of branches) {
        const geo = part.geometry
        if (!geo.boundingBox) geo.computeBoundingBox()
        for (let j = 0; j < part.count; j++) {
          part.getMatrixAt(j, local)
          local.premultiply(part.matrixWorld).multiply(wind)
          bounds.copy(geo.boundingBox).applyMatrix4(local)
          for (const { mesh, name, box } of solids) {
            if (!box.intersectsBox(bounds)) continue
            relative.copy(local).invert().multiply(mesh.matrixWorld)
            assert.ok(
              !bvh(geo).bvhcast(bvh(mesh.geometry), relative, {
                intersectsTriangles: (a, b) => a.intersectsTriangle(b),
              }),
              'Branch intersects ' + name,
            )
          }
        }
      }
    }
  })
})

test('The owlets can wake, turn and flap without hitting their neighbours', async () => {
  await withIsland((root, island) => {
    const chicks = root.getObjectsByProperty('name', 'Owlet')
    assert.equal(chicks.length, 3)
    const birds = new Set()
    for (const bird of [root.getObjectByName('Owl'), ...chicks])
      bird.traverse((node) => birds.add(node))
    const clear = checkGroups(root, ['Owl', 'Owlet'], { include: (node) => birds.has(node) })
    const sleeper = chicks[1].getObjectByName('OwletHead')
    const resting = sleeper.position.y
    // Two starts at different wing phases, including the return to sleep.
    for (let frame = 0; frame <= 192; frame++) {
      if (frame === 32 || frame === 111) {
        island.hit('owl')
        island.hit('owlet')
      }
      island.animate(frame / 16, 1 / 16)
      clear()
      if (frame === 48) assert.ok(sleeper.position.y > resting + 0.03)
    }
    assert.ok(Math.abs(sleeper.position.y - resting) < 0.015)
  }, false)
})
