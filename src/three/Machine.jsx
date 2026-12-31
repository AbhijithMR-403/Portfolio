/* eslint-disable react/no-unknown-property */
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, RoundedBox } from '@react-three/drei'
import { BoxGeometry, CylinderGeometry, EdgesGeometry, Object3D, CatmullRomCurve3, Quaternion, Vector3 } from 'three'
import * as M from './materials'
import * as L from './layout'

const UP = new Vector3(0, 1, 0)
export const BUILD_SECONDS = 2.4
const PLAN_SECONDS = 0.45
const PARTS = 11

const clamp = (v) => Math.min(1, Math.max(0, v))
const easeOut = (t) => 1 - Math.pow(1 - t, 4)

// A part waits as an outline, then lowers into its place. `clock` holds seconds since the build began.
function Part({ order, clock, at = [0, 0, 0], outline, round, children }) {
  const solid = useRef()
  const lines = useMemo(() => {
    if (!outline) return null
    const shape = round ? new CylinderGeometry(outline[0] / 2, outline[0] / 2, outline[1], 32) : new BoxGeometry(...outline)
    return new EdgesGeometry(shape)
  }, [outline, round])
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
      {lines && <lineSegments geometry={lines} material={M.plan} />}
      <group ref={solid}>{children}</group>
    </group>
  )
}

function Rails({ path, gap = 0.12, ties = 0 }) {
  const { sides, tiePoses } = useMemo(() => {
    const points = path.getSpacedPoints(40)
    const side = new Vector3()
    const offset = (sign) => new CatmullRomCurve3(points.map((p, i) => {
      side.crossVectors(path.getTangentAt(i / 40), UP).normalize()
      return p.clone().addScaledVector(side, gap * sign).add(new Vector3(0, -0.12, 0))
    }))
    const poses = Array.from({ length: ties }, (_, i) => {
      const t = (i + 0.5) / ties
      const tangent = path.getTangentAt(t)
      return { p: path.getPointAt(t).add(new Vector3(0, -0.17, 0)), yaw: Math.atan2(-tangent.z, tangent.x) }
    })
    return { sides: [offset(1), offset(-1)], tiePoses: poses }
  }, [path, gap, ties])
  return (
    <>
      {sides.map((c, i) => (
        <mesh key={i} material={M.metal} castShadow receiveShadow><tubeGeometry args={[c, 64, 0.034, 10]} /></mesh>
      ))}
      {tiePoses.map(({ p, yaw }, i) => (
        <mesh key={i} position={p} rotation-y={yaw} material={M.graphite} castShadow><boxGeometry args={[0.06, 0.05, gap * 2 + 0.12]} /></mesh>
      ))}
    </>
  )
}

function Post({ x, z, top }) {
  const height = top - L.BASE_Y
  return (
    <group position={[x, L.BASE_Y, z]}>
      <mesh position-y={height / 2} material={M.metal} castShadow><cylinderGeometry args={[0.08, 0.08, height, 24]} /></mesh>
      <mesh position-y={0.05} material={M.graphite} castShadow><cylinderGeometry args={[0.18, 0.21, 0.12, 28]} /></mesh>
    </group>
  )
}

// The shared container shell: ribbed sides and metal corners, like a shipping container.
function Shell({ size: [w, h, d], ribs, port }) {
  const at = (i, n, span) => -span / 2 + ((i + 0.5) * span) / n
  const deep = Math.round((ribs * d) / w)
  return (
    <>
      <RoundedBox args={[w, h, d]} radius={0.05} smoothness={3} material={M.graphite} castShadow receiveShadow />
      {Array.from({ length: ribs }, (_, i) => at(i, ribs, w - 0.16)).filter((x) => !port || Math.abs(x) > port + 0.05).map((x) => (
        <mesh key={x} position-x={x} material={M.graphite} castShadow><boxGeometry args={[(w / ribs) * 0.42, h - 0.18, d + 0.06]} /></mesh>
      ))}
      {Array.from({ length: deep }, (_, i) => at(i, deep, d - 0.16)).map((z) => (
        <mesh key={z} position-z={z} material={M.graphite}><boxGeometry args={[w + 0.06, h - 0.18, (d / deep) * 0.42]} /></mesh>
      ))}
      {[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => (
        <mesh key={`${x}${y}${z}`} position={[x * (w / 2 - 0.04), y * (h / 2 - 0.04), z * (d / 2 - 0.02)]} material={M.metal} castShadow><boxGeometry args={[0.14, 0.14, 0.14]} /></mesh>
      ))))}
    </>
  )
}

const SLOT = new EdgesGeometry(new BoxGeometry(1.08, 1, 1.15))

function Worker({ index, sim, still }) {
  const body = useRef()
  const rotor = useRef()
  const empty = useRef()
  // out: 0 in its slot, 1 removed. drop: 1 above the slot, 0 landed.
  const pose = useRef({ out: 0, drop: 0, was: true })
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    const p = pose.current
    const { running } = sim.current.workers[index]
    if (running && !p.was) { p.out = 0; p.drop = 1 }
    p.was = running
    if (still) { p.out = running ? 0 : 1; p.drop = 0 }
    p.out = running ? 0 : Math.min(1, p.out + step / 0.75)
    p.drop = Math.max(0, p.drop - step / 0.5)
    const leave = p.out * p.out * (3 - 2 * p.out)
    const fall = 1 - easeOut(1 - p.drop)
    body.current.position.set(0, fall * 1.3 + leave * 0.25, leave * 2.1)
    body.current.scale.setScalar(Math.max(0.0001, (1 - clamp((leave - 0.55) / 0.45)) * (1 - fall * 0.3)))
    empty.current.visible = p.out > 0.3
    if (!still) rotor.current.rotation.z -= (1 - p.out) * step * 5
  })
  return (
    <>
    <lineSegments ref={empty} geometry={SLOT} material={M.slot} />
    <group ref={body}>
      <Shell size={[1.08, 1.0, 1.15]} ribs={9} port={0.36} />
      <group position-z={0.58}>
        <mesh rotation-x={Math.PI / 2} material={M.cavity}><cylinderGeometry args={[0.35, 0.35, 0.04, 40]} /></mesh>
        <mesh material={M.metal} castShadow><torusGeometry args={[0.36, 0.045, 14, 48]} /></mesh>
        <group ref={rotor} position-z={0.05}>
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} rotation-z={(i * Math.PI) / 3}>
              <mesh position-y={0.18} rotation-y={0.55} material={i ? M.ceramic : M.signal}><boxGeometry args={[0.11, 0.24, 0.02]} /></mesh>
            </group>
          ))}
          <mesh rotation-x={Math.PI / 2} material={M.metal}><cylinderGeometry args={[0.075, 0.075, 0.09, 24]} /></mesh>
        </group>
      </group>
    </group>
    </>
  )
}

function Gate({ still }) {
  const wheel = useRef()
  useFrame((_, dt) => { if (!still) wheel.current.rotation.x += Math.min(dt, 0.05) * 1.6 })
  return (
    <group>
      <group ref={wheel}>
        <mesh rotation-y={Math.PI / 2} material={M.ceramic} castShadow receiveShadow><torusGeometry args={[0.46, 0.13, 20, 56]} /></mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <group key={i} rotation-x={(i * Math.PI) / 6}>
            <mesh position-y={0.58} material={i % 4 ? M.graphite : M.signal} castShadow><boxGeometry args={[0.17, 0.1, 0.12]} /></mesh>
          </group>
        ))}
      </group>
      <RoundedBox args={[0.5, 0.2, 0.9]} radius={0.05} position-y={-0.72} material={M.graphite} castShadow />
    </group>
  )
}

function Hopper() {
  return (
    <group>
      <RoundedBox args={[1.08, 1.62, 0.84]} radius={0.06} position-y={0.02} material={M.glass} renderOrder={2} />
      <RoundedBox args={[1.09, 1.63, 0.85]} radius={0.06} position-y={0.02} material={M.sheen} renderOrder={3} />
      {[0.86, -0.8].map((y) => [-1, 1].map((s) => (
        <group key={`${y}${s}`} position-y={y}>
          <mesh position-z={s * 0.43} material={M.metal} castShadow><boxGeometry args={[1.2, 0.09, 0.07]} /></mesh>
          <mesh position-x={s * 0.56} material={M.metal} castShadow><boxGeometry args={[0.07, 0.09, 0.9]} /></mesh>
        </group>
      )))}
      {[-1, 1].map((x) => [-1, 1].map((z) => (
        <mesh key={`${x}${z}`} position={[x * 0.55, 0.03, z * 0.43]} material={M.metal} castShadow><boxGeometry args={[0.06, 1.66, 0.06]} /></mesh>
      )))}
      <mesh position-y={-0.92} rotation-y={Math.PI / 4} material={M.ceramic} castShadow receiveShadow><cylinderGeometry args={[0.7, 0.24, 0.2, 4]} /></mesh>
    </group>
  )
}

// Warning lamp on the queue. It lights while the alert is active.
function Beacon({ sim, still }) {
  useFrame(({ clock }) => {
    const { health } = sim.current
    const pulse = still ? 1 : 0.55 + 0.45 * Math.sin(clock.elapsedTime * 7)
    M.beacon.emissiveIntensity = health === 'alert' ? 1.5 * pulse : 0
  })
  return (
    <group position={[-0.55, 0.9, 0.43]}>
      <mesh position-y={0.05} material={M.graphite} castShadow><cylinderGeometry args={[0.13, 0.13, 0.08, 24]} /></mesh>
      <mesh position-y={0.18} material={M.beacon} castShadow><capsuleGeometry args={[0.095, 0.1, 8, 24]} /></mesh>
    </group>
  )
}

const RIM = 16
function Store({ sim }) {
  const rows = useRef()
  const pose = useMemo(() => new Object3D(), [])
  useFrame(() => {
    const lit = sim.current.counts().stored % (RIM * 3 + 1)
    for (let i = 0; i < RIM * 3; i += 1) {
      const angle = ((i % RIM) / RIM) * Math.PI * 2 + Math.PI / 2
      pose.position.set(Math.cos(angle) * 0.93, -0.33 + Math.floor(i / RIM) * 0.3, Math.sin(angle) * 0.93)
      pose.scale.setScalar(i < lit ? 1 : 0.0001)
      pose.updateMatrix()
      rows.current.setMatrixAt(i, pose.matrix)
    }
    rows.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <group key={i} position-y={-0.33 + i * 0.3}>
          <mesh material={M.ceramic} castShadow receiveShadow><cylinderGeometry args={[0.92, 0.92, 0.22, 64]} /></mesh>
          <mesh position-y={0.15} material={M.graphite}><cylinderGeometry args={[0.8, 0.8, 0.08, 48]} /></mesh>
        </group>
      ))}
      <mesh position-y={0.43} rotation-x={Math.PI / 2} material={M.metal} castShadow><torusGeometry args={[0.26, 0.05, 12, 40]} /></mesh>
      <instancedMesh ref={rows} args={[undefined, undefined, RIM * 3]} material={M.signal} frustumCulled={false}><sphereGeometry args={[0.055, 14, 10]} /></instancedMesh>
    </group>
  )
}

const MAX_EVENTS = 72
function Events({ sim, clock, still }) {
  const mesh = useRef()
  const shown = useRef(new Map())
  const tools = useMemo(() => ({ pose: new Object3D(), target: new Vector3(), tangent: new Vector3(), turn: new Quaternion(), flat: new Quaternion().setFromUnitVectors(UP, new Vector3(1, 0, 0)) }), [])
  useFrame((_, dt) => {
    const { pose, target, tangent, turn, flat } = tools
    const { events, queue } = sim.current
    const seen = new Set()
    let n = 0
    if (clock.current >= BUILD_SECONDS) {
      for (const e of events) {
        const path = { inbound: L.intake[e.lane][e.app], toQueue: L.toQueue[e.app], toWorker: L.toWorker[e.worker], toStore: L.toStore[e.worker] }[e.stage]
        if (!path && e.stage !== 'queued') continue
        seen.add(e.id)
        let known = shown.current.get(e.id)
        if (path) {
          path.getPointAt(Math.min(e.t, 1), target)
          path.getTangentAt(Math.min(e.t, 1), tangent)
          turn.setFromUnitVectors(UP, tangent)
        } else {
          L.queueSlot(queue.indexOf(e), target)
          turn.copy(flat)
        }
        if (!known) {
          known = { p: target.clone(), q: turn.clone() }
          shown.current.set(e.id, known)
        }
        const follow = still ? 1 : e.stage === 'queued' ? 1 - Math.exp(-Math.min(dt, 0.05) * 11) : 1 - Math.exp(-Math.min(dt, 0.05) * 40)
        known.p.lerp(target, follow)
        known.q.slerp(turn, follow)
        pose.position.copy(known.p)
        pose.quaternion.copy(known.q)
        pose.updateMatrix()
        mesh.current.setMatrixAt(n, pose.matrix)
        n += 1
      }
    }
    for (const id of shown.current.keys()) if (!seen.has(id)) shown.current.delete(id)
    mesh.current.count = n
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, MAX_EVENTS]} material={M.signal} castShadow frustumCulled={false}><capsuleGeometry args={[0.12, 0.1, 8, 20]} /></instancedMesh>
}

function Label({ at, name, note, side = 'right', show }) {
  return (
    <Html position={at} zIndexRange={[5, 0]}>
      <div
        className="machine-label"
        style={{ opacity: show ? 1 : 0, textAlign: side === 'left' ? 'right' : 'left', transform: `translate(${side === 'left' ? '-100%' : '0'}, -50%)` }}
      >
        {name}{note && <small>{note}</small>}
      </div>
    </Html>
  )
}

// `small` overrides the placement on phones.
const LABELS = [
  { at: [-3.25, 5.6, 0.6], name: 'Webhooks', note: 'events arrive' },
  { at: [-0.75, 6.85, 0], name: 'Load balancer', note: 'Nginx splits the traffic', small: { note: 'Nginx' } },
  { at: [1.75, 6.15, 0], name: 'App', note: 'two Docker containers', small: { note: 'in Docker' } },
  { at: [-2.6, 3.2, 0.2], name: 'Redis', note: 'holds the queue', side: 'left', small: { note: null } },
  { at: [1.2, 3.2, -0.95], name: 'Workers', note: 'in Docker' },
  { at: [-0.7, -0.3, 1.15], name: 'PostgreSQL', note: 'keeps the result' },
  { at: [1.9, -1.0, 1.7], name: 'AWS', note: 'set up with Terraform', small: { at: [3.3, -1.35, 1.7], side: 'left' } },
]

export function Machine({ sim, clock, still, compact }) {
  const [built, setBuilt] = useState(false)
  useFrame((_, dt) => {
    clock.current += Math.min(dt, 0.05)
    const t = clock.current
    M.plan.opacity = 0.55 * clamp(t / 0.3) * (1 - clamp((t - BUILD_SECONDS + 0.3) / 0.5))
    if (t >= BUILD_SECONDS && !still) sim.current.advance(Math.min(dt, 0.05))
    if (built !== t >= BUILD_SECONDS) setBuilt(t >= BUILD_SECONDS)
  })
  const part = { clock }
  return (
    <group>
      <Part {...part} order={0} at={[0, L.BASE_Y - 0.13, 0]} outline={[7.2, 0.26, 3.3]}>
        <RoundedBox args={[7.2, 0.26, 3.3]} radius={0.1} smoothness={4} material={M.ceramic} castShadow receiveShadow />
        <RoundedBox args={[7.0, 0.1, 3.1]} radius={0.04} position-y={-0.16} material={M.graphite} />
        {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} position={[x * 3.35, 0.135, z * 1.4]} material={M.metal}><cylinderGeometry args={[0.08, 0.08, 0.03, 6]} /></mesh>
        )))}
      </Part>
      <Part {...part} order={1} at={L.STORE} outline={[1.9, 0.95, 1.9]} round><Store sim={sim} /></Part>
      <Part {...part} order={2}>
        <Post x={-0.9} z={-0.55} top={5.1} />
        <Post x={0.95} z={-0.95} top={4.35} />
        <Post x={2.55} z={-0.95} top={4.35} />
        <Post x={-2.55} z={-0.55} top={2.2} />
        {[-0.45, 3.45].map((x) => <Post key={x} x={x} z={-0.45} top={0.7} />)}
      </Part>
      <Part {...part} order={3}><Rails path={L.collect} ties={9} /></Part>
      {L.WORKER_X.map((x, i) => (
        <Part key={x} {...part} order={4 + i * 0.7} at={[x, L.WORKER_Y, 0.1]} outline={[1.08, 1, 1.15]}><Worker index={i} sim={sim} still={still} /></Part>
      ))}
      <Part {...part} order={4} at={[1.5, 0.72, -0.35]} outline={[4.1, 0.08, 0.5]}><RoundedBox args={[4.1, 0.09, 0.5]} radius={0.03} material={M.ceramic} castShadow receiveShadow /></Part>
      <Part {...part} order={6.5}><Rails path={L.feed} ties={10} /></Part>
      <Part {...part} order={7} at={L.HOPPER} outline={[1.2, 1.8, 0.9]}><Hopper /><Beacon sim={sim} still={still} /></Part>
      <Part {...part} order={7} at={[-1.72, 2.14, -0.5]} outline={[1.9, 0.08, 0.2]}><RoundedBox args={[1.9, 0.1, 0.24]} radius={0.03} material={M.ceramic} castShadow /></Part>
      <Part {...part} order={8} at={[1.8, 4.37, -0.45]} outline={[3.0, 0.1, 0.5]}><RoundedBox args={[3.0, 0.1, 0.5]} radius={0.03} material={M.ceramic} castShadow receiveShadow /></Part>
      {L.APP_X.map((x, i) => (
        <Part key={x} {...part} order={8.4 + i * 0.4} at={[x, L.APP_Y, 0]} outline={[1.26, 0.88, 1.3]}><Shell size={[1.26, 0.88, 1.3]} ribs={10} /></Part>
      ))}
      <Part {...part} order={9}><Rails path={L.appOut} ties={9} /></Part>
      <Part {...part} order={9.5} at={L.GATE} outline={[0.5, 1.3, 1.3]}><Gate still={still} /></Part>
      <Part {...part} order={10.5}>
        {L.chutes.map((path, i) => <Rails key={i} path={path} ties={6} />)}
        <Rails path={L.appFeed} ties={8} />
      </Part>
      <Events sim={sim} clock={clock} still={still} />
      {LABELS.map(({ small, ...label }) => <Label key={label.name} {...label} {...(compact ? small : null)} show={built} />)}
    </group>
  )
}
