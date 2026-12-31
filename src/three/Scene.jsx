/* eslint-disable react/no-unknown-property */
import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { MathUtils, Vector3 } from 'three'
import { Camp } from './Camp'
import { Land } from './Land'

function Studio() {
  return (
    <>
      <ambientLight intensity={0.35} color="#ffe2bd" />
      <directionalLight
        position={[-8, 9.5, 8]} intensity={3.1} color="#ffe0b0" castShadow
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
  find: { at: [1.0, 1.15, -1.2], wide: [6.9, 5.0], small: [6.9, 6.2] },
}
const ROOM = { width: 0.68, height: 0.56, right: 0.075, down: 0.035 }
const FROM = new Vector3(-0.3, 0.33, 0.9).normalize()

// Frames the camp beside the words on wide screens and below them on phones.
function Rig({ children, still, version, view }) {
  const group = useRef()
  const turn = useRef({ yaw: 0, drag: 0, lean: 0 })
  const shot = useRef(null)
  const { camera, size, gl, invalidate } = useThree()

  useEffect(() => {
    if (size.width >= 1024) camera.setViewOffset(size.width, size.height, -size.width * ROOM.right, -size.height * ROOM.down, size.width, size.height)
    else camera.clearViewOffset()
    invalidate()
  }, [camera, size, invalidate])

  useEffect(() => {
    const el = gl.domElement
    let last = null
    const down = (e) => { last = e.clientX; el.setPointerCapture(e.pointerId) }
    const move = (e) => {
      if (last !== null) { turn.current.drag = MathUtils.clamp(turn.current.drag + (e.clientX - last) * 0.005, -0.6, 0.6); last = e.clientX; invalidate() }
      if (!still && e.pointerType === 'mouse') turn.current.lean = (e.clientX / window.innerWidth - 0.5) * 0.16
    }
    const up = () => { last = null }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [gl, still, invalidate])

  // With reduced motion, frames are drawn only when something changes.
  useEffect(() => { invalidate(2) }, [version, invalidate])

  useFrame((_, dt) => {
    const wide = size.width >= 1024
    const { at, ...fit } = VIEWS[view]
    const [w, h] = wide ? fit.wide : fit.small
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    const distance = Math.max(h / ((wide ? ROOM.height : 1) * 2 * tan), (w * size.height) / (size.width * (wide ? ROOM.width : 1) * 2 * tan))
    if (!shot.current) shot.current = { at: new Vector3(...at), distance }
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 4.5)
    shot.current.at.lerp(new Vector3(...at), k)
    shot.current.distance = MathUtils.lerp(shot.current.distance, distance, k)
    camera.position.copy(shot.current.at).addScaledVector(FROM, shot.current.distance)
    camera.lookAt(shot.current.at)

    const goal = turn.current.drag + turn.current.lean
    turn.current.yaw = still ? goal : turn.current.yaw + (goal - turn.current.yaw) * (1 - Math.exp(-Math.min(dt, 0.05) * 9))
    group.current.rotation.y = turn.current.yaw
  })
  return <group ref={group}>{children}</group>
}

export default function Scene({ sim, records, view, found, clock, active, still, compact, version }) {
  return (
    <Canvas
      shadows="soft" dpr={[1.5, 2]} frameloop={still ? 'demand' : active ? 'always' : 'never'}
      camera={{ fov: 24, near: 1, far: 120 }} gl={{ antialias: true, alpha: true }}
      style={{ touchAction: 'pan-y', cursor: 'grab' }} aria-hidden="true"
    >
      <Studio />
      <Land still={still} />
      <Rig still={still} version={version} view={view}><Camp sim={sim} records={records} view={view} found={found} clock={clock} still={still} compact={compact} /></Rig>
    </Canvas>
  )
}
