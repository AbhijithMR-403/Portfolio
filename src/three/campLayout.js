import { CatmullRomCurve3, Vector3 } from 'three'

// Camp positions. Stones enter back left, are shaped in the tents, wait at the front and end on the cave wall, back right.
export const TENT_X = [-4.0, -2.35]
export const TENT_Z = 0.25
export const PILE = [-1.05, 0, 2.35]
// The first three are there from the start. The others arrive when the crew grows.
export const WORKER_AT = [[1.1, 1.15], [2.5, 1.15], [3.9, 1.15], [5.3, 1.15], [3.2, -0.25], [4.6, -0.25]]
export const WALL = { x: 2.15, y: 1.38, z: -2.35, width: 4.5, height: 1.9 }
export const INDEX = [-0.55, 0, -1.55]
export const MEMORY = [0.35, 0.95, 1.55].map((x, i) => [x, 0, -0.72 + (i === 1 ? 0.08 : 0)])
export const KEEPER_HOME = [0.95, -1.25]
// The user's walk from the edge of the camp to the record keeper.
export const visit = new CatmullRomCurve3([[-6.3, 0, -0.55], [-4.6, 0, -0.95], [-2.6, 0, -0.95], [-1.4, 0, -0.5]].map((p) => new Vector3(...p)))
export const glyphX = (i, n) => WALL.x + ((i + 0.5) / n - 0.5) * WALL.width * 0.94

const curve = (...p) => new CatmullRomCurve3(p.map((q) => new Vector3(...q)), false, 'catmullrom', 0.3)
const fork = [-3.2, 0.19, -1.55]
const lanes = [
  [[-3.75, 0.62, -2.75], [-3.55, 0.19, -2.3]],
  [[-3.3, 0.62, -2.75], [-3.25, 0.19, -2.3]],
  [[-2.95, 0.62, -2.75], [-3.0, 0.19, -2.3]],
]
export const intake = lanes.map((lane) => TENT_X.map((x) => curve(...lane, fork, [x, 0.19, -0.85], [x, 0.19, 0.1])))
export const toQueue = [
  curve([-4.0, 0.2, 0.5], [-4.0, 0.2, 1.15], [-3.6, 0.2, 2.1], [-2.6, 0.2, 2.4], [-1.65, 0.2, 2.4]),
  curve([-2.35, 0.2, 0.5], [-2.35, 0.2, 1.2], [-2.2, 0.2, 2.1], [-1.65, 0.2, 2.4]),
]
export const trunk = curve([-0.45, 0.2, 2.55], [1.1, 0.2, 2.65], [2.7, 0.2, 2.62], [4.7, 0.2, 2.5], [5.3, 0.2, 2.1])
export const toWorker = WORKER_AT.map(([x, z]) => curve([-0.6, 0.2, 2.5], [x - 0.6, 0.2, 2.62], [x - 0.08, 0.2, 2.35], ...(z < 0 ? [[x, 0.3, 1.5]] : []), [x, 0.38, z + 0.65]))
export const toStore = WORKER_AT.map(([x, z]) => curve([x, 0.42, z + 0.55], [x + 0.4, 0.95, z - 0.25], [x * 0.6 + 0.9, 1.15, Math.min(-0.8, z - 0.9)], [x * 0.75 + 0.35, 0.75, -2.2]))

// Three slabs per layer. A very long queue starts a second stack behind the rocks.
export function pileSlot(place, out) {
  const back = place >= 30
  const index = Math.min(place, 59) % 30
  const wobble = ((index * 37) % 11) / 11 - 0.5
  const layer = Math.floor(index / 3)
  return out.set(PILE[0] + ((index % 3) - 1) * 0.36 + wobble * 0.05, 0.1 + layer * 0.135, PILE[2] + wobble * 0.1 - (back ? 1.05 : 0))
}

// Places outside the camp that the walk visits.
export const PLACES = { share: [-15.5, 0, 0], trail: [-9, 0, 10.5], fire: [0, 0, 8.2] }
