/* eslint-disable react/no-unknown-property */
import { CylinderGeometry, DoubleSide, MeshStandardMaterial } from 'three'
import { lump } from './figure'

const mat = (color, extra) => new MeshStandardMaterial({ color, roughness: 0.88, flatShading: true, ...extra })
const SKIN = [mat('#a8653f'), mat('#8a4f30'), mat('#b87650')]
const HAIR = { dark: mat('#2a1b13'), brown: mat('#54311c'), grey: mat('#cfc6b6') }
const FUR = [mat('#8b5a33', { side: DoubleSide }), mat('#5f3d27', { side: DoubleSide }), mat('#b98a55', { side: DoubleSide })]
const eye = mat('#140d09')
const wood = mat('#5b3a22')
const flint = mat('#77706a')
const bone = mat('#eadfc6')

function skirt() {
  const g = new CylinderGeometry(0.19, 0.29, 0.34, 14, 1, true)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i += 1) if (p.getY(i) < 0) p.setY(i, p.getY(i) + ((i % 15) % 2 ? 0.07 : -0.05))
  g.computeVertexNormals()
  return g
}
const SHAPE = {
  chest: lump(0.27, 1, 0.12, 2), belly: lump(0.2, 1, 0.1, 5), head: lump(0.155, 1, 0.08, 7), hair: lump(0.19, 1, 0.3, 11),
  beard: lump(0.125, 1, 0.35, 4), fur: lump(0.285, 1, 0.22, 3), flint: lump(0.13, 0, 0.35, 8), skirt: skirt(),
}

function Limb({ joints, name, at, skin, upper, lower, r, foot, children }) {
  return (
    <group ref={(g) => { joints.current[name] = g }} position={at}>
      <mesh position-y={-upper / 2} material={skin} castShadow><cylinderGeometry args={[r * 1.2, r * 0.92, upper, 8]} /></mesh>
      <group ref={(g) => { joints.current[`${name}2`] = g }} position-y={-upper}>
        <mesh material={skin}><icosahedronGeometry args={[r * 0.98, 1]} /></mesh>
        <mesh position-y={-lower / 2} material={skin} castShadow><cylinderGeometry args={[r, r * 0.68, lower, 8]} /></mesh>
        {foot
          ? <mesh position={[0, -lower, 0.06]} scale={[0.85, 0.55, 1.6]} material={skin} castShadow><icosahedronGeometry args={[0.078, 1]} /></mesh>
          : <mesh position-y={-lower - 0.02} material={skin} castShadow><icosahedronGeometry args={[0.066, 1]} /></mesh>}
        {children}
      </group>
    </group>
  )
}

// Faces +z, feet at y = 0. `joints` collects every moving part for `pose`.
export function Caveman({ joints, skin = 0, hair = 'dark', fur = 0, hold }) {
  const s = SKIN[skin]
  const h = HAIR[hair]
  const set = (name) => (g) => { joints.current[name] = g }
  return (
    <group ref={set('body')}>
      <Limb joints={joints} name="legL" at={[-0.11, 0.55, 0]} skin={s} upper={0.27} lower={0.25} r={0.078} foot />
      <Limb joints={joints} name="legR" at={[0.11, 0.55, 0]} skin={s} upper={0.27} lower={0.25} r={0.078} foot />
      <mesh geometry={SHAPE.skirt} material={FUR[fur]} position-y={0.5} castShadow />
      <group ref={set('torso')} position-y={0.58}>
        <mesh geometry={SHAPE.belly} material={s} position-y={0.08} castShadow />
        <mesh geometry={SHAPE.chest} material={s} position-y={0.32} scale={[1, 0.86, 0.72]} castShadow />
        {/* Hide worn over one shoulder. */}
        <mesh geometry={SHAPE.fur} material={FUR[fur]} position={[-0.06, 0.23, 0]} rotation-z={0.5} scale={[0.72, 1.12, 0.79]} castShadow />
        <group ref={set('head')} position={[0, 0.6, 0.06]}>
          <mesh position={[0, -0.12, -0.03]} material={s}><cylinderGeometry args={[0.085, 0.11, 0.16, 8]} /></mesh>
          <mesh geometry={SHAPE.head} material={s} scale={[0.95, 1.05, 1]} castShadow />
          <mesh position={[0, 0.045, 0.135]} rotation-z={Math.PI / 2} material={s} castShadow><capsuleGeometry args={[0.032, 0.16, 3, 7]} /></mesh>
          <mesh position={[0, -0.012, 0.172]} scale={[1.05, 1, 0.9]} material={s}><icosahedronGeometry args={[0.042, 0]} /></mesh>
          {[-0.058, 0.058].map((x) => <mesh key={x} position={[x, 0.008, 0.147]} material={eye}><sphereGeometry args={[0.019, 7, 6]} /></mesh>)}
          <mesh geometry={SHAPE.hair} material={h} position={[0, 0.075, -0.06]} scale={[1.02, 0.85, 0.95]} castShadow />
          <mesh geometry={SHAPE.hair} material={h} position={[0, -0.1, -0.12]} scale={[0.95, 1, 0.55]} castShadow />
          <mesh geometry={SHAPE.beard} material={h} position={[0, -0.13, 0.085]} scale={[1.05, 1.15, 0.72]} castShadow />
        </group>
        <Limb joints={joints} name="armL" at={[-0.28, 0.41, 0]} skin={s} upper={0.25} lower={0.23} r={0.062} />
        <Limb joints={joints} name="armR" at={[0.28, 0.41, 0]} skin={s} upper={0.25} lower={0.23} r={0.062}>
          {hold === 'hammer' && (
            <group position={[0, -0.25, 0.02]}>
              <mesh position-z={0.12} rotation-x={Math.PI / 2} material={wood} castShadow><cylinderGeometry args={[0.024, 0.03, 0.42, 7]} /></mesh>
              <mesh position={[0, -0.02, 0.32]} scale={[0.75, 1.25, 0.75]} geometry={SHAPE.flint} material={flint} castShadow />
            </group>
          )}
          {hold === 'staff' && (
            <group position={[0, -0.25, 0]} ref={set('staff')}>
              <mesh material={wood} castShadow><cylinderGeometry args={[0.022, 0.032, 1.5, 7]} /></mesh>
              <mesh position-y={0.8} scale={[1, 0.85, 1.1]} material={bone} castShadow><icosahedronGeometry args={[0.095, 1]} /></mesh>
              {[-1, 1].map((x) => <mesh key={x} position={[x * 0.1, 0.9, 0]} rotation-z={-x * 0.7} material={bone} castShadow><coneGeometry args={[0.03, 0.22, 6]} /></mesh>)}
            </group>
          )}
          {hold === 'torch' && <Torch />}
        </Limb>
      </group>
    </group>
  )
}

const flameOuter = new MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff5a00', emissiveIntensity: 1.7, flatShading: true })
const flameInner = new MeshStandardMaterial({ color: '#ffd166', emissive: '#ffb020', emissiveIntensity: 1.9, flatShading: true })
export function Flame({ size = 1 }) {
  return (
    <group scale={size}>
      <mesh position-y={0.16} material={flameOuter}><coneGeometry args={[0.13, 0.42, 6]} /></mesh>
      <mesh position={[0.06, 0.1, 0.03]} rotation-z={-0.3} material={flameOuter}><coneGeometry args={[0.08, 0.27, 5]} /></mesh>
      <mesh position={[-0.02, 0.1, 0.09]} material={flameInner}><coneGeometry args={[0.07, 0.24, 5]} /></mesh>
    </group>
  )
}

function Torch() {
  return (
    <group position={[0, -0.25, 0.05]} rotation-x={Math.PI * 0.55}>
      <mesh position-y={0.12} material={wood} castShadow><cylinderGeometry args={[0.032, 0.02, 0.46, 7]} /></mesh>
      <group position-y={0.36}><Flame size={0.75} /></group>
      <pointLight position-y={0.6} color="#ffa040" intensity={2.6} distance={2.6} decay={1.6} />
    </group>
  )
}
