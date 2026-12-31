/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Color, MathUtils, Vector3 } from 'three'
import { Camp } from './Camp'
import { Land } from './Land'
import { Places } from './Places'
import { duskAt, nightAt, smooth } from '../lib/journey'

const SUN = { from: new Vector3(-8, 9.5, 8), day: new Color('#ffe0b0'), dusk: new Color('#ff9d5e'), night: new Color('#93abe8') }
const FILL = { day: new Color('#ffe2bd'), night: new Color('#6f7fc0') }
// One extra fire light that waits at the stop that needs it: [x, y, z, strength].
const GLOW = { 3: [-15.5, 1.1, 1.6, 5], 5: [0, 1.1, 8.4, 16], 6: [2.2, 1.7, -0.6, 9], 7: [0.4, 1.4, 0, 6], 8: [-1.7, 1.6, -0.6, 7] }
function Light({ walk }) {
  const sun = useRef()
  const fill = useRef()
  const glow = useRef()
  const { scene } = useThree()
  const base = useMemo(() => new Vector3(), [])
  useEffect(() => { scene.add(sun.current.target); const t = sun.current.target; return () => scene.remove(t) }, [scene])
  useFrame(({ clock }) => {
    const p = walk.current
    const night = nightAt(p)
    sun.current.intensity = MathUtils.lerp(3.1, 1.25, night)
    sun.current.color.lerpColors(SUN.day, SUN.dusk, duskAt(p)).lerp(SUN.night, night)
    fill.current.intensity = MathUtils.lerp(0.35, 0.5, night)
    fill.current.color.lerpColors(FILL.day, FILL.night, night)
    scene.environmentIntensity = MathUtils.lerp(1, 0.26, night)
    // Shadows cover only the ground around the light's target, so it follows the walk.
    blend(p, false, base)
    sun.current.target.position.set(base.x, 0, base.z)
    sun.current.position.copy(sun.current.target.position).add(SUN.from)
    const near = Math.round(p)
    const g = GLOW[near]
    if (g) glow.current.position.set(g[0], g[1], g[2])
    glow.current.intensity = g ? g[3] * (1 - smooth(0.15, 0.48, Math.abs(p - near))) * (1 + Math.sin(clock.elapsedTime * 11) * 0.05) : 0
  })
  return (
    <>
      <ambientLight ref={fill} intensity={0.35} color="#ffe2bd" />
      <pointLight ref={glow} color="#ff9a45" intensity={0} distance={9} decay={1.5} />
      <directionalLight
        ref={sun} position={[-8, 9.5, 8]} intensity={3.1} color="#ffe0b0" castShadow
        shadow-mapSize={[2048, 2048]} shadow-radius={7} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-9} shadow-camera-far={34}
      />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#b98d62']} />
        <Lightformer form="rect" intensity={5} position={[-6, 5, 3]} scale={[3, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} position={[7, 3, 4]} scale={[1.2, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.5} position={[0, 9, 0]} scale={[12, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.1} color="#22272c" position={[3, 0, 9]} scale={[5, 5, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  )
}

// What the camera looks at, the world size it must fit, and the part of the screen it may use.
const VIEWS = {
  queue: { at: [0.1, 1.2, 0], wide: [11.8, 6.0], small: [11.2, 7.2] },
  find: { at: [1.0, 1.15, -1.2], wide: [6.9, 5.0], small: [6.9, 6.2], raise: 0.95 },
}
const ROOM = { width: 0.68, height: 0.56, right: 0.075, down: 0.035 }
// Short laptop screens: the panel takes a bigger share, so the camp moves up a little.
const SHORT = { ...ROOM, height: 0.53, down: -0.005 }
const roomFor = (size) => (size.height < 800 ? SHORT : ROOM)
const FROM = [-0.3, 0.33, 0.9]
// One view per stop after the first screen. `side` is where the scene sits, opposite the words.
const WALK = [
  { at: [2.5, 0.75, 1.1], wide: [5.4, 3.2], small: [5.0, 3.4], side: 1, from: [-0.35, 0.3, 0.9] },
  { at: [-3.8, 0.95, -1.9], wide: [4.6, 3.2], small: [4.4, 3.4], side: -1, from: [0.42, 0.34, 0.85] },
  { at: [-15.5, 0.95, 0.1], wide: [5.4, 3.2], small: [5.2, 3.6], side: 1, from: [0.12, 0.2, 0.95] },
  { at: [-9, 0.35, 10.6], wide: [7.4, 4.4], small: [7.4, 5.2], side: -1, from: [0.15, 0.55, 0.8] },
  { at: [0, 0.75, 8.1], wide: [5.4, 3.2], small: [5.0, 3.6], side: 1, from: [-0.15, 0.3, 0.92] },
  { at: [2.15, 1.35, -2.3], wide: [5.6, 3.4], small: [5.4, 3.8], side: -1, from: [-0.12, 0.3, 0.92] },
  { at: [0.25, 0.85, -1.0], wide: [3.4, 2.4], small: [3.4, 2.8], side: 1, from: [-0.2, 0.26, 0.92] },
  { at: [-1.95, 1.25, -2.0], wide: [3.2, 2.6], small: [3.2, 2.8], side: -1, from: [0.2, 0.2, 0.92] },
  { at: [-4.4, 1.35, 2.5], wide: [4.6, 3.8], small: [4.4, 4.0], side: 1, from: [-0.25, 0.22, 0.92] },
]
const leg = (p) => { const i = Math.min(WALK.length, Math.floor(p)); return [i, smooth(0.1, 0.9, p - i)] }
const spot = new Vector3()
// Where the walk looks at position `p`. With `still`, it jumps from stop to stop.
function blend(p, still, out) {
  const [i, f] = leg(still ? Math.round(p) : p)
  const a = i === 0 ? VIEWS.queue.at : WALK[i - 1].at
  return out.set(...a).lerp(spot.set(...(WALK[i]?.at ?? a)), f)
}

// Moves the camera: beside the words on wide screens, above them on phones.
function Rig({ children, still, version, view, crew, walk }) {
  const group = useRef()
  const turn = useRef({ yaw: 0, drag: 0, lean: 0 })
  const shot = useRef(null)
  const { camera, size, gl, invalidate } = useThree()

  useEffect(() => {
    const el = gl.domElement
    let last = null
    const down = (e) => { if (walk.current < 0.4) { last = e.clientX; el.setPointerCapture(e.pointerId) } }
    const move = (e) => {
      if (last !== null) { turn.current.drag = MathUtils.clamp(turn.current.drag + (e.clientX - last) * 0.005, -0.6, 0.6); last = e.clientX; invalidate() }
      if (!still && e.pointerType === 'mouse') turn.current.lean = (e.clientX / window.innerWidth - 0.5) * 0.16
    }
    const up = () => { last = null }
    const scrolled = () => { if (still) invalidate(2) }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('scroll', scrolled, { passive: true })
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', scrolled)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [gl, still, walk, invalidate])

  // With reduced motion, frames are drawn only when something changes.
  useEffect(() => { invalidate(2) }, [version, size, invalidate])

  useFrame((_, dt) => {
    const wide = size.width >= 1024
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    const frame = ({ at, w, h, from, room }) => ({
      at, from, right: room.right, down: room.down,
      distance: Math.max(h / (room.height * 2 * tan), (w * size.height) / (size.width * room.width * 2 * tan)),
    })
    const FULL = { width: 1, height: 1, right: 0, down: 0 }
    const first = () => {
      const { at, raise = 0, ...fit } = VIEWS[view]
      // A bigger crew needs a wider shot on narrow screens.
      const extra = !wide && view === 'queue' && crew > 3 ? 1 : 0
      const [w, h] = wide ? fit.wide : [fit.small[0] + extra * 1.3, fit.small[1]]
      return frame({ at: [at[0] + extra * 0.55, at[1] + (wide ? 0 : raise), at[2]], w, h, from: FROM, room: wide ? roomFor(size) : FULL })
    }
    const stop = (i) => {
      if (i === 0) return first()
      const v = WALK[Math.min(i, WALK.length) - 1]
      const [w, h] = wide ? v.wide : v.small
      return frame({ at: v.at, w, h, from: v.from, room: wide ? { width: 0.54, height: 0.8, right: v.side * 0.2, down: 0 } : FULL })
    }
    const p = still ? Math.round(walk.current) : walk.current
    const [i, f] = leg(p)
    const a = stop(i)
    const b = f > 0 ? stop(i + 1) : a
    const mix = (x, y) => MathUtils.lerp(x, y, f)
    // Step back a little on longer walks, to see where we are going.
    const far = Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2])
    const lift = 1 + Math.sin(f * Math.PI) * Math.min(0.45, far * 0.035)
    const goal = { at: new Vector3(...a.at).lerp(new Vector3(...b.at), f), from: new Vector3(...a.from).normalize().lerp(new Vector3(...b.from).normalize(), f).normalize(), distance: mix(a.distance, b.distance) * lift, right: mix(a.right, b.right), down: mix(a.down, b.down) }
    if (!shot.current) shot.current = goal
    const s = shot.current
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * (p > 0.02 ? 8 : 4.5))
    s.at.lerp(goal.at, k)
    s.from.lerp(goal.from, k).normalize()
    for (const n of ['distance', 'right', 'down']) s[n] = MathUtils.lerp(s[n], goal[n], k)
    camera.setViewOffset(size.width, size.height, -size.width * s.right, -size.height * s.down, size.width, size.height)
    camera.position.copy(s.at).addScaledVector(s.from, s.distance)
    camera.lookAt(s.at)

    const yaw = (turn.current.drag + turn.current.lean) * (1 - smooth(0, 0.6, p))
    turn.current.yaw = still ? yaw : turn.current.yaw + (yaw - turn.current.yaw) * (1 - Math.exp(-Math.min(dt, 0.05) * 9))
    group.current.rotation.y = turn.current.yaw
  })
  return <group ref={group}>{children}</group>
}

export default function Scene({ name, walk, away, sim, records, view, found, clock, active, still, compact, crew, version }) {
  return (
    <Canvas
      shadows="soft" dpr={[1.5, 2]} frameloop={still ? 'demand' : active ? 'always' : 'never'}
      camera={{ fov: 24, near: 1, far: 120 }} gl={{ antialias: true, alpha: true }}
      style={{ touchAction: 'pan-y', cursor: away ? 'auto' : 'grab' }} aria-hidden="true"
    >
      <Light walk={walk} />
      <Rig still={still} version={version} view={view} crew={crew} walk={walk}><Camp sim={sim} records={records} view={view} found={found} clock={clock} still={still} compact={compact} walk={walk} away={away} /></Rig>
      {/* After Rig: it needs this frame's camera. */}
      <Land still={still} name={name} walk={walk} />
      <Places walk={walk} still={still} />
    </Canvas>
  )
}
