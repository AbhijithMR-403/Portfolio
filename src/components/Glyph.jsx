export function Glyph({ glyph, className }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={glyph.fill} />{glyph.stroke && <path d={glyph.stroke} fill="none" />}
    </svg>
  )
}
