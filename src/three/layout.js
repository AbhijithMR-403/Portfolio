import { CatmullRomCurve3, Vector3 } from 'three'

// All positions of the tower, in one place. Events fall: right, left, right, left.
export const GATE = [-0.9, 5.85, 0]
export const APP_X = [1.1, 2.55]
export const APP_Y = 4.86
export const HOPPER = [-1.75, 3.0, 0.2]
export const WORKER_X = [0.2, 1.5, 2.8]
export const WORKER_Y = 1.25
export const STORE = [-1.75, 0, 0.2]
export const BASE_Y = -0.5

const curve = (...points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.35)

const lanes = [
  [[-3.1, 6.95, -0.95], [-2.5, 6.6, -0.8], [-1.7, 6.15, -0.25]],
  [[-3.4, 6.75, 0], [-2.6, 6.45, 0], [-1.7, 6.13, 0]],
  [[-3.1, 6.95, 0.95], [-2.5, 6.6, 0.8], [-1.7, 6.15, 0.25]],
]
const gate = [-0.9, 5.85, 0]
export const chutes = lanes.map((lane) => curve(...lane, gate))
export const appFeed = curve(gate, [-0.1, 5.68, 0], [1.1, 5.61, 0], [2.55, 5.56, 0])
// intake[lane][app]
export const intake = lanes.map((lane) => APP_X.map((x) =>
  curve(...lane, gate, [-0.1, 5.68, 0], ...(x > 2 ? [[1.1, 5.61, 0]] : []), [x - 0.12, 5.57, 0], [x, 5.2, 0])))
const intoQueue = [[-0.2, 4.2, 0.2], [-1, 4.1, 0.2], [-1.55, 3.95, 0.2], [-1.75, 3.55, 0.2]]
export const appOut = curve([2.7, 4.3, 0.2], [1.1, 4.26, 0.2], ...intoQueue)
export const toQueue = APP_X.map((x) =>
  curve([x, 4.55, 0.2], [x - 0.12, 4.32, 0.2], ...(x > 2 ? [[1.1, 4.26, 0.2]] : [[x - 0.5, 4.25, 0.2]]), ...intoQueue))
export const feed = curve([-1.75, 2.12, 0.2], [-1.45, 2.03, 0.2], [-0.6, 2.0, 0.2], [1.2, 1.96, 0.2], [2.8, 1.92, 0.2])
export const toWorker = WORKER_X.map((x) =>
  curve([-1.75, 2.12, 0.2], [-1.45, 2.03, 0.2], [-0.6, 2.0, 0.2], ...(x > 1 ? [[x - 0.6, 1.95, 0.2]] : []), [x - 0.12, 1.92, 0.2], [x, 1.6, 0.2]))
export const collect = curve([2.95, 0.6, 0.2], [1.5, 0.56, 0.2], [0, 0.52, 0.2], [-1.0, 0.5, 0.2])
export const toStore = WORKER_X.map((x) =>
  curve([x, 0.85, 0.2], [x - 0.12, 0.6, 0.2], [x - 0.6, 0.55, 0.2], [-0.9, 0.51, 0.2], [-1.5, 0.48, 0.2], [-1.75, 0.2, 0.2]))

// Six events per layer, six layers.
export function queueSlot(index, out) {
  const layer = Math.floor(index / 6)
  const cell = index % 6
  const wobble = ((index * 37) % 11) / 11 - 0.5
  return out.set(
    HOPPER[0] - 0.3 + (cell % 3) * 0.3 + wobble * 0.05,
    HOPPER[1] - 0.62 + layer * 0.265 + wobble * 0.04,
    HOPPER[2] - 0.16 + Math.floor(cell / 3) * 0.32,
  )
}
