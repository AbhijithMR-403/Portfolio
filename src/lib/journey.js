// The walk through the camp. `p` is the position along it: 0 is the first screen, 1 the first stop, and so on.
export const STOPS = ['hero', 'work', 'webhooks', 'ctpaste', 'navigo', 'ai', 'experience', 'skills', 'community', 'contact']

export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

// Each rest is [from, to] in page scroll. Inside a rest the camera holds still; between two it travels.
export function progress(rests, y) {
  if (y <= rests[0][1]) return 0
  for (let i = 1; i < rests.length; i += 1) {
    if (y < rests[i][0]) return i - 1 + (y - rests[i - 1][1]) / Math.max(1, rests[i][0] - rests[i - 1][1])
    if (y <= rests[i][1]) return i
  }
  return rests.length - 1
}

export const nightAt = (p) => smooth(4.1, 4.75, p)
export const duskAt = (p) => smooth(1.6, 3.9, p)
