/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, CatmullRomCurve3, Color, MeshStandardMaterial, Object3D, SRGBColorSpace, Vector3 } from 'three'
import { Mammoth, Rock, Tent } from './Camp'
import { PLACES } from './campLayout'
import { M, paint, PAINT, speckle } from './shared'
import { Caveman, Flame } from './Caveman'
import { lump, pose, SLEEP, useJoints } from './figure'
import { GLYPHS } from '../lib/glyphs'

// Three places outside the camp. Each is drawn only while the walk is near it.
function Near({ walk, from, to, at, children }) {
  const group = useRef()
  useFrame(() => { group.current.visible = walk.current > from && walk.current < to })
  return <group ref={group} position={at} visible={false}>{children}</group>
}

const Dirt = ({ at = [0, 0], size }) => <mesh position={[at[0], 0.008, at[1]]} rotation-x={-Math.PI / 2} scale={[size[0], size[1], 1]} material={M.path} receiveShadow><circleGeometry args={[1, 15]} /></mesh>

function Fire({ at, size = 1, still }) {
  const flame = useRef()
  useFrame(({ clock }) => { if (!still) flame.current.scale.y = 1 + Math.sin(clock.elapsedTime * 13 + at[0]) * 0.14 + Math.sin(clock.elapsedTime * 23) * 0.07 })
  return (
    <group position={at} scale={size}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Rock key={i} kind={i % 4} m={M.rockDark} position={[Math.cos(i * 0.9) * 0.27, 0.05, Math.sin(i * 0.9) * 0.27]} scale={0.18} />)}
      <group ref={flame} position-y={0.04}><Flame size={1.05} /></group>
    </group>
  )
}

// CTPaste: whatever one man paints appears on the other man's stone a moment later.
const glow = new MeshStandardMaterial({ color: '#ffb347', emissive: '#ff7a1a', emissiveIntensity: 2.2 })
const CELL = 2.4 // seconds per painting
const DRAWINGS = ['deer', 'fish', 'bison', 'sun'].map((id) => GLYPHS.find((g) => g.id === id))
const ROUND = CELL * DRAWINGS.length + 2.5
function board() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 384, height: 384 })
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { ctx: canvas.getContext('2d'), texture, last: -1 }
}
function draw({ ctx, texture }, t) {
  ctx.fillStyle = '#e0cba6'
  ctx.fillRect(0, 0, 384, 384)
  speckle(ctx, 384, 384, 26)
  DRAWINGS.forEach((g, i) => {
    const done = Math.min(1, Math.max(0, (t - i * CELL) / 1.5))
    if (!done) return
    const x = (i % 2) * 184 + 14
    const y = Math.floor(i / 2) * 184 + 14
    ctx.save()
    ctx.beginPath()
    ctx.rect(x - 8, y - 8, 188 * done, 188)
    ctx.clip()
    paint(ctx, g, x, y, 172, PAINT[g.paint])
    ctx.restore()
  })
  texture.needsUpdate = true
}
function Painter({ side, clockRef, still, skin, hair, fur }) {
  const joints = useJoints()
  useFrame((_, dt) => {
    const t = clockRef.current
    const i = Math.floor(t / CELL)
    const painting = i < DRAWINGS.length && i % 2 === (side < 0 ? 0 : 1) && t % CELL < 1.7
    const wave = Math.sin(t * 9)
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 9)
    const arm = side < 0 ? { armL: -1.75 + wave * 0.16, armL2: -0.25, spreadL: wave * 0.1 } : { armR: -1.75 + wave * 0.16, armR2: -0.25, spreadR: wave * 0.1 }
    pose(joints, painting ? { ...arm, torso: 0.08 } : { torso: 0.05, head: 0.1, look: side * -0.15 }, k)
  })
  return <group position={[side * 1.95, 0, 0.2]} rotation-y={side * -1.05} scale={1.12}><Caveman joints={joints} skin={skin} hair={hair} fur={fur} /></group>
}
function Share({ walk, still }) {
  const t = useRef(still ? CELL * 4 + 1 : 0)
  const boards = useMemo(() => [board(), board()], [])
  const sparks = useRef()
  const arc = useMemo(() => new CatmullRomCurve3([[-0.95, 1.5, 0], [-0.5, 2.0, 0], [0.5, 2.0, 0], [0.95, 1.5, 0]].map((p) => new Vector3(...p))), [])
  useEffect(() => { boards.forEach((b) => draw(b, still ? 99 : 0)) }, [boards, still])
  useFrame((_, dt) => {
    if (still || walk.current < 2.05 || walk.current > 3.95) return
    t.current = (t.current + Math.min(dt, 0.05)) % ROUND
    const i = Math.floor(t.current / CELL)
    const author = i % 2
    boards.forEach((b, side) => {
      // The copy arrives a third of a second later.
      const own = i >= DRAWINGS.length || side === author ? t.current : Math.max(i * CELL, t.current - 0.35)
      if (Math.abs(own - b.last) > 0.001) { b.last = own; draw(b, own) }
    })
    const sending = i < DRAWINGS.length && t.current % CELL < 1.85
    sparks.current.visible = sending
    sparks.current.children.forEach((s, n) => {
      const u = (t.current * 1.3 + n / 4) % 1
      arc.getPoint(author ? 1 - u : u, s.position)
      s.scale.setScalar(Math.sin(u * Math.PI))
    })
  })
  return (
    <Near walk={walk} from={2.05} to={3.95} at={PLACES.share}>
      <Dirt size={[3.4, 1.7]} />
      {boards.map((b, i) => {
        const side = i ? 1 : -1
        return (
          <group key={side} position={[side * 0.95, 0, 0]} rotation={[-0.1, side * -0.08, 0]}>
            <mesh position-y={0.82} material={M.rockWarm} castShadow receiveShadow><boxGeometry args={[1.42, 1.5, 0.2]} /></mesh>
            <mesh position={[0, 0.84, 0.105]} receiveShadow><planeGeometry args={[1.26, 1.32]} /><meshStandardMaterial map={b.texture} roughness={0.95} /></mesh>
            <Rock kind={i} m={M.rockDark} position={[side * 0.6, 0.1, 0.1]} scale={[0.5, 0.35, 0.5]} />
          </group>
        )
      })}
      <Painter side={-1} clockRef={t} still={still} skin={0} hair="dark" fur={2} />
      <Painter side={1} clockRef={t} still={still} skin={1} hair="brown" fur={1} />
      <Fire at={[-1.9, 0, 1.25]} still={still} />
      <Fire at={[1.9, 0, 1.25]} still={still} />
      <group ref={sparks} visible={still}>{[0, 1, 2, 3].map((n) => <mesh key={n} material={glow} position={arc.getPoint((n + 0.5) / 4)}><icosahedronGeometry args={[0.055, 0]} /></mesh>)}</group>
    </Near>
  )
}

// NaviGo: five stops, and every route between the two flags is walked in turn.
const NODES = [[-3.0, 0.9], [-1.1, -1.2], [-0.7, 1.5], [1.1, -0.35], [3.0, 0.8]]
const EDGES = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [2, 4]]
const ROUTES = [[0, 1, 3, 4], [0, 2, 3, 4], [0, 2, 4]]
const edgePath = ([a, b]) => {
  const [p, q] = [NODES[a], NODES[b]]
  const bend = 0.12 * (a % 2 ? -1 : 1)
  return new CatmullRomCurve3([new Vector3(p[0], 0.02, p[1]), new Vector3((p[0] + q[0]) / 2 + (q[1] - p[1]) * bend, 0.02, (p[1] + q[1]) / 2 - (q[0] - p[0]) * bend), new Vector3(q[0], 0.02, q[1])])
}
const PATHS = EDGES.map(edgePath)
const PEBBLES = PATHS.flatMap((path, edge) => {
  const n = Math.round(path.getLength() / 0.24)
  return Array.from({ length: n - 1 }, (_, i) => ({ edge, at: path.getPointAt((i + 1) / n) }))
})
const pebble = lump(0.085, 0, 0.3, 5)
const LIT = new Color('#ff7a2a')
const PLAIN = new Color('#cdb78f')
function Trail({ walk, still }) {
  const stones = useRef()
  const beast = useRef()
  const s = useRef({ route: -1, leg: 0, u: 0, rest: 0 })
  const tmp = useMemo(() => ({ o: new Object3D(), p: new Vector3(), d: new Vector3() }), [])
  const show = (route) => {
    const on = new Set(ROUTES[route].slice(1).map((n, i) => EDGES.findIndex(([a, b]) => a === ROUTES[route][i] && b === n)))
    PEBBLES.forEach(({ edge }, i) => stones.current.setColorAt(i, on.has(edge) ? LIT : PLAIN))
    stones.current.instanceColor.needsUpdate = true
  }
  useEffect(() => {
    PEBBLES.forEach(({ at }, i) => {
      tmp.o.position.copy(at)
      tmp.o.rotation.y = i * 1.7
      tmp.o.scale.set(1.15, 0.5, 1)
      tmp.o.updateMatrix()
      stones.current.setMatrixAt(i, tmp.o.matrix)
    })
    stones.current.instanceMatrix.needsUpdate = true
    show(0)
    s.current.route = 0
  })
  useFrame((_, dt) => {
    if (walk.current < 3.05 || walk.current > 4.95) return
    const a = s.current
    const route = ROUTES[a.route]
    const path = PATHS[EDGES.findIndex(([x, y]) => x === route[a.leg] && y === route[a.leg + 1])]
    if (!still) {
      const step = Math.min(dt, 0.05)
      if (a.rest > 0) {
        a.rest -= step
        if (a.rest <= 0 && a.leg === 0 && a.u >= 1) { a.route = (a.route + 1) % ROUTES.length; a.u = 0; show(a.route); return }
      } else a.u += (step * 1.15) / path.getLength()
      if (a.u >= 1 && a.rest <= 0) {
        if (a.leg < route.length - 2) { a.leg += 1; a.u = 0; a.rest = 0.35 } else { a.leg = 0; a.u = 1; a.rest = 1.4; a.done = true }
      }
    }
    if (a.done) { a.done = false; return }
    if (a.leg === 0 && a.u >= 1) return // waiting at the last stop
    path.getPointAt(Math.min(1, a.u), tmp.p)
    path.getTangentAt(Math.min(1, a.u), tmp.d)
    beast.current.position.set(tmp.p.x, a.rest > 0 || still ? 0 : Math.abs(Math.sin(a.u * path.getLength() * 9)) * 0.03, tmp.p.z)
    beast.current.rotation.y = Math.atan2(tmp.d.x, tmp.d.z)
  })
  return (
    <Near walk={walk} from={3.05} to={4.95} at={PLACES.trail}>
      <Dirt at={[-0.6, 0.2]} size={[3.3, 2.1]} />
      <Dirt at={[1.6, 0.4]} size={[2.4, 1.6]} />
      <instancedMesh ref={stones} args={[pebble, undefined, PEBBLES.length]} receiveShadow frustumCulled={false}><meshStandardMaterial roughness={0.9} flatShading /></instancedMesh>
      {NODES.map(([x, z], i) => (
        <group key={i} position={[x, 0, z - 0.62]}>
          <group scale={0.55} rotation-y={i * 0.25 - 0.4}><Tent /></group>
          {(i === 0 || i === 4) && (
            <group position={[0.55, 0, 0.1]}>
              <mesh position-y={0.7} material={M.wood} castShadow><cylinderGeometry args={[0.025, 0.035, 1.4, 6]} /></mesh>
              <mesh position={[0.24, 1.18, 0]} castShadow><boxGeometry args={[0.46, 0.3, 0.03]} /><meshStandardMaterial color="#b03a17" roughness={0.9} /></mesh>
            </group>
          )}
        </group>
      ))}
      <group ref={beast} position={[NODES[0][0], 0, NODES[0][1]]} scale={0.42}><Mammoth still={still} /></group>
    </Near>
  )
}

// The ESP32 car, laps around the night fire.
const mat = (color, extra) => new MeshStandardMaterial({ color, roughness: 0.6, ...extra })
const C = {
  plate: mat('#c9ccd0', { metalness: 0.3 }), bread: mat('#f4f1ea'), chip: mat('#23272b'), can: mat('#b9bec4', { metalness: 0.6, roughness: 0.35 }), tyre: mat('#26221f', { roughness: 0.95 }),
  hub: mat('#e8b52e'), cell: mat('#2f6db0'), led: mat('#8fd4ff', { emissive: '#3aa8ff', emissiveIntensity: 3 }), lamp: mat('#fff3cf', { emissive: '#ffe08a', emissiveIntensity: 2.6 }),
}
const WIRES = [['#d23b2a', -0.09], ['#e8b52e', -0.03], ['#3d8f4e', 0.03], ['#2f6db0', 0.09]].map(([color, z]) => ({
  m: mat(color), c: new CatmullRomCurve3([new Vector3(0.02, 0.33, z), new Vector3(-0.1, 0.48 + z * 0.4, z), new Vector3(-0.26, 0.42, z * 1.4), new Vector3(-0.32, 0.29, z * 1.6)]),
}))
function Car({ still }) {
  const car = useRef()
  const wheels = useRef([])
  const led = useRef()
  const u = useRef(0.9)
  useFrame(({ clock }, dt) => {
    if (!still) u.current += Math.min(dt, 0.05) * 0.62
    const a = u.current
    car.current.position.set(Math.cos(a) * 1.55, 0.02, Math.sin(a) * 1.0 + 0.1)
    car.current.rotation.y = Math.atan2(-Math.cos(a) * 1.0, -Math.sin(a) * 1.55)
    wheels.current.forEach((w) => { w.rotation.z = -a * 9 })
    led.current.visible = still || clock.elapsedTime % 1 < 0.6
  })
  return (
    <group ref={car} scale={1.05}>
      <mesh position-y={0.17} material={C.plate} castShadow><boxGeometry args={[0.86, 0.045, 0.42]} /></mesh>
      {/* Breadboard with the ESP32 on it, battery behind. */}
      <mesh position={[0.1, 0.235, 0]} material={C.bread} castShadow><boxGeometry args={[0.5, 0.085, 0.34]} /></mesh>
      {[-0.13, 0.13].map((z) => <mesh key={z} position={[0.1, 0.279, z]} material={C.cell}><boxGeometry args={[0.46, 0.004, 0.012]} /></mesh>)}
      <mesh position={[0.17, 0.3, 0]} material={C.chip} castShadow><boxGeometry args={[0.3, 0.035, 0.17]} /></mesh>
      <mesh position={[0.21, 0.33, 0]} material={C.can}><boxGeometry args={[0.13, 0.03, 0.12]} /></mesh>
      <mesh ref={led} position={[0.07, 0.33, 0.05]} material={C.led}><sphereGeometry args={[0.018, 8, 6]} /></mesh>
      {[-0.055, 0.055].map((z) => <mesh key={z} position={[-0.31, 0.25, z]} rotation-z={Math.PI / 2} material={C.cell} castShadow><cylinderGeometry args={[0.05, 0.05, 0.2, 10]} /></mesh>)}
      {WIRES.map(({ m, c }, i) => <mesh key={i} material={m}><tubeGeometry args={[c, 14, 0.012, 6]} /></mesh>)}
      {[-0.13, 0.13].map((z) => <mesh key={z} position={[0.44, 0.2, z]} material={C.lamp}><sphereGeometry args={[0.035, 8, 6]} /></mesh>)}
      {[[0.27, 0.27], [0.27, -0.27], [-0.27, 0.27], [-0.27, -0.27]].map(([x, z], i) => (
        <group key={i} ref={(g) => { wheels.current[i] = g }} position={[x, 0.13, z]}>
          <mesh rotation-x={Math.PI / 2} material={C.tyre} castShadow><cylinderGeometry args={[0.13, 0.13, 0.085, 14]} /></mesh>
          <mesh rotation-x={Math.PI / 2} material={C.hub}><cylinderGeometry args={[0.06, 0.06, 0.092, 5]} /></mesh>
        </group>
      ))}
    </group>
  )
}
const SIT = { ...SLEEP, torso: 0.18, head: 0.05 }
function Sitter({ at, turn, skin, hair, fur, steers, still }) {
  const joints = useJoints()
  useFrame(({ clock }) => {
    const w = still ? 0 : Math.sin(clock.elapsedTime * 1.3 + at[0])
    pose(joints, { ...SIT, look: w * 0.35, ...(steers ? { armL: -0.95, armL2: -0.9, armR: -0.95, armR2: -0.9, spreadL: 0.22, spreadR: -0.22, twist: w * 0.08 } : { armL: -1.1 - w * 0.15, armL2: -0.4 }) }, 1)
  })
  return (
    <group position={at} rotation-y={turn} scale={1.12}>
      <Caveman joints={joints} skin={skin} hair={hair} fur={fur} />
      {steers && <mesh position={[0, 0.5, 0.42]} rotation-x={-0.7} material={C.chip} castShadow><boxGeometry args={[0.24, 0.32, 0.03]} /></mesh>}
    </group>
  )
}
function NightFire({ walk, still }) {
  const sparks = useRef()
  useFrame(({ clock }) => {
    sparks.current.children.forEach((s, i) => {
      const k = still ? (i + 0.5) / 12 : (clock.elapsedTime * 0.28 + i / 12) % 1
      s.position.set(Math.sin(i * 2.4 + k * 4) * (0.12 + k * 0.4), 0.4 + k * 2.4, Math.cos(i * 1.7) * 0.2)
      s.scale.setScalar(1 - k)
    })
  })
  return (
    <Near walk={walk} from={4.05} to={5.95} at={PLACES.fire}>
      <Dirt at={[0, 0.1]} size={[2.5, 1.65]} />
      <Fire at={[0, 0, 0]} size={1.55} still={still} />
      <group ref={sparks}>{Array.from({ length: 12 }, (_, i) => <mesh key={i} material={glow}><icosahedronGeometry args={[0.03, 0]} /></mesh>)}</group>
      <Car still={still} />
      <Sitter at={[-2.0, 0, -1.05]} turn={0.85} skin={0} hair="brown" fur={1} steers still={still} />
      <Sitter at={[1.85, 0, -1.15]} turn={-0.8} skin={2} hair="grey" fur={0} still={still} />
    </Near>
  )
}

export function Places({ walk, still }) {
  return <><Share walk={walk} still={still} /><Trail walk={walk} still={still} /><NightFire walk={walk} still={still} /></>
}
