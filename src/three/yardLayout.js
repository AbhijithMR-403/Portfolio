import { CatmullRomCurve3, Vector3 } from 'three'

// Shipyard positions. Timber enters back left, is sawn on the left, waits at the front, and joins the ship on the right.
export const FORK = [-3.35, 0.36, -1.75]
export const MILL_X = [-4.05, -2.5]
export const MILL_Z = 0.3
export const STACK = [-1.35, 0, 2.55]
export const WORKER_X = [0.55, 2.0, 3.45]
export const WORKER_Z = 0.0
export const SHIP = [1.75, 0.3, -1.75]

const curve = (...p) => new CatmullRomCurve3(p.map((q) => new Vector3(...q)), false, 'catmullrom', 0.3)

const lanes = [
  [[-4.7, 0.62, -3.75], [-4.45, 0.58, -3.0], [-3.8, 0.45, -2.3]],
  [[-3.6, 0.62, -3.85], [-3.55, 0.56, -3.0], [-3.4, 0.45, -2.3]],
  [[-2.5, 0.62, -3.75], [-2.7, 0.58, -3.0], [-3.1, 0.45, -2.3]],
]
export const slides = lanes.map((l) => curve(...l, FORK))
export const branches = MILL_X.map((x) => curve(FORK, [x, 0.34, -0.95], [x, 0.34, -0.35]))
export const intake = lanes.map((l) => MILL_X.map((x) => curve(...l, FORK, [x, 0.34, -0.95], [x, 0.34, -0.3], [x, 0.34, 0.2])))

export const millOut = curve([-4.05, 0.34, 1.0], [-3.95, 0.34, 1.9], [-3.3, 0.34, 2.5], [-2.5, 0.34, 2.55], [-2.0, 0.34, 2.55])
export const millOutB = curve([-2.5, 0.34, 1.0], [-2.5, 0.34, 1.7], [-2.35, 0.34, 2.3], [-2.0, 0.34, 2.55])
export const toQueue = [
  curve([-4.05, 0.38, 0.5], [-4.05, 0.38, 1.0], [-3.95, 0.38, 1.9], [-3.3, 0.38, 2.5], [-2.5, 0.38, 2.55], [-2.0, 0.42, 2.55]),
  curve([-2.5, 0.38, 0.5], [-2.5, 0.38, 1.0], [-2.5, 0.38, 1.7], [-2.35, 0.38, 2.3], [-2.0, 0.42, 2.55]),
]
export const trunk = curve([-0.7, 0.34, 2.45], [0.2, 0.34, 2.3], [1.6, 0.34, 2.2], [3.0, 0.34, 2.0], [3.45, 0.34, 1.4], [3.45, 0.34, 0.75])
export const spurs = WORKER_X.slice(0, 2).map((x) => curve([x - 0.45, 0.34, 2.27], [x - 0.08, 0.34, 1.9], [x, 0.34, 1.3], [x, 0.34, 0.75]))
export const toWorker = [
  curve([-0.7, 0.38, 2.45], [0.1, 0.38, 2.3], [0.47, 0.38, 1.9], [0.55, 0.38, 1.3], [0.55, 0.4, 0.72]),
  curve([-0.7, 0.38, 2.45], [0.2, 0.38, 2.3], [1.55, 0.38, 2.2], [1.92, 0.38, 1.8], [2.0, 0.38, 1.3], [2.0, 0.4, 0.72]),
  curve([-0.7, 0.38, 2.45], [0.2, 0.38, 2.3], [1.6, 0.38, 2.2], [3.0, 0.38, 2.0], [3.45, 0.38, 1.4], [3.45, 0.4, 0.72]),
]
export const toStore = WORKER_X.map((x) => curve([x, 0.55, 0.5], [x + 0.1, 1.5, 0.15], [x + 0.15, 1.7, -0.35], [x + 0.15, 1.35, -0.75]))

// Two planks per layer.
export function stackSlot(index, out) {
  const wobble = ((index * 37) % 11) / 11 - 0.5
  return out.set(STACK[0] + wobble * 0.08, 0.25 + Math.floor(index / 2) * 0.105, STACK[2] - 0.16 + (index % 2) * 0.32)
}

// Hull surface. u runs stern to bow (-1..1), v runs keel to rail (0..1), side is +1 or -1.
export const HULL_LENGTH = 2.75
export function hull(u, v, side, out) {
  const beam = 1.0 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.75)
  const low = 0.42 * Math.pow(Math.abs(u), 3)
  const rail = 1.45 + 0.5 * u * u + (u > 0 ? 0.45 * Math.pow(u, 3) : 0.12 * u * u)
  return out.set(u * HULL_LENGTH + (u > 0 ? 0.55 : -0.12) * v * Math.pow(Math.abs(u), 3), low + (rail - low) * v, side * beam * Math.pow(v, 0.52))
}
