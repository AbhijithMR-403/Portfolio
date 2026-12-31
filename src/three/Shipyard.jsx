/* eslint-disable react/no-unknown-property */
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, RoundedBox } from '@react-three/drei'
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, EdgesGeometry, Float32BufferAttribute,
  LineBasicMaterial, Matrix4, MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, Vector3,
} from 'three'
import * as Y from './yardLayout'

const mat = (color, roughness = 0.8, extra) => new MeshStandardMaterial({ color, roughness, ...extra })
const M = {
  sand: mat('#d9b98c', 0.95), laterite: mat('#a4492c', 0.95), stone: mat('#6d3524', 0.95),
  water: mat('#2f7f7b', 0.12, { metalness: 0.1 }),
  wood: mat('#7b4a28'), darkWood: mat('#4d2d1b'), log: mat('#8a5631', 0.9), plank: mat('#e2a35c', 0.65),
  tile: mat('#c2532e', 0.8), mill: mat('#23605f', 0.7), steel: mat('#c9ced0', 0.3, { metalness: 0.9 }),
  brass: mat('#d8a033', 0.25, { metalness: 0.9 }), alert: mat('#e0261b', 0.6, { side: DoubleSide }),
  skinA: mat('#7d4a2d', 0.7), skinB: mat('#96603c', 0.7), skinC: mat('#6b3d25', 0.7),
  grey: mat('#e9e6df', 0.9), black: mat('#231c18', 0.85), cloth: mat('#f6f1e6', 0.9), gold: mat('#cf9a35', 0.7), check: mat('#c0392b', 0.9),
  leaf: mat('#3f7f3a', 0.75, { side: DoubleSide }), trunk: mat('#94755a', 0.95), sail: mat('#f4ead4', 0.9, { side: DoubleSide }),
  hull: new MeshStandardMaterial({ roughness: 0.62, vertexColors: true, side: DoubleSide }),
}
const planLine = new LineBasicMaterial({ color: '#16211d', transparent: true, opacity: 0 })

const UP = new Vector3(0, 1, 0)
export const BUILD_SECONDS = 2.4
const PLAN_SECONDS = 0.45
const PARTS = 11
const clamp = (v) => Math.min(1, Math.max(0, v))
const easeOut = (t) => 1 - Math.pow(1 - t, 4)

function Part({ order, clock, at = [0, 0, 0], outline, lift = 0, children }) {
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
      {lines && <lineSegments geometry={lines} material={planLine} position-y={lift} />}
      <group ref={solid}>{children}</group>
    </group>
  )
}

const Box = ({ size, m, ...rest }) => <mesh material={m} castShadow receiveShadow {...rest}><boxGeometry args={size} /></mesh>
const Pole = ({ r = 0.05, r2 = r, h, m = M.wood, ...rest }) => <mesh material={m} castShadow receiveShadow {...rest}><cylinderGeometry args={[r, r2, h, 14]} /></mesh>

// Log rollers laid on the ground, the old way to move heavy timber.
function Rollers({ path, count }) {
  const poses = useMemo(() => Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count
    const d = path.getTangentAt(t)
    return { p: path.getPointAt(t), yaw: Math.atan2(-d.z, d.x) }
  }), [path, count])
  return poses.map(({ p, yaw }, i) => (
    <group key={i} position={[p.x, 0, p.z]} rotation-y={yaw}>
      <mesh position-y={p.y - 0.21} rotation-x={Math.PI / 2} material={i % 3 ? M.wood : M.log} castShadow receiveShadow><cylinderGeometry args={[0.075, 0.075, 0.52, 12]} /></mesh>
      {p.y > 0.4 && [-0.17, 0.17].map((z) => <Box key={z} size={[0.07, p.y - 0.24, 0.07]} m={M.darkWood} position={[0, (p.y - 0.24) / 2, z]} />)}
    </group>
  ))
}

// A carved wooden figure. Arms are groups so the scene can pose them.
function Man({ skin, old, wrap, arms, head, tool }) {
  const hair = old ? M.grey : M.black
  return (
    <group>
      {[-0.09, 0.09].map((x) => <mesh key={x} position={[x, 0.05, 0.05]} material={skin} castShadow><capsuleGeometry args={[0.055, 0.09, 4, 10]} /></mesh>)}
      <mesh position-y={0.36} material={M.cloth} castShadow><cylinderGeometry args={[0.19, 0.25, 0.52, 20]} /></mesh>
      <mesh position-y={0.13} material={M.gold}><cylinderGeometry args={[0.247, 0.253, 0.05, 20]} /></mesh>
      <mesh position-y={0.6} material={M.cloth} castShadow><cylinderGeometry args={[0.215, 0.215, 0.08, 20]} /></mesh>
      <mesh position-y={0.78} scale={[1, 1, 0.78]} material={skin} castShadow><capsuleGeometry args={[0.2, 0.2, 8, 20]} /></mesh>
      <group ref={head} position-y={1.2}>
        <mesh material={skin} castShadow><sphereGeometry args={[0.2, 24, 18]} /></mesh>
        <mesh position={[0, 0.0, 0.2]} material={skin}><sphereGeometry args={[0.042, 10, 8]} /></mesh>
        {[-0.075, 0.075].map((x) => <mesh key={x} position={[x, 0.045, 0.18]} material={M.black}><sphereGeometry args={[0.022, 8, 8]} /></mesh>)}
        {[-0.05, 0.05].map((x) => <mesh key={x} position={[x, -0.055, 0.185]} rotation-z={Math.PI / 2 + x * 5} material={hair}><capsuleGeometry args={[0.024, 0.07, 4, 8]} /></mesh>)}
        <mesh position={[0, 0.02, -0.035]} material={hair} castShadow><sphereGeometry args={[0.212, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} /></mesh>
        {old && <mesh position={[0, -0.14, 0.09]} scale={[1, 1.15, 0.8]} material={hair}><sphereGeometry args={[0.12, 14, 12]} /></mesh>}
        {wrap && (
          <>
            <mesh position-y={0.09} rotation-x={Math.PI / 2 - 0.12} material={wrap} castShadow><torusGeometry args={[0.185, 0.055, 10, 28]} /></mesh>
            <mesh position={[0.08, 0.17, 0.13]} rotation-z={0.6} material={wrap}><capsuleGeometry args={[0.05, 0.08, 4, 8]} /></mesh>
          </>
        )}
      </group>
      {[-1, 1].map((s, i) => (
        <group key={s} ref={arms?.[i]} position={[s * 0.24, 0.96, 0]}>
          <mesh position-y={-0.2} material={skin} castShadow><capsuleGeometry args={[0.062, 0.32, 6, 12]} /></mesh>
          {tool && s === 1 && (
            <group position={[0, -0.42, 0.02]}>
              <Pole r={0.022} h={0.4} rotation-x={Math.PI / 2} position-z={0.12} />
              <Box size={[0.13, 0.22, 0.13]} m={M.darkWood} position-z={0.32} />
            </group>
          )}
        </group>
      ))}
    </group>
  )
}

function Foreman({ sim, still }) {
  const left = useRef()
  const right = useRef()
  const head = useRef()
  const body = useRef()
  const aim = useRef(0)
  useFrame((_, dt) => {
    // Points the next log to its sawmill.
    let next = null
    for (const e of sim.current.events) if (e.stage === 'inbound' && e.t < 0.62 && (!next || e.t > next.t)) next = e
    const goal = next ? (next.app ? 1 : -1) : 0
    aim.current += (goal - aim.current) * (still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 9))
    const a = aim.current
    left.current.rotation.set(-1.35 * clamp(-a) - 0.1, 0, -0.15 - 0.5 * clamp(-a))
    right.current.rotation.set(-1.35 * clamp(a) - 0.1, 0, 0.15 + 0.5 * clamp(a))
    head.current.rotation.y = a * 0.35
    body.current.rotation.y = a * 0.15
  })
  return <group ref={body}><Man skin={M.skinB} old arms={[left, right]} head={head} /></group>
}

const LOOKS = [{ skin: M.skinA, old: true, wrap: M.check }, { skin: M.skinC, old: false, wrap: M.cloth }, { skin: M.skinB, old: true, wrap: M.gold }]
function Carpenter({ index, sim, still }) {
  const body = useRef()
  const left = useRef()
  const right = useRef()
  const head = useRef()
  const rest = useRef(0)
  const beat = useRef(index * 1.7)
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    const { workers, events, health } = sim.current
    const goal = workers[index].running ? 0 : 1
    rest.current += (goal - rest.current) * (still ? 1 : 1 - Math.exp(-step * 6))
    const r = rest.current
    const busy = events.some((e) => e.worker === index && e.stage === 'working')
    if (!still && busy) beat.current += step * (health === 'recovering' ? 15 : 10)
    // Slow lift, quick strike.
    const phase = (beat.current % (Math.PI * 2)) / (Math.PI * 2)
    const swing = phase < 0.65 ? Math.sin((phase / 0.65) * (Math.PI / 2)) : 1 - Math.pow((phase - 0.65) / 0.35, 2)
    // Resting: he sits on the front edge of his crate, head down.
    body.current.position.set(0, -0.3 * r, 0.12 * r)
    body.current.rotation.set(0.12 * r, (1 - r) * 0.95 + r * -0.2, 0)
    right.current.rotation.x = (1 - r) * (-0.75 - swing * 1.35) + r * -0.5
    left.current.rotation.x = (1 - r) * -0.95 + r * -0.5
    head.current.rotation.x = (1 - r) * 0.18 + r * 0.4
  })
  return <group ref={body}><Man {...LOOKS[index]} arms={[left, right]} head={head} tool /></group>
}

function Crate({ size: [w, h, d] }) {
  return (
    <group>
      <Box size={[w - 0.06, h - 0.04, d - 0.06]} m={M.mill} />
      {[-1, 1].flatMap((s) => [-1, 0, 1].map((x) => <Box key={`${s}${x}`} size={[0.09, h, 0.04]} m={M.mill} position={[x * (w / 2 - 0.05), 0, s * (d / 2 - 0.01)]} />))}
      {[-1, 1].map((y) => <Box key={y} size={[w, 0.06, d]} m={M.wood} position-y={y * (h / 2 - 0.02)} />)}
    </group>
  )
}

function Mill({ still }) {
  const blade = useRef()
  useFrame((_, dt) => { if (!still) blade.current.rotation.x += Math.min(dt, 0.05) * 9 })
  const slope = 0.5
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box size={[0.07, 0.95, 1.25]} m={M.mill} position={[s * 0.56, 0.52, 0]} />
          {Array.from({ length: 6 }, (_, i) => <Box key={i} size={[0.05, 0.95, 0.09]} m={M.mill} position={[s * 0.61, 0.52, -0.52 + i * 0.208]} />)}
          <group position={[s * 0.36, 1.2, 0]} rotation-z={-s * slope}>
            <Box size={[0.92, 0.06, 1.6]} m={M.tile} />
            {Array.from({ length: 8 }, (_, i) => (
              <mesh key={i} position={[0, 0.045, -0.7 + i * 0.2]} rotation-z={Math.PI / 2} material={M.tile} castShadow><cylinderGeometry args={[0.055, 0.055, 0.92, 8]} /></mesh>
            ))}
          </group>
        </group>
      ))}
      <mesh position-y={1.44} rotation-x={Math.PI / 2} material={M.laterite} castShadow><cylinderGeometry args={[0.075, 0.075, 1.64, 10]} /></mesh>
      <Box size={[1.2, 0.08, 0.08]} m={M.wood} position={[0, 0.96, 0.6]} />
      <group ref={blade} position={[0, 0.62, 0.5]}>
        <mesh rotation-z={Math.PI / 2} material={M.steel} castShadow><cylinderGeometry args={[0.3, 0.3, 0.025, 28]} /></mesh>
        {Array.from({ length: 10 }, (_, i) => <group key={i} rotation-x={(i * Math.PI) / 5}><mesh position-y={0.31} material={M.steel}><boxGeometry args={[0.025, 0.07, 0.07]} /></mesh></group>)}
      </group>
    </group>
  )
}

function Rack({ sim, still }) {
  const bell = useRef()
  const flag = useRef()
  const up = useRef(0)
  useFrame(({ clock }, dt) => {
    const alert = sim.current.health === 'alert'
    up.current += ((alert ? 1 : 0) - up.current) * (still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 7))
    bell.current.rotation.z = still ? 0 : Math.sin(clock.elapsedTime * 13) * 0.55 * up.current
    flag.current.position.y = 1.35 + up.current * 0.95
    flag.current.scale.setScalar(Math.max(0.001, up.current))
  })
  return (
    <group>
      {[-0.42, 0.42].map((x) => <Box key={x} size={[0.12, 0.14, 0.9]} m={M.darkWood} position={[x, 0.1, 0]} />)}
      {[-0.42, 0.42].flatMap((x) => [-0.4, 0.4].map((z) => <Pole key={`${x}${z}`} r={0.04} h={2.1} position={[x, 1.05, z]} />))}
      <group position={[-0.95, 0, -0.55]}>
        <Pole r={0.05} r2={0.065} h={2.5} position-y={1.25} />
        <Box size={[0.6, 0.07, 0.07]} m={M.wood} position={[0.22, 1.95, 0]} />
        <group ref={bell} position={[0.42, 1.91, 0]}>
          <mesh position-y={-0.17} material={M.brass} castShadow><cylinderGeometry args={[0.07, 0.17, 0.26, 24]} /></mesh>
          <mesh position-y={-0.32} material={M.darkWood}><sphereGeometry args={[0.045, 12, 10]} /></mesh>
        </group>
        <mesh ref={flag} position={[-0.32, 1.35, 0]} material={M.alert} castShadow><boxGeometry args={[0.6, 0.36, 0.025]} /></mesh>
      </group>
    </group>
  )
}

const STRAKES = 9
const LENGTHS = 12
const PLANKS = STRAKES * LENGTHS
const START_PLANKS = 60
const FINISHED_FOR = 26

// Every hull plank in one geometry, in building order, so the visible count is just a draw range.
function hullGeometry() {
  const position = []
  const color = []
  const p = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const base = new Color('#c67f42')
  const shade = new Color()
  const steps = 4
  for (let row = 0; row < STRAKES; row += 1) {
    for (let k = 0; k < LENGTHS; k += 1) {
      const from = -0.985 + (k / LENGTHS) * 1.97
      const to = from + (1.97 / LENGTHS) * 0.985
      const v0 = 0.02 + (row / STRAKES) * 0.98
      const v1 = v0 + (0.98 / STRAKES) * 0.93
      shade.copy(base).offsetHSL(0, 0, ((((row * 7 + k * 13) % 9) / 9) - 0.5) * 0.11)
      for (const side of [1, -1]) {
        for (let s = 0; s < steps; s += 1) {
          const a = from + ((to - from) * s) / steps
          const b = from + ((to - from) * (s + 1)) / steps
          Y.hull(a, v0, side, p[0]); Y.hull(b, v0, side, p[1]); Y.hull(b, v1, side, p[2]); Y.hull(a, v1, side, p[3])
          const order = side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
          order.forEach((i) => { position.push(p[i].x, p[i].y, p[i].z); color.push(shade.r, shade.g, shade.b) })
        }
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('color', new Float32BufferAttribute(color, 3))
  g.computeVertexNormals()
  return { geometry: g, perPlank: 2 * steps * 6 }
}

function sailGeometry() {
  // Lateen sail: a full triangle that bellies out.
  const g = new PlaneGeometry(1, 1, 14, 14)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i += 1) {
    const x = a.getX(i) + 0.5
    const y = a.getY(i) + 0.5
    const w = x * (1 - y)
    a.setXYZ(i, w * 2.3, y * 2.9 + w * 0.15, Math.sin(Math.PI * w) * Math.sin(Math.PI * Math.min(1, y + 0.12)) * 0.5)
  }
  g.computeVertexNormals()
  return g
}

function Ship({ sim, still }) {
  const planks = useRef()
  const sails = useRef()
  const shown = useRef(START_PLANKS)
  const raised = useRef(0)
  const { geometry, perPlank } = useMemo(hullGeometry, [])
  const sail = useMemo(sailGeometry, [])
  const ribs = useMemo(() => Array.from({ length: 11 }, (_, i) => {
    const u = -0.88 + i * 0.176
    const out = new Vector3()
    const points = []
    for (let j = 0; j <= 9; j += 1) points.push(Y.hull(u, 1.06 - j / 9, -1, out).clone().multiply(new Vector3(1, 1, 0.95)))
    for (let j = 1; j <= 9; j += 1) points.push(Y.hull(u, 0.06 + j / 9, 1, out).clone().multiply(new Vector3(1, 1, 0.95)))
    return new CatmullRomCurve3(points)
  }), [])
  const rails = useMemo(() => [1, -1].map((s) => new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => Y.hull(-0.99 + (i / 24) * 1.98, 1.01, s, new Vector3())))), [])
  const keel = useMemo(() => new CatmullRomCurve3([
    ...Array.from({ length: 6 }, (_, i) => Y.hull(-1, 1.05 - i * 0.2, 1, new Vector3())),
    ...Array.from({ length: 13 }, (_, i) => Y.hull(-0.9 + i * 0.15, 0, 1, new Vector3())),
    ...Array.from({ length: 7 }, (_, i) => Y.hull(1, 0.05 + i * 0.19, 1, new Vector3())),
  ]), [])
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    const span = PLANKS - START_PLANKS
    const n = sim.current.counts().stored % (span + FINISHED_FOR)
    const goal = START_PLANKS + Math.min(n, span)
    // A finished ship makes way for the next one, so its planks clear quickly instead of vanishing.
    shown.current = still || goal >= shown.current ? goal : Math.max(goal, shown.current - step * 60)
    planks.current.geometry.setDrawRange(0, Math.round(shown.current) * perPlank)
    raised.current += ((n >= span ? 1 : 0) - raised.current) * (still ? 1 : 1 - Math.exp(-step * 2.2))
    sails.current.visible = raised.current > 0.03
    sails.current.children.forEach((s) => { s.scale.set(1, Math.max(0.03, raised.current), Math.max(0.1, raised.current)) })
  })
  return (
    <group>
      <mesh ref={planks} geometry={geometry} material={M.hull} castShadow receiveShadow frustumCulled={false} />
      {ribs.map((c, i) => <mesh key={i} material={M.wood} castShadow><tubeGeometry args={[c, 30, 0.045, 6]} /></mesh>)}
      {rails.map((c, i) => <mesh key={i} material={M.darkWood} castShadow><tubeGeometry args={[c, 40, 0.05, 8]} /></mesh>)}
      <mesh material={M.darkWood} castShadow><tubeGeometry args={[keel, 60, 0.085, 8]} /></mesh>
      {[[-0.95, 3.5], [0.95, 4.1]].map(([x, h]) => <Pole key={x} r={0.055} r2={0.085} h={h} m={M.wood} position={[x, h / 2 + 0.1, 0]} rotation-z={-0.05} />)}
      <group ref={sails}>
        <mesh geometry={sail} material={M.sail} position={[-0.95, 1.55, 0.12]} scale={[0.8, 0.03, 0.1]} castShadow />
        <mesh geometry={sail} material={M.sail} position={[1.0, 1.6, 0.12]} castShadow />
      </group>
      {[-1.6, 0, 1.6].map((x) => <Box key={x} size={[0.3, 0.34, 1.3]} m={M.darkWood} position={[x, -0.14, 0]} />)}
    </group>
  )
}

function leafGeometry() {
  const g = new PlaneGeometry(0.42, 1.7, 2, 10)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i += 1) {
    const t = a.getY(i) / 1.7 + 0.5
    const side = a.getX(i) / 0.21
    const width = 0.24 * Math.pow(Math.sin(Math.PI * Math.min(0.98, t * 0.9 + 0.08)), 0.7)
    a.setXYZ(i, side * width, 0.35 * Math.sin(t * 1.9) - t * t * 0.75 - Math.abs(side) * 0.09, t * 1.5)
  }
  g.computeVertexNormals()
  return g
}

function Palm({ height, lean }) {
  const crown = useRef()
  const leaf = useMemo(leafGeometry, [])
  const trunk = useMemo(() => new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(lean * 0.25, height * 0.4, 0), new Vector3(lean, height, 0)]), [height, lean])
  useFrame(({ clock }) => { crown.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + height) * 0.035 })
  return (
    <group>
      <mesh material={M.trunk} castShadow><tubeGeometry args={[trunk, 20, 0.1, 10]} /></mesh>
      <group ref={crown} position={[lean, height, 0]}>
        {Array.from({ length: 10 }, (_, i) => <mesh key={i} geometry={leaf} material={M.leaf} rotation-y={(i / 10) * Math.PI * 2} position-y={(i % 2) * 0.07} castShadow />)}
        {[0, 2.1, 4.2].map((a) => <mesh key={a} position={[Math.cos(a) * 0.15, -0.1, Math.sin(a) * 0.15]} material={M.tile} castShadow><sphereGeometry args={[0.11, 12, 10]} /></mesh>)}
      </group>
    </group>
  )
}

const MAX = 72
function Timber({ sim, clock, still }) {
  const logs = useRef()
  const boards = useRef()
  const shown = useRef(new Map())
  const t = useMemo(() => ({ pose: new Object3D(), target: new Vector3(), dir: new Vector3(), side: new Vector3(), up: new Vector3(), basis: new Matrix4(), turn: new Quaternion() }), [])
  useFrame((_, dt) => {
    const { events, queue } = sim.current
    const seen = new Set()
    let nLogs = 0
    let nBoards = 0
    if (clock.current >= BUILD_SECONDS) {
      for (const e of events) {
        const path = { inbound: Y.intake[e.lane][e.app], toQueue: Y.toQueue[e.app], toWorker: Y.toWorker[e.worker], toStore: Y.toStore[e.worker] }[e.stage]
        if (!path && e.stage !== 'queued' && e.stage !== 'working') continue
        seen.add(e.id)
        if (e.stage === 'toStore') { path.getPointAt(Math.min(e.t, 1), t.target); t.dir.set(1, 0, 0) }
        else if (path) { path.getPointAt(Math.min(e.t, 1), t.target); path.getTangentAt(Math.min(e.t, 1), t.dir) }
        else if (e.stage === 'working') { t.target.set(Y.WORKER_X[e.worker], 0.55, 0.5); t.dir.set(1, 0, 0) }
        else { Y.stackSlot(queue.indexOf(e), t.target); t.dir.set(1, 0, 0) }
        t.side.crossVectors(t.dir, UP).normalize()
        t.up.crossVectors(t.side, t.dir)
        t.turn.setFromRotationMatrix(t.basis.makeBasis(t.dir, t.up, t.side.negate().negate()))
        let known = shown.current.get(e.id)
        if (!known) { known = { p: t.target.clone(), q: t.turn.clone() }; shown.current.set(e.id, known) }
        const rate = e.stage === 'queued' || e.stage === 'working' ? 10 : 30
        const follow = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * rate)
        known.p.lerp(t.target, follow)
        known.q.slerp(t.turn, follow)
        t.pose.position.copy(known.p)
        t.pose.quaternion.copy(known.q)
        t.pose.updateMatrix()
        if (e.stage === 'inbound') { logs.current.setMatrixAt(nLogs, t.pose.matrix); nLogs += 1 }
        else { boards.current.setMatrixAt(nBoards, t.pose.matrix); nBoards += 1 }
      }
    }
    for (const id of shown.current.keys()) if (!seen.has(id)) shown.current.delete(id)
    logs.current.count = nLogs
    boards.current.count = nBoards
    logs.current.instanceMatrix.needsUpdate = true
    boards.current.instanceMatrix.needsUpdate = true
  })
  const log = useMemo(() => new CylinderGeometry(0.14, 0.155, 0.72, 16).rotateZ(Math.PI / 2), [])
  return (
    <>
      <instancedMesh ref={logs} args={[log, undefined, MAX]} material={[M.log, M.plank, M.plank]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={boards} args={[undefined, undefined, MAX]} material={M.plank} castShadow receiveShadow frustumCulled={false}><boxGeometry args={[0.92, 0.085, 0.27]} /></instancedMesh>
    </>
  )
}

function Label({ at, name, note, side = 'right', show }) {
  return (
    <Html position={at} zIndexRange={[5, 0]}>
      <div className="machine-label" style={{ opacity: show ? 1 : 0, textAlign: ALIGN[side], transform: `translate(${SHIFT[side]}, -50%)` }}>
        {name}{note && <small>{note}</small>}
      </div>
    </Html>
  )
}

// `small` moves a label on phones.
const LABELS = [
  { at: [-5.0, 1.3, -3.6], name: 'Webhooks', note: 'timber arrives' },
  { at: [-1.95, 2.95, -1.95], name: 'Load balancer', note: 'Nginx, the foreman', side: 'center', small: { at: [-2.1, 3.3, -1.95] } },
  { at: [-4.6, 0, 2.75], name: 'App', note: 'two sawmills in Docker' },
  { at: [-1.35, 0, 3.55], name: 'Redis', note: 'planks wait here', side: 'center' },
  { at: [1.3, 0, 3.1], name: 'Workers', note: 'carpenters in Docker' },
  { at: [0.4, 4.6, -1.75], name: 'PostgreSQL', note: 'the ship keeps every plank', side: 'left' },
  { at: [4.9, -1.75, 3.3], name: 'AWS', note: 'the yard, set up with Terraform', side: 'left', small: { at: [4.6, -1.6, 3.3], note: 'set up with Terraform' } },
]
const SHIFT = { left: '-100%', center: '-50%', right: '0' }
const ALIGN = { left: 'right', center: 'center', right: 'left' }

export function Shipyard({ sim, clock, still, compact }) {
  const [built, setBuilt] = useState(false)
  useFrame((_, dt) => {
    clock.current += Math.min(dt, 0.05)
    const now = clock.current
    planLine.opacity = 0.55 * clamp(now / 0.3) * (1 - clamp((now - BUILD_SECONDS + 0.3) / 0.5))
    if (now >= BUILD_SECONDS && !still) sim.current.advance(Math.min(dt, 0.05))
    if (built !== now >= BUILD_SECONDS) setBuilt(now >= BUILD_SECONDS)
  })
  const part = { clock }
  return (
    <group>
      <Part {...part} order={0} at={[0, -0.25, 0]} outline={[10.4, 0.5, 6.6]}>
        <RoundedBox args={[10.4, 0.5, 6.6]} radius={0.12} smoothness={3} material={M.sand} castShadow receiveShadow />
        <RoundedBox args={[10.3, 0.42, 6.5]} radius={0.1} position-y={-0.38} material={M.laterite} castShadow />
        <Box size={[10.42, 0.5, 1.5]} m={M.water} position={[0, -0.28, -3.75]} />
      </Part>
      <Part {...part} order={2} at={Y.SHIP} outline={[6, 1.9, 2]} lift={0.9}><Ship sim={sim} still={still} /></Part>
      <Part {...part} order={3}>
        <Rollers path={Y.trunk} count={16} />{Y.spurs.map((p, i) => <Rollers key={i} path={p} count={5} />)}
        <Rollers path={Y.millOut} count={10} /><Rollers path={Y.millOutB} count={5} />
      </Part>
      {Y.MILL_X.map((x, i) => <Part key={x} {...part} order={4 + i} at={[x, 0, Y.MILL_Z]} outline={[1.25, 1.4, 1.3]} lift={0.7}><Mill still={still} /></Part>)}
      <Part {...part} order={6} at={Y.STACK} outline={[1, 2.1, 0.9]} lift={1.05}><Rack sim={sim} still={still} /></Part>
      <Part {...part} order={7}>{Y.slides.map((p, i) => <Rollers key={i} path={p} count={6} />)}{Y.branches.map((p, i) => <Rollers key={i} path={p} count={5} />)}</Part>
      <Part {...part} order={8} at={[-2.35, 0.27, -1.95]} outline={[0.72, 0.55, 0.62]}>
        <Crate size={[0.74, 0.55, 0.64]} /><group position-y={0.275} rotation-y={-0.75}><Foreman sim={sim} still={still} /></group>
      </Part>
      {Y.WORKER_X.map((x, i) => (
        <Part key={x} {...part} order={8.6 + i * 0.6} at={[x, 0.2, Y.WORKER_Z - 0.1]} outline={[0.9, 0.4, 0.6]}>
          <Crate size={[0.95, 0.4, 0.66]} />
          <group position-y={0.2}><Carpenter index={i} sim={sim} still={still} /></group>
          <Box size={[1.05, 0.07, 0.34]} m={M.wood} position={[0, 0.25, 0.6]} />
          {[-0.4, 0.4].map((dx) => <Box key={dx} size={[0.08, 0.4, 0.26]} m={M.darkWood} position={[dx, 0.02, 0.6]} />)}
        </Part>
      ))}
      <Part {...part} order={10} at={[4.65, 0, -2.4]}><Palm height={3.7} lean={0.45} /></Part>
      <Timber sim={sim} clock={clock} still={still} />
      {LABELS.map(({ small, ...l }) => <Label key={l.name} {...l} {...(compact ? { note: null, ...small } : null)} show={built} />)}
    </group>
  )
}
