import { MeshStandardMaterial } from 'three'

// Materials and brushes used in more than one part of the camp.
const mat = (color, extra) => new MeshStandardMaterial({ color, roughness: 0.92, flatShading: true, ...extra })
export const M = {
  path: mat('#a8743f'), rock: mat('#8d8074'), rockDark: mat('#6a5d54'), rockWarm: mat('#a18a74'),
  raw: mat('#978c82'), slab: mat('#bfa67c'), wood: mat('#5b3a22'), log: mat('#7a5030'), bone: mat('#eadfc6'),
  hide: mat('#a06a3c'), hole: mat('#1a100b'),
  mammoth: mat('#5a3623'), mammothDark: mat('#432719'), leaf: mat('#5f7038'), smoke: mat('#5d534e', { transparent: true, opacity: 0.75 }),
}

export const PAINT = { red: '#7d3a22', black: '#3a2219' }
export function paint(ctx, glyph, x, y, size, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 100, size / 100)
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = 6.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.fill(new Path2D(glyph.fill))
  ctx.stroke(new Path2D(glyph.fill))
  if (glyph.stroke) ctx.stroke(new Path2D(glyph.stroke))
  ctx.restore()
}
export function speckle(ctx, w, h, n) {
  for (let i = 0; i < n; i += 1) {
    const r = (k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 9871.3; return v - Math.floor(v) }
    ctx.fillStyle = r(1) > 0.5 ? 'rgba(255,238,205,0.10)' : 'rgba(70,35,15,0.09)'
    ctx.beginPath()
    ctx.ellipse(r(2) * w, r(3) * h, 6 + r(4) * 60, 4 + r(5) * 26, r(6) * 3, 0, 7)
    ctx.fill()
  }
}
