/* eslint-disable react/no-unknown-property */
import { useMemo } from 'react'
import { BufferGeometry, Color, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } from 'three'
import { Mammoth, Rock } from './Camp'

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const noise = (x, z) => Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(x * 0.55 - z * 1.9) * 0.5

// Open ground that fades into the haze behind the camp, so the page's sky shows through.
function groundGeometry() {
  const g = new PlaneGeometry(64, 30, 96, 60).rotateX(-Math.PI / 2).translate(0, 0, 3).toNonIndexed()
  const p = g.attributes.position
  const colors = []
  const a = new Color('#7a7a3c')
  const b = new Color('#94813f')
  const c = new Color()
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i)
    const z = p.getZ(i)
    // Flat where people work, rolling further out.
    const out = smooth(6.6, 13, Math.hypot(x, z * 1.5))
    p.setY(i, -0.01 + noise(x, z) * 0.35 * out + out * 0.12)
    c.copy(a).lerp(b, 0.5 + noise(x * 0.6, z * 0.6) * 0.5)
    colors.push(c.r, c.g, c.b, smooth(-10.5, -4.8, z + noise(x, 0) * 0.5))
  }
  g.setAttribute('color', new Float32BufferAttribute(colors, 4))
  g.computeVertexNormals()
  return g
}
const groundMaterial = new MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1, flatShading: true })

// A mountain range: solid at the peaks, dissolving into mist below.
function ridgeGeometry(width, base, height, seed, color) {
  const n = 46
  const top = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const big = Math.abs(Math.sin(t * 9 + seed)) * 0.6 + Math.abs(Math.sin(t * 21 + seed * 2.3)) * 0.28 + Math.abs(Math.sin(t * 47 + seed * 5)) * 0.12
    return [(t - 0.5) * width, base + height * big]
  })
  const position = []
  const colors = []
  const lit = new Color(color)
  const dark = new Color(color).multiplyScalar(0.86)
  const push = (x, y, alpha, c) => { position.push(x, y, 0); colors.push(c.r, c.g, c.b, alpha) }
  for (let i = 0; i < n; i += 1) {
    const [x0, y0] = top[i]
    const [x1, y1] = top[i + 1]
    const c = y1 > y0 ? lit : dark
    const low = base - height * 0.55
    push(x0, low, 0, c); push(x1, low, 0, c); push(x1, y1, 1, c)
    push(x0, low, 0, c); push(x1, y1, 1, c); push(x0, y0, 1, c)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 4))
  return g
}
const ridgeMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })

const pine = new MeshStandardMaterial({ color: '#4d5a2c', roughness: 0.95, flatShading: true })
const bark = new MeshStandardMaterial({ color: '#54341f', roughness: 0.95, flatShading: true })
const Tree = ({ at, size = 1, turn = 0 }) => (
  <group position={at} scale={size} rotation-y={turn}>
    <mesh position-y={0.3} material={bark} castShadow><cylinderGeometry args={[0.07, 0.11, 0.7, 6]} /></mesh>
    {[[0.95, 0.62, 0.95], [1.5, 0.48, 0.85], [2.0, 0.32, 0.75]].map(([y, r, h], i) => (
      <mesh key={y} position-y={y} rotation-y={i} material={pine} castShadow><coneGeometry args={[r, h, 7]} /></mesh>
    ))}
  </group>
)

const TREES = [
  [-7.2, 0.4, 0.8], [-8.5, 1.3, 1.0], [-9.6, 2.9, 1.2], [-6.7, 3.6, 0.75], [-11.4, 1.6, 1.0], [-7.9, 4.4, 0.9],
  [6.6, -2.9, 1.15], [7.9, -1.5, 1.45], [9.4, -3.3, 1.25], [9.0, 1.0, 1.55], [10.9, -0.6, 1.7], [7.4, 3.6, 0.95], [12.6, 1.8, 1.8], [11.6, -3.9, 1.3],
]
const BOULDERS = [[-6.5, 1.9, 0.9], [-7.9, 3.2, 1.3], [6.5, -1.2, 0.8], [7.0, 2.4, 0.7], [8.4, 3.0, 1.4], [-6.3, -2.4, 0.7], [10.3, 3.2, 1.1], [-11.0, 3.6, 1.6]]

export function Land({ still }) {
  const ground = useMemo(groundGeometry, [])
  const ridges = useMemo(() => [
    { z: -26, g: ridgeGeometry(78, -5.6, 3.7, 1.1, '#e3ad78') },
    { z: -20, g: ridgeGeometry(66, -4.9, 3.0, 4.2, '#cf9060') },
    { z: -14, g: ridgeGeometry(54, -3.4, 2.0, 2.4, '#b1794a') },
  ], [])
  return (
    <>
      {ridges.map(({ z, g }, i) => <mesh key={z} geometry={g} material={ridgeMaterial} position-z={z} renderOrder={-10 + i} />)}
      <mesh geometry={ground} material={groundMaterial} receiveShadow renderOrder={-5} />
      {TREES.map(([x, z, s], i) => <Tree key={i} at={[x, 0, z]} size={s} turn={i * 1.3} />)}
      {BOULDERS.map(([x, z, s], i) => <Rock key={i} kind={i % 4} position={[x, s * 0.14, z]} scale={[s, s * 0.75, s]} rotation-y={i * 2.1} />)}
      <group position={[8.2, 0, -4.9]} rotation-y={-1.2} scale={0.8}><Mammoth still={still} /></group>
      <group position={[9.9, 0, -5.4]} rotation-y={-1.0} scale={0.5}><Mammoth still={still} /></group>
    </>
  )
}
