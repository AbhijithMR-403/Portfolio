import { useRef } from 'react'
import { IcosahedronGeometry, MathUtils } from 'three'

// A lump with uneven faces. Equal positions move together, so the surface stays closed.
export function lump(radius, detail, amount, seed = 0) {
  const g = new IcosahedronGeometry(radius, detail)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round((v / radius) * 1000) / 1000)
    const n = Math.sin(x * 12.99 + y * 78.23 + z * 37.72 + seed * 9.17) * 43758.5453
    const k = 1 + (n - Math.floor(n) - 0.5) * amount
    p.setXYZ(i, x * radius * k, y * radius * k, z * radius * k)
  }
  g.computeVertexNormals()
  return g
}

const REST = {
  y: 0, torso: 0.1, twist: 0, head: 0, look: 0, armL: -0.12, armL2: -0.3, armR: -0.12, armR2: -0.3, spreadL: -0.16, spreadR: 0.16,
  legL: 0, legL2: 0, legR: 0, legR2: 0,
}
export const KNEEL = { y: -0.24, legL: -1.45, legL2: 1.5, legR: 0.1, legR2: 1.5 }
export const SLEEP = {
  y: -0.42, torso: 0.62, head: 0.6, armL: -0.95, armL2: -0.7, armR: -0.95, armR2: -0.7, spreadL: 0.2, spreadR: -0.2, legL: -1.75, legL2: 1.9, legR: -1.75, legR2: 1.9,
}

// Eases every joint towards a pose. `k` is 1 for an instant change.
export function pose(joints, target, k) {
  const j = joints.current
  if (!j.body || !j.torso) return
  const p = { ...REST, ...target }
  const to = (obj, axis, value) => { obj[axis] = MathUtils.lerp(obj[axis], value, k) }
  to(j.body.position, 'y', p.y)
  to(j.torso.rotation, 'x', p.torso)
  to(j.torso.rotation, 'y', p.twist)
  to(j.head.rotation, 'x', p.head)
  to(j.head.rotation, 'y', p.look)
  for (const n of ['armL', 'armR', 'legL', 'legR']) {
    to(j[n].rotation, 'x', p[n])
    to(j[`${n}2`].rotation, 'x', p[`${n}2`])
  }
  to(j.armL.rotation, 'z', p.spreadL)
  to(j.armR.rotation, 'z', p.spreadR)
}

export const useJoints = () => useRef({})
