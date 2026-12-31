/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, EdgesGeometry, Float32BufferAttribute, LineBasicMaterial, MeshStandardMaterial,
  Object3D, Quaternion, SRGBColorSpace, Vector3,
} from 'three'
import * as C from './campLayout'
import { Caveman, Flame } from './Caveman'
import { KNEEL, lump, pose, SLEEP, useJoints } from './figure'
import { GLYPHS } from '../lib/glyphs'
import { Glyph } from '../components/Glyph'

const mat = (color, extra) => new MeshStandardMaterial({ color, roughness: 0.92, flatShading: true, ...extra })
const M = {
  path: mat('#a8743f'), rock: mat('#8d8074'), rockDark: mat('#6a5d54'), rockWarm: mat('#a18a74'),
  raw: mat('#978c82'), slab: mat('#bfa67c'), wood: mat('#5b3a22'), log: mat('#7a5030'), bone: mat('#eadfc6'),
  hide: mat('#a06a3c'), hole: mat('#1a100b'),
  mammoth: mat('#5a3623'), mammothDark: mat('#432719'), leaf: mat('#5f7038'), smoke: mat('#5d534e', { transparent: true, opacity: 0.75 }),
}
const planLine = new LineBasicMaterial({ color: '#1f1712', transparent: true, opacity: 0 })
const ROCKS = [lump(0.5, 1, 0.35, 1), lump(0.5, 1, 0.4, 2), lump(0.5, 2, 0.25, 3), lump(0.5, 1, 0.45, 4)]
const UP = new Vector3(0, 1, 0)

export const BUILD_SECONDS = 2.4
const PLAN_SECONDS = 0.45
const PARTS = 11
const clamp = (v) => Math.min(1, Math.max(0, v))
const easeOut = (t) => 1 - Math.pow(1 - t, 4)
const ease = (dt, rate, still) => (still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * rate))

// A part waits as an outline, then drops into place. `clock` holds seconds since the build began.
function Part({ order, clock, at = [0, 0, 0], outline, children }) {
  const solid = useRef()
  const lines = useMemo(() => outline && new EdgesGeometry(new BoxGeometry(...outline)), [outline])
  useFrame(() => {
    const start = PLAN_SECONDS + (order / PARTS) * (BUILD_SECONDS - PLAN_SECONDS - 0.6)
    const p = clamp((clock.current - start) / 0.6)
    const e = easeOut(p)
    solid.current.visible = p > 0
    solid.current.position.y = (1 - e) * 1.1
    solid.current.scale.setScalar(0.7 + 0.3 * e)
  })
  return (
    <group position={at}>
      {lines && <lineSegments geometry={lines} material={planLine} position-y={outline[1] / 2} />}
      <group ref={solid}>{children}</group>
    </group>
  )
}

export const Rock = ({ kind = 0, m = M.rock, ...rest }) => <mesh geometry={ROCKS[kind]} material={m} castShadow receiveShadow {...rest} />

function Ground() {
  return (
    <>
      {/* Worn ground where people work. */}
      {[[-3.2, 0.2, 1.7, 2.7], [2.6, 1.6, 2.5, 1.35], [1.3, -1.1, 2.4, 1.0], [-1.4, 2.3, 1.6, 0.75]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.006 + i * 0.003, z]} rotation-x={-Math.PI / 2} scale={[w, d, 1]} material={M.path} receiveShadow><circleGeometry args={[1, 13]} /></mesh>
      ))}
      {[[-5.0, -0.8, 0.5], [-1.0, -3.0, 0.7], [4.7, -0.55, 0.55], [4.85, 0.35, 0.4], [0.2, 3.2, 0.45], [-5.1, 1.3, 0.4], [-3.0, 3.2, 0.35]].map(([x, z, s], i) => (
        <Rock key={i} kind={i % 4} m={i % 2 ? M.rockWarm : M.rock} position={[x, s * 0.12, z]} scale={[s, s * 0.7, s]} rotation-y={i * 1.7} />
      ))}
      {[[-4.9, 0.6], [4.95, 1.5], [-0.4, 3.1], [5.05, -0.7], [-1.35, -2.75]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={i}>
          {[0, 1, 2, 3, 4].map((k) => <mesh key={k} rotation={[0.45, k * 1.26, 0, 'YXZ']} position-y={0.02} material={M.leaf} castShadow><coneGeometry args={[0.045, 0.62, 4]} /></mesh>)}
        </group>
      ))}
    </>
  )
}

// Logs under the slabs: the easy way to move heavy stone.
function Rollers({ path, count, from = 0.1 }) {
  const poses = useMemo(() => Array.from({ length: count }, (_, i) => {
    const t = from + ((i + 0.5) / count) * (1 - from)
    const d = path.getTangentAt(t)
    return { p: path.getPointAt(t), yaw: Math.atan2(-d.z, d.x) + Math.sin(i * 5) * 0.12 }
  }), [path, count, from])
  return poses.map(({ p, yaw }, i) => (
    <mesh key={i} position={[p.x, 0.065, p.z]} rotation={[Math.PI / 2, 0, -yaw]} material={i % 3 ? M.wood : M.log} castShadow receiveShadow><cylinderGeometry args={[0.062, 0.068, 0.5, 7]} /></mesh>
  ))
}

// Pleated hide over poles. Built from a closed ring, so the seam stays shut.
const TENT_SIDES = 9
const tentShape = (() => {
  const ring = (y, radius) => Array.from({ length: TENT_SIDES }, (_, i) => {
    const a = (i / TENT_SIDES) * Math.PI * 2 + 0.35
    const k = radius * (1 + Math.sin(i * 2.4) * 0.05)
    return [Math.sin(a) * k, y, Math.cos(a) * k]
  })
  const rings = [ring(0, 0.76), ring(0.5, 0.55), ring(1, 0.27), ring(1.38, 0.09)]
  const points = []
  for (let r = 0; r < 3; r += 1) {
    for (let i = 0; i < TENT_SIDES; i += 1) {
      const n = (i + 1) % TENT_SIDES
      const [a, b, c, d] = [rings[r][i], rings[r][n], rings[r + 1][n], rings[r + 1][i]]
      points.push(...a, ...b, ...c, ...a, ...c, ...d)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.computeVertexNormals()
  return g
})()
function Tent() {
  const tusks = useMemo(() => [-1, 1].map((s) => new CatmullRomCurve3([
    new Vector3(s * 0.44, 0, 0.72), new Vector3(s * 0.47, 0.4, 0.78), new Vector3(s * 0.3, 0.74, 0.66), new Vector3(s * 0.03, 0.88, 0.5),
  ])), [])
  return (
    <group>
      <mesh geometry={tentShape} material={M.hide} castShadow receiveShadow />
      <mesh position={[0, 0.34, 0.63]} rotation-x={-0.42} scale={[0.36, 0.42, 1]} material={M.hole}><circleGeometry args={[1, 3, Math.PI / 2]} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position-y={1.36} rotation={[0.42, i * 1.26, 0, 'YXZ']}><mesh position-y={0.14} material={M.wood} castShadow><cylinderGeometry args={[0.02, 0.028, 0.46, 5]} /></mesh></group>
      ))}
      {tusks.map((c, i) => <mesh key={i} material={M.bone} castShadow><tubeGeometry args={[c, 14, 0.045, 7]} /></mesh>)}
    </group>
  )
}

const coat = lump(1, 2, 0.13, 6)
export function Mammoth({ still }) {
  const trunk = useRef()
  const head = useRef()
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    trunk.current.rotation.x = Math.sin(t * 1.1) * 0.13
    trunk.current.rotation.z = Math.sin(t * 0.7) * 0.12
    head.current.rotation.y = Math.sin(t * 0.45) * 0.1
  })
  const curves = useMemo(() => ({
    trunk: new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0, -0.35, 0.14), new Vector3(0, -0.75, 0.12), new Vector3(0, -0.98, 0.3)]),
    tusks: [-1, 1].map((s) => new CatmullRomCurve3([new Vector3(s * 0.2, -0.16, 0.26), new Vector3(s * 0.36, -0.55, 0.5), new Vector3(s * 0.3, -0.62, 0.86), new Vector3(s * 0.12, -0.3, 1.04)])),
  }), [])
  return (
    <group>
      <mesh geometry={coat} material={M.mammoth} position-y={1.02} scale={[0.58, 0.62, 0.86]} castShadow receiveShadow />
      <mesh geometry={coat} material={M.mammothDark} position={[0, 0.8, 0]} scale={[0.6, 0.42, 0.8]} rotation-y={1} castShadow />
      <mesh geometry={coat} material={M.mammoth} position={[0, 1.42, 0.3]} scale={[0.4, 0.36, 0.4]} castShadow />
      {[[-0.3, 0.48], [0.3, 0.48], [-0.3, -0.45], [0.3, -0.45]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.33, z]} material={M.mammothDark} castShadow><cylinderGeometry args={[0.2, 0.17, 0.68, 8]} /></mesh>)}
      <group ref={head} position={[0, 1.4, 0.78]}>
        <mesh geometry={coat} material={M.mammoth} scale={[0.36, 0.42, 0.36]} castShadow />
        <mesh geometry={coat} material={M.mammothDark} position={[0, 0.34, -0.03]} scale={[0.23, 0.22, 0.24]} castShadow />
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.36, 0, -0.08]} rotation={[0, s * 0.5, s * 0.25]} scale={[0.6, 1.25, 1]} material={M.mammothDark} castShadow><icosahedronGeometry args={[0.15, 0]} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.25, 0.08, 0.27]} material={M.hole}><sphereGeometry args={[0.032, 7, 6]} /></mesh>)}
        {curves.tusks.map((c, i) => <mesh key={i} material={M.bone} castShadow><tubeGeometry args={[c, 18, 0.052, 7]} /></mesh>)}
        <group ref={trunk} position={[0, -0.08, 0.32]}><mesh material={M.mammoth} castShadow><tubeGeometry args={[curves.trunk, 14, 0.095, 8]} /></mesh></group>
      </group>
    </group>
  )
}

function Chief({ sim, still }) {
  const joints = useJoints()
  const aim = useRef(0)
  useFrame((_, dt) => {
    // Points the next stone to its tent.
    let next = null
    for (const e of sim.current.events) if (e.stage === 'inbound' && e.t < 0.6 && (!next || e.t > next.t)) next = e
    const goal = next ? (next.app ? 1 : -1) : 0
    aim.current += (goal - aim.current) * ease(dt, 8, still)
    const a = aim.current
    pose(joints, { armR: -0.85, armR2: -0.75, spreadR: 0.3, armL: -1.25 - 0.25 * a, armL2: -0.1, spreadL: -0.35 + a * 0.55, twist: a * 0.3, look: a * 0.4, torso: 0.02 }, 1)
    // Keep the staff upright whatever the arm does.
    if (joints.current.staff) joints.current.staff.rotation.x = 1.58
  })
  return <Caveman joints={joints} skin={2} hair="grey" fur={1} hold="staff" />
}

const LOOKS = [{ skin: 0, hair: 'dark', fur: 0 }, { skin: 1, hair: 'brown', fur: 2 }, { skin: 2, hair: 'dark', fur: 1 }]
function Worker({ index, sim, still }) {
  const joints = useJoints()
  const beat = useRef(index * 0.33)
  useFrame((_, dt) => {
    const { workers, events, health } = sim.current
    const running = workers[index].running
    const busy = running && events.some((e) => e.worker === index && e.stage === 'working')
    if (!still && busy) beat.current += Math.min(dt, 0.05) * (health === 'recovering' ? 3 : 2)
    if (!running) { pose(joints, SLEEP, ease(dt, 5, still)); return }
    // Slow lift, quick strike.
    const t = beat.current % 1
    const lift = busy ? (t < 0.68 ? Math.sin((t / 0.68) * (Math.PI / 2)) : 1 - Math.pow((t - 0.68) / 0.32, 2.4)) : 0.12
    pose(joints, {
      ...KNEEL, torso: 0.5 - lift * 0.34, twist: -lift * 0.28, head: 0.25 - lift * 0.1, armL: -1.05, armL2: -0.35, spreadL: 0.12,
      armR: -0.95 - lift * 1.75, armR2: -0.45 - lift * 0.85, spreadR: 0.05,
    }, ease(dt, busy ? 26 : 6, still))
  })
  return (
    <group>
      <group rotation-y={-0.22} scale={1.1}><Caveman joints={joints} {...LOOKS[index]} hold="hammer" /></group>
      <Rock kind={index} m={M.rockDark} position={[0, 0.13, 0.68]} scale={[0.92, 0.42, 0.6]} rotation-y={index} />
    </group>
  )
}

const smokeShape = lump(0.2, 1, 0.3, 9)
function SignalFire({ sim, still }) {
  const fire = useRef()
  const smoke = useRef()
  const light = useRef()
  const up = useRef(0)
  useFrame(({ clock }, dt) => {
    const alert = sim.current.health === 'alert'
    up.current += ((alert ? 1 : 0) - up.current) * ease(dt, 5, still)
    const t = clock.elapsedTime
    const flicker = still ? 1 : 1 + Math.sin(t * 17) * 0.09 + Math.sin(t * 29) * 0.06
    fire.current.scale.set(0.35 + up.current * 1.9, (0.3 + up.current * 2.5) * flicker, 0.35 + up.current * 1.9)
    light.current.intensity = up.current * 9 * flicker
    smoke.current.visible = up.current > 0.05
    smoke.current.children.forEach((puff, i) => {
      const k = still ? (i + 0.5) / 6 : (t * 0.32 + i / 6) % 1
      puff.position.set(Math.sin(i * 2 + k * 3) * 0.14 + k * 0.4, 1.0 + k * 2.3, 0)
      puff.scale.setScalar((0.4 + k * 1.5) * up.current * Math.min(1, (1 - k) * 3))
    })
  })
  return (
    <group>
      <Rock kind={1} m={M.rockDark} position-y={0.2} scale={[1, 0.8, 0.95]} />
      {[0, 1, 2, 3].map((i) => <mesh key={i} position-y={0.5} rotation={[1.25, i * 0.8, 0, 'YXZ']} material={M.wood} castShadow><cylinderGeometry args={[0.045, 0.055, 0.72, 6]} /></mesh>)}
      <group ref={fire} position-y={0.5}><Flame /></group>
      <pointLight ref={light} position-y={1.2} color="#ff7a20" distance={5} decay={1.5} intensity={0} />
      <group ref={smoke}>{Array.from({ length: 6 }, (_, i) => <mesh key={i} geometry={smokeShape} material={M.smoke} />)}</group>
    </group>
  )
}

const MAX_TALLIES = 150
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const PAINT = { red: '#7d3a22', black: '#3a2219' }
function paint(ctx, glyph, x, y, size, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 100, size / 100)
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = 6.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.fill(new Path2D(glyph.fill))
  ctx.stroke(new Path2D(glyph.fill))
  if (glyph.stroke) ctx.stroke(new Path2D(glyph.stroke))
  ctx.restore()
}
function speckle(ctx, w, h, n) {
  for (let i = 0; i < n; i += 1) {
    const r = (k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 9871.3; return v - Math.floor(v) }
    ctx.fillStyle = r(1) > 0.5 ? 'rgba(255,238,205,0.10)' : 'rgba(70,35,15,0.09)'
    ctx.beginPath()
    ctx.ellipse(r(2) * w, r(3) * h, 6 + r(4) * 60, 4 + r(5) * 26, r(6) * 3, 0, 7)
    ctx.fill()
  }
}

function useWall(sim) {
  const wall = useMemo(() => {
    const c = canvas(1536, 648)
    const texture = new CanvasTexture(c)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return { ctx: c.getContext('2d'), texture, drawn: -1 }
  }, [])
  useEffect(() => () => wall.texture.dispose(), [wall])
  useFrame(() => {
    const stored = Math.min(sim.current.counts().stored, MAX_TALLIES)
    if (stored === wall.drawn) return
    const { ctx } = wall
    if (stored < wall.drawn || wall.drawn < 0) {
      ctx.fillStyle = '#dcb584'
      ctx.fillRect(0, 0, 1536, 648)
      speckle(ctx, 1536, 648, 150)
      const cell = (1536 * 0.94) / GLYPHS.length
      GLYPHS.forEach((g, i) => paint(ctx, g, 46 + cell * (i + 0.5) - 110, 85, 220, PAINT[g.paint]))
      wall.drawn = 0
    }
    // One mark for every stored event, in groups of five.
    ctx.strokeStyle = '#7c2a14'
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    for (let i = wall.drawn; i < stored; i += 1) {
      const group = Math.floor(i / 5)
      const x = 85 + (group % 15) * 94
      const y = 372 + Math.floor(group / 15) * 88
      ctx.beginPath()
      if (i % 5 < 4) { ctx.moveTo(x + (i % 5) * 16, y); ctx.lineTo(x + (i % 5) * 16 + 3, y + 54) } else { ctx.moveTo(x - 12, y + 44); ctx.lineTo(x + 62, y + 8) }
      ctx.stroke()
    }
    wall.drawn = stored
    wall.texture.needsUpdate = true
  })
  return wall.texture
}

function Cave({ sim }) {
  const texture = useWall(sim)
  const { x, y, z, width, height } = C.WALL
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, y, 0]} receiveShadow><planeGeometry args={[width, height]} /><meshStandardMaterial map={texture} roughness={0.95} /></mesh>
      {/* Boulders frame the painted wall. */}
      <Rock kind={2} position={[0, 1.2, -0.75]} scale={[5.6, 3.4, 1.4]} m={M.rockWarm} />
      <Rock kind={0} position={[-2.55, 0.85, 0.05]} scale={[1.05, 2.3, 1.2]} />
      <Rock kind={3} position={[-2.3, 2.25, -0.1]} scale={[1.5, 1.15, 1.35]} m={M.rockWarm} rotation-y={1} />
      <Rock kind={1} position={[-1.0, 2.75, -0.1]} scale={[2.1, 1.05, 1.35]} rotation-y={0.4} />
      <Rock kind={3} position={[0.5, 2.95, -0.15]} scale={[2.3, 1.25, 1.4]} m={M.rockWarm} />
      <Rock kind={0} position={[1.85, 2.65, -0.1]} scale={[1.9, 1.15, 1.35]} rotation-y={2} />
      <Rock kind={1} position={[2.65, 1.05, 0.05]} scale={[1.15, 2.7, 1.25]} m={M.rockWarm} rotation-y={2} />
      <Rock kind={2} position={[0.2, 3.5, -0.5]} scale={[2.2, 1.0, 1.1]} />
      {[-1.7, -0.9, 0, 0.8, 1.7].map((dx, i) => <Rock key={dx} kind={i % 4} m={i % 2 ? M.rock : M.rockDark} position={[dx, 0.12, 0.1]} scale={[1.05, 0.62, 0.5]} rotation-y={i * 2} />)}
    </group>
  )
}

const slabTextures = {}
function slabTexture(glyph) {
  if (!slabTextures[glyph.id]) {
    const c = canvas(256, 300)
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#e0cba6'
    ctx.fillRect(0, 0, 256, 300)
    speckle(ctx, 256, 300, 22)
    paint(ctx, glyph, 33, 55, 190, PAINT[glyph.paint])
    slabTextures[glyph.id] = new CanvasTexture(c)
    slabTextures[glyph.id].colorSpace = SRGBColorSpace
  }
  return slabTextures[glyph.id]
}

// Three stones by the fire: PostgreSQL's shared buffers.
function Memory({ records }) {
  const faces = useRef([])
  useFrame(() => {
    records.current.slots.forEach((id, i) => {
      const face = faces.current[i]
      face.visible = Boolean(id)
      if (id && face.userData.id !== id) {
        face.material.map = slabTexture(GLYPHS.find((g) => g.id === id))
        face.material.needsUpdate = true
        face.userData.id = id
      }
    })
  })
  return C.MEMORY.map((at, i) => (
    <group key={i} position={at} rotation-x={-0.2}>
      <mesh position-y={0.3} material={M.rockWarm} castShadow receiveShadow><boxGeometry args={[0.5, 0.6, 0.11]} /></mesh>
      <mesh ref={(m) => { faces.current[i] = m }} position={[0, 0.31, 0.058]} visible={false}><planeGeometry args={[0.44, 0.52]} /><meshStandardMaterial roughness={0.95} /></mesh>
    </group>
  ))
}

function IndexStone() {
  return (
    <group position={C.INDEX} rotation-y={0.1}>
      <mesh position-y={0.55} material={M.slab} castShadow receiveShadow><boxGeometry args={[0.46, 1.1, 0.18]} /></mesh>
      {GLYPHS.map((g, i) => (
        <group key={g.id} position={[0, 0.96 - i * 0.155, 0.095]}>
          {Array.from({ length: i + 1 }, (_, k) => <mesh key={k} position-x={-0.16 + k * 0.064} material={M.hole}><boxGeometry args={[0.024, 0.09, 0.01]} /></mesh>)}
        </group>
      ))}
    </group>
  )
}

function Keeper({ records, still }) {
  const joints = useJoints()
  const place = useRef()
  const walk = useRef(0)
  useFrame(({ clock }, dt) => {
    const { step, record, slots } = records.current
    const n = GLYPHS.findIndex((g) => g.id === record)
    const slot = Math.max(0, slots.indexOf(record))
    const [x, z] = {
      index: [C.INDEX[0] + 0.55, C.INDEX[2] + 0.3], disk: [C.glyphX(n, GLYPHS.length) - 0.3, C.WALL.z + 0.85],
      answer: [C.MEMORY[slot][0], C.KEEPER_HOME[1]],
    }[step] ?? C.KEEPER_HOME
    const p = place.current.position
    const dx = x - p.x
    const dz = z - p.z
    const left = Math.hypot(dx, dz)
    const move = still ? left : Math.min(left, Math.min(dt, 0.05) * 3.1)
    if (left > 0.001) { p.x += (dx / left) * move; p.z += (dz / left) * move }
    const walking = !still && left > 0.03
    const heading = walking ? Math.atan2(dx, dz) : { index: -2.2, disk: 2.9 }[step] ?? 0
    const turn = Math.atan2(Math.sin(heading - place.current.rotation.y), Math.cos(heading - place.current.rotation.y))
    place.current.rotation.y += turn * ease(dt, 12, still)
    if (walking) walk.current += Math.min(dt, 0.05) * 11
    const s = Math.sin(walk.current)
    const torch = { armR: -1.35, armR2: -0.45, spreadR: 0.25 }
    if (walking) pose(joints, { ...torch, torso: 0.18, armL: s * 0.6, legL: -s * 0.65, legL2: 0.25 + Math.max(0, s) * 0.7, legR: s * 0.65, legR2: 0.25 + Math.max(0, -s) * 0.7 }, ease(dt, 20))
    else {
      const reach = { index: { armL: -1.25, armL2: -0.2 }, disk: { armL: -1.7, armL2: -0.25, armR: -1.9 }, memory: { torso: 0.45, head: 0.35, look: Math.sin(clock.elapsedTime * 4) * 0.5 }, plan: { armL: -1.2, armL2: -2.0, spreadL: 0.25, head: -0.15 }, answer: { armL: -0.9, armL2: -0.35, torso: 0.3, head: 0.1 } }[step]
      pose(joints, { ...torch, ...reach }, ease(dt, 9, still))
    }
  })
  return <group ref={place} position={[C.KEEPER_HOME[0], 0, C.KEEPER_HOME[1]]}><Caveman joints={joints} skin={2} hair="grey" fur={2} hold="torch" /></group>
}

// Walks in with a question, waits by the fire, and leaves with a copy of the record.
function User({ records, still, found, compact }) {
  const joints = useJoints()
  const place = useRef()
  const stone = useRef()
  const says = useRef()
  const state = useRef({ u: 0, walk: 0, since: 0, step: '', at: new Vector3(), dir: new Vector3() })
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    const s = state.current
    const r = records.current
    if (s.step !== r.step) { s.step = r.step; s.since = 0 }
    s.since += step
    const done = r.step === 'answer'
    // He shows the answer for a moment, then heads home.
    const goal = r.step === 'idle' || (done && s.since > 2.2 && !still) ? 0 : 1
    const left = goal - s.u
    s.u = still ? goal : s.u + Math.sign(left) * Math.min(Math.abs(left), (step * 2.6) / C.visit.getLength())
    const walking = !still && Math.abs(left) > 0.004
    C.visit.getPointAt(s.u, s.at)
    C.visit.getTangentAt(s.u, s.dir)
    place.current.position.copy(s.at)
    place.current.visible = s.u > 0.01
    // The bubble only shows near the record keeper, so it never slides off a phone screen.
    if (says.current) says.current.style.opacity = s.u > (compact ? 0.93 : 0.72) ? 1 : 0
    const heading = walking ? Math.atan2(s.dir.x * Math.sign(left), s.dir.z * Math.sign(left)) : done ? 0.1 : 1.75
    const turn = Math.atan2(Math.sin(heading - place.current.rotation.y), Math.cos(heading - place.current.rotation.y))
    place.current.rotation.y += turn * ease(dt, 11, still)
    if (walking) s.walk += step * 10
    const k = Math.sin(s.walk)
    const arms = done ? { armL: -1.0, armL2: -0.75, armR: -1.0, armR2: -0.75, spreadL: 0.12, spreadR: -0.12 } : walking ? { armL: k * 0.6, armR: -k * 0.6 } : { armL: -1.1, armL2: -0.7 }
    const legs = walking ? { torso: 0.16, legL: -k * 0.6, legL2: 0.25 + Math.max(0, k) * 0.7, legR: k * 0.6, legR2: 0.25 + Math.max(0, -k) * 0.7 } : {}
    pose(joints, { ...arms, ...legs }, ease(dt, 16, still))
    stone.current.visible = done
    if (done && stone.current.userData.id !== r.record) {
      stone.current.material.map = slabTexture(GLYPHS.find((g) => g.id === r.record))
      stone.current.material.needsUpdate = true
      stone.current.userData.id = r.record
    }
  })
  const glyph = GLYPHS.find((g) => g.id === found.record)
  return (
    <group ref={place}>
      <Caveman joints={joints} skin={1} hair="brown" fur={0} />
      <mesh ref={stone} position={[0, 0.86, 0.42]} castShadow visible={false}><boxGeometry args={[0.44, 0.52, 0.07]} /><meshStandardMaterial roughness={0.95} /></mesh>
      {glyph && found.step !== 'idle' && (
        <Html position={[0, 1.78, 0]} zIndexRange={[7, 6]}>
          <div ref={says} className="user-says" style={{ opacity: 0 }}><Glyph glyph={glyph} className="h-5 w-5" />{found.step === 'answer' ? 'Got it' : `${glyph.name}?`}</div>
        </Html>
      )}
    </group>
  )
}

function CampFire({ still }) {
  const fire = useRef()
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    fire.current.scale.set(1, 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 23) * 0.07, 1)
  })
  return (
    <group position={[-0.3, 0, -0.45]}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Rock key={i} kind={i % 4} m={M.rockDark} position={[Math.cos(i * 0.9) * 0.27, 0.05, Math.sin(i * 0.9) * 0.27]} scale={0.18} />)}
      <group ref={fire} position-y={0.04}><Flame size={0.95} /></group>
      <pointLight position-y={0.6} color="#ff8a30" intensity={2.2} distance={3} decay={1.6} />
    </group>
  )
}

const MAX = 72
const rawShape = lump(0.2, 1, 0.28, 12)
function Stones({ sim, clock, still }) {
  const raw = useRef()
  const slabs = useRef()
  const shown = useRef(new Map())
  const t = useMemo(() => ({ pose: new Object3D(), target: new Vector3(), dir: new Vector3(), side: new Vector3(), turn: new Quaternion(), roll: new Quaternion() }), [])
  useFrame((_, dt) => {
    const { events, queue } = sim.current
    const seen = new Set()
    let nRaw = 0
    let nSlabs = 0
    if (clock.current >= BUILD_SECONDS) {
      for (const e of events) {
        const path = { inbound: C.intake[e.lane][e.app], toQueue: C.toQueue[e.app], toWorker: C.toWorker[e.worker], toStore: C.toStore[e.worker] }[e.stage]
        if (!path && e.stage !== 'queued' && e.stage !== 'working') continue
        seen.add(e.id)
        t.turn.identity()
        if (path) {
          const at = Math.min(e.t, 1)
          path.getPointAt(at, t.target)
          path.getTangentAt(at, t.dir)
          t.turn.setFromAxisAngle(UP, Math.atan2(-t.dir.z, t.dir.x))
          if (e.stage === 'inbound') t.turn.multiply(t.roll.setFromAxisAngle(t.side.set(0, 0, 1), (-at * path.getLength()) / 0.2))
        } else if (e.stage === 'working') t.target.set(C.WORKER_X[e.worker], 0.42, C.WORKER_Z + 0.68)
        else C.pileSlot(queue.indexOf(e), t.target)
        let known = shown.current.get(e.id)
        if (!known) { known = { p: t.target.clone(), q: t.turn.clone() }; shown.current.set(e.id, known) }
        const follow = ease(dt, e.stage === 'queued' || e.stage === 'working' ? 10 : 30, still)
        known.p.lerp(t.target, follow)
        known.q.slerp(t.turn, follow)
        t.pose.position.copy(known.p)
        t.pose.quaternion.copy(known.q)
        t.pose.scale.setScalar(e.stage === 'toStore' ? Math.max(0.01, Math.min(1, (1 - e.t) * 5)) : 1)
        t.pose.updateMatrix()
        if (e.stage === 'inbound') { raw.current.setMatrixAt(nRaw, t.pose.matrix); nRaw += 1 } else { slabs.current.setMatrixAt(nSlabs, t.pose.matrix); nSlabs += 1 }
      }
    }
    for (const id of shown.current.keys()) if (!seen.has(id)) shown.current.delete(id)
    raw.current.count = nRaw
    slabs.current.count = nSlabs
    raw.current.instanceMatrix.needsUpdate = true
    slabs.current.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={raw} args={[rawShape, M.raw, MAX]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={slabs} args={[undefined, M.slab, MAX]} castShadow receiveShadow frustumCulled={false}><boxGeometry args={[0.34, 0.12, 0.42]} /></instancedMesh>
    </>
  )
}

const SHIFT = { left: '-100%', center: '-50%', right: '0' }
const ALIGN = { left: 'right', center: 'center', right: 'left' }
function Label({ at, name, note, side = 'center', show }) {
  return (
    <Html position={at} zIndexRange={[5, 0]}>
      <div className="machine-label" style={{ opacity: show ? 1 : 0, textAlign: ALIGN[side], transform: `translate(${SHIFT[side]}, -50%)` }}>
        {name}{note && <small>{note}</small>}
      </div>
    </Html>
  )
}

// `view` says when a label shows: while saving events, or while finding a record.
const LABELS = [
  { view: 'queue', at: [-4.0, 2.35, -2.4], name: 'Webhooks', note: 'stones arrive', small: { at: [-4.75, 2.65, -2.0], side: 'right' } },
  { view: 'queue', at: [-1.75, 2.75, -2.0], name: 'Load balancer', note: 'Nginx, the chief', small: { at: [-1.75, 3.2, -2.0] } },
  { view: 'queue', at: [-3.1, 0.1, 2.75], name: 'App', note: 'two tents in Docker', small: { at: [-3.2, 1.1, 1.0] } },
  { view: 'queue', at: [-0.95, 0.1, 3.0], name: 'Redis', note: 'stones wait here', small: { at: [-1.05, -0.4, 3.35] } },
  { view: 'queue', at: [1.9, -0.05, 3.1], name: 'Workers', note: 'stone carvers in Docker', small: { at: [2.65, -0.4, 3.35] } },
  { view: 'queue', at: [2.35, 2.75, -1.6], name: 'PostgreSQL', note: 'the cave wall keeps every record' },
  { view: 'queue', at: [5.0, 0.1, 3.0], name: 'AWS', note: 'the land, set up with Terraform', side: 'center', small: { at: [-3.3, 0, 5.7], note: 'set up with Terraform' } },
  { view: 'find', at: [-0.75, 2.3, -1.55], name: 'Index', note: 'says where to look' },
  { view: 'find', at: [0.35, -0.05, 0.0], name: 'Memory', note: 'stones by the fire' },
  { view: 'find', at: [2.3, 2.75, -1.75], name: 'Disk', note: 'the painted wall' },
]

export function Camp({ sim, records, clock, still, compact, view, found }) {
  const [built, setBuilt] = useState(false)
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    clock.current += step
    const now = clock.current
    planLine.opacity = 0.55 * clamp(now / 0.3) * (1 - clamp((now - BUILD_SECONDS + 0.3) / 0.5))
    if (now >= BUILD_SECONDS && !still) { sim.current.advance(step); records.current.advance(step) }
    if (built !== now >= BUILD_SECONDS) setBuilt(now >= BUILD_SECONDS)
  })
  const part = { clock }
  return (
    <group>
      <Part {...part} order={0}><Ground /></Part>
      <Part {...part} order={2} outline={[5.6, 3.4, 1.6]} at={[C.WALL.x, 0, C.WALL.z]}><group position={[-C.WALL.x, 0, -C.WALL.z]}><Cave sim={sim} /></group></Part>
      <Part {...part} order={3}><Rollers path={C.toQueue[0]} count={9} from={0.25} /><Rollers path={C.toQueue[1]} count={5} from={0.35} /><Rollers path={C.trunk} count={15} from={0.05} /></Part>
      {C.TENT_X.map((x, i) => <Part key={x} {...part} order={4 + i} at={[x, 0, C.TENT_Z]} outline={[1.4, 1.5, 1.4]}><Tent /></Part>)}
      <Part {...part} order={5} at={[-4.35, 0, -2.45]} outline={[1.2, 1.8, 1.8]}><group rotation-y={0.55} scale={0.95}><Mammoth still={still} /></group></Part>
      <Part {...part} order={6} at={C.PILE} outline={[1.3, 0.6, 0.9]}>
        {[-0.72, 0.72].map((x, i) => <Rock key={x} kind={i} m={M.rockDark} position={[x * 0.98, 0.15, -0.28]} scale={[0.36, 0.62, 0.42]} />)}
        {[-0.45, 0, 0.45].map((x, i) => <Rock key={x} kind={i + 1} m={M.rock} position={[x, 0.12, -0.42]} scale={[0.5, 0.5, 0.3]} />)}
      </Part>
      <Part {...part} order={7} at={[-4.55, 0, 2.55]} outline={[0.9, 0.8, 0.9]}><SignalFire sim={sim} still={still} /></Part>
      <Part {...part} order={8} at={[-1.95, 0, -2.1]} outline={[0.8, 1.6, 0.8]}>
        <Rock kind={2} m={M.rockDark} position-y={0.2} scale={[1.15, 0.72, 1]} />
        <group position-y={0.44} rotation-y={-0.35} scale={1.1}><Chief sim={sim} still={still} /></group>
      </Part>
      {C.WORKER_X.map((x, i) => <Part key={x} {...part} order={8.4 + i * 0.5} at={[x, 0, C.WORKER_Z]} outline={[0.9, 1.2, 1]}><Worker index={i} sim={sim} still={still} /></Part>)}
      <Part {...part} order={9.5}><IndexStone /><Memory records={records} /><CampFire still={still} /></Part>
      <Part {...part} order={10}><Keeper records={records} still={still} /><User records={records} still={still} found={found} compact={compact} /></Part>
      <Stones sim={sim} clock={clock} still={still} />
      {LABELS.map(({ small, view: when, ...l }) => <Label key={l.name} {...l} {...(compact && when === 'queue' ? { note: null, ...small } : null)} show={built && when === view} />)}
    </group>
  )
}
