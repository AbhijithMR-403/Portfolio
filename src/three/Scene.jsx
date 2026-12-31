/* eslint-disable react/no-unknown-property */
import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Machine } from './Machine'

function Studio() {
  return (
    <>
      <ambientLight intensity={0.1} />
      <directionalLight
        position={[-6, 12, 9]} intensity={2.7} castShadow
        shadow-mapSize={[2048, 2048]} shadow-radius={7} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={9} shadow-camera-bottom={-6} shadow-camera-far={34}
      />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#a9b0b6']} />
        <Lightformer form="rect" intensity={5} position={[-6, 5, 3]} scale={[3, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} position={[7, 3, 4]} scale={[1.2, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3.5} position={[0, 9, 0]} scale={[12, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.1} color="#22272c" position={[3, 0, 9]} scale={[5, 5, 1]} target={[0, 0, 0]} />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.72} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <shadowMaterial opacity={0.24} />
      </mesh>
    </>
  )
}

// Frames the tower beside the words on wide screens and below them on phones.
function Rig({ children, still, version }) {
  const group = useRef()
  const turn = useRef({ yaw: 0, drag: 0, lean: 0 })
  const { camera, size, gl, invalidate } = useThree()

  useEffect(() => {
    const wide = size.width >= 1024
    const boxHeight = wide ? 9.6 : 9.9
    const boxWidth = wide ? 9.2 : 7.9
    const room = wide ? size.width * 0.58 : size.width
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    const distance = Math.max(boxHeight / (2 * tan), (boxWidth * size.height) / (room * 2 * tan))
    camera.position.set(-distance * 0.36, 3 + distance * 0.2, distance * 0.91)
    camera.lookAt(0, 3.05, 0)
    if (wide) camera.setViewOffset(size.width, size.height, -size.width * 0.21, 0, size.width, size.height)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, size, invalidate])

  useEffect(() => {
    const el = gl.domElement
    let last = null
    const down = (e) => { last = e.clientX; el.setPointerCapture(e.pointerId) }
    const move = (e) => {
      if (last !== null) { turn.current.drag += (e.clientX - last) * 0.007; last = e.clientX; invalidate() }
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
    const goal = turn.current.drag + turn.current.lean
    turn.current.yaw = still ? goal : turn.current.yaw + (goal - turn.current.yaw) * (1 - Math.exp(-Math.min(dt, 0.05) * 9))
    group.current.rotation.y = turn.current.yaw
  })
  return <group ref={group}>{children}</group>
}

export default function Scene({ sim, clock, active, still, compact, version }) {
  return (
    <Canvas
      shadows="soft" dpr={[1.5, 2]} frameloop={still ? 'demand' : active ? 'always' : 'never'}
      camera={{ fov: 24, near: 1, far: 90 }} gl={{ antialias: true, alpha: false }}
      style={{ touchAction: 'pan-y', cursor: 'grab' }} aria-hidden="true"
    >
      <color attach="background" args={['#e9ecef']} />
      <Studio />
      <Rig still={still} version={version}><Machine sim={sim} clock={clock} still={still} compact={compact} /></Rig>
    </Canvas>
  )
}
