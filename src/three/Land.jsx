/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferGeometry, Color, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three'
import { Mammoth, Rock } from './Camp'
import { PLACES } from './campLayout'
import { nightAt, smooth } from '../lib/journey'

const noise = (x, z) => Math.sin(x * 1.7 + z * 0.6) * 0.5 + Math.sin(x * 0.55 - z * 1.9) * 0.5

// Open ground that fades into the haze behind the camp, so the page's sky shows through.
function groundGeometry() {
  const g = new PlaneGeometry(76, 38, 114, 76).rotateX(-Math.PI / 2).translate(0, 0, 7).toNonIndexed()
  const p = g.attributes.position
  const colors = []
  const a = new Color('#7a7a3c')
  const b = new Color('#94813f')
  const c = new Color()
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i)
    const z = p.getZ(i)
    // Flat where people work, rolling further out.
    const out = Math.min(smooth(6.6, 13, Math.hypot(x, z * 1.5)), ...Object.values(PLACES).map((q) => smooth(4.2, 7.5, Math.hypot(x - q[0], z - q[2]))))
    p.setY(i, -0.01 + noise(x, z) * 0.35 * out + out * 0.12)
    c.copy(a).lerp(b, 0.5 + noise(x * 0.6, z * 0.6) * 0.5)
    colors.push(c.r, c.g, c.b, smooth(-10.5, -4.8, z + noise(x, 0) * 0.5))
  }
  g.setAttribute('color', new Float32BufferAttribute(colors, 4))
  g.computeVertexNormals()
  return g
}
const groundMaterial = new MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1, flatShading: true })

// A mountain range: solid down to its foot, so the name behind it stays hidden, then dissolving into mist.
function ridgeGeometry(width, base, height, seed, color) {
  const n = 46
  const top = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const big = Math.abs(Math.sin(t * 9 + seed)) * 0.6 + Math.abs(Math.sin(t * 21 + seed * 2.3)) * 0.28 + Math.abs(Math.sin(t * 47 + seed * 5)) * 0.12
    return [(t - 0.5) * width, base + height * big]
  })
  return rangeGeometry(top, base, base - height * 0.55, color)
}

// `slant` leans the folds, `haze` is how far the foot fades into mist.
function rangeGeometry(top, base, low, color, { slant = 0, haze = 0.55 } = {}) {
  const footX = (i) => top[i][0] + (i % 2 ? slant : -slant * 0.6)
  const position = []
  const colors = []
  const lit = new Color(color)
  const dark = new Color(color).multiplyScalar(0.86)
  const mist = new Color('#edbf8a')
  const push = (x, y, alpha, c) => { position.push(x, y, 0); colors.push(c.r, c.g, c.b, alpha) }
  for (let i = 0; i < top.length - 1; i += 1) {
    const [x0, y0] = top[i]
    const [x1, y1] = top[i + 1]
    const c = y1 > y0 ? lit : dark
    const foot = c.clone().lerp(mist, haze)
    const f0 = footX(i)
    const f1 = footX(i + 1)
    push(f0, base, 1, foot); push(f1, base, 1, foot); push(x1, y1, 1, c)
    push(f0, base, 1, foot); push(x1, y1, 1, c); push(x0, y0, 1, c)
    push(f0, low, 0, foot); push(f1, low, 0, foot); push(f1, base, 1, foot)
    push(f0, low, 0, foot); push(f1, base, 1, foot); push(f0, base, 1, foot)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 4))
  return g
}
// The range in front of the name, drawn to fit the letters of "Abhijith M R": peaks hide their feet,
// valleys leave the tail of the j and the leg of the R readable. x runs from 0 to 1 across the name,
// y is in capital letter heights above the baseline.
const NAME_RANGE = [
  [-1.6, 0.3], [-1.3, -0.1], [-1.0, 0.35], [-0.72, 0], [-0.5, 0.3], [-0.32, -0.05], [-0.17, 0.24], [-0.06, -0.04], [0.05, 0.21], [0.13, 0.06], [0.2, 0.27],
  [0.25, 0.1], [0.295, 0.3], [0.345, 0.06], [0.375, -0.33], [0.4, -0.4], [0.425, -0.33], [0.465, 0.03], [0.51, 0.18], [0.545, 0.08], [0.6, 0.34],
  [0.66, 0.1], [0.7, 0.18], [0.76, 0.42], [0.83, 0.17], [0.88, 0.04], [0.94, 0.16], [1.0, 0.06], [1.09, 0.4], [1.2, 0.08], [1.34, 0.36], [1.55, 0], [1.8, 0.4], [2.1, 0], [2.5, 0.35],
]
const DEPTH = 50
function NameRange({ name, walk }) {
  const mesh = useRef()
  const box = useRef(null)
  const { size, gl, invalidate } = useThree()
  const geometry = useMemo(() => rangeGeometry(NAME_RANGE, -0.72, -1.7, '#dfa56f', { slant: 0.026, haze: 1 }), [])
  useEffect(() => {
    // Where the letters are, relative to the canvas. Measured again once the font has loaded.
    const measure = () => {
      if (!name.current) return
      const range = document.createRange()
      range.selectNodeContents(name.current)
      const text = range.getBoundingClientRect()
      const canvas = gl.domElement.getBoundingClientRect()
      const font = parseFloat(getComputedStyle(name.current).fontSize)
      const top = name.current.getBoundingClientRect().top + parseFloat(getComputedStyle(name.current).paddingTop)
      box.current = { left: text.left - canvas.left, width: text.width, base: top - canvas.top + font * 0.81, cap: font * 0.695 }
      invalidate()
    }
    measure()
    document.fonts.ready.then(measure)
  }, [name, size, gl, invalidate])
  const corner = useMemo(() => new Vector3(), [])
  // Runs after the camera has moved, so the range stays fixed to the name in every view.
  useFrame(({ camera }) => {
    const b = box.current
    // It leaves with the name, once the walk begins.
    nameMaterial.opacity = 1 - smooth(0.25, 0.7, walk.current)
    mesh.current.visible = Boolean(b) && nameMaterial.opacity > 0
    if (!mesh.current.visible) return
    camera.updateMatrixWorld()
    const e = camera.projectionMatrix.elements
    const toX = (px) => (((px / size.width) * 2 - 1 + e[8]) * DEPTH) / e[0]
    const toY = (px) => ((1 - (px / size.height) * 2 + e[9]) * DEPTH) / e[5]
    corner.set(toX(b.left), toY(b.base), -DEPTH)
    mesh.current.position.copy(camera.localToWorld(corner))
    mesh.current.quaternion.copy(camera.quaternion)
    mesh.current.scale.set(toX(b.left + b.width) - toX(b.left), toY(b.base - b.cap) - toY(b.base), 1)
  })
  return <mesh ref={mesh} geometry={geometry} material={nameMaterial} renderOrder={-6} frustumCulled={false} />
}
const ridgeMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })
const nameMaterial = ridgeMaterial.clone()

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

const DAY = new Color('#ffffff')
const NIGHT = new Color('#3b3a63')
export function Land({ still, name, walk }) {
  useFrame(() => { ridgeMaterial.color.lerpColors(DAY, NIGHT, nightAt(walk.current)) })
  const ground = useMemo(groundGeometry, [])
  const ridges = useMemo(() => [
    { z: -26, g: ridgeGeometry(110, -5.6, 3.7, 1.1, '#e3ad78') },
    { z: -20, g: ridgeGeometry(100, -4.9, 3.6, 4.2, '#cf9060') },
    { z: -14, g: ridgeGeometry(90, -3.4, 2.0, 2.4, '#b1794a') },
  ], [])
  return (
    <>
      <NameRange name={name} walk={walk} />
      {ridges.map(({ z, g }, i) => <mesh key={z} geometry={g} material={ridgeMaterial} position-z={z} renderOrder={-12 + i} />)}
      <mesh geometry={ground} material={groundMaterial} receiveShadow renderOrder={-5} />
      {TREES.map(([x, z, s], i) => <Tree key={i} at={[x, 0, z]} size={s} turn={i * 1.3} />)}
      {BOULDERS.map(([x, z, s], i) => <Rock key={i} kind={i % 4} position={[x, s * 0.14, z]} scale={[s, s * 0.75, s]} rotation-y={i * 2.1} />)}
      <group position={[8.2, 0, -4.9]} rotation-y={-1.2} scale={0.8}><Mammoth still={still} /></group>
      <group position={[9.9, 0, -5.4]} rotation-y={-1.0} scale={0.5}><Mammoth still={still} /></group>
    </>
  )
}
