import { useEffect, useRef, useState } from 'react'
import { duskAt, nightAt, progress, smooth } from '../lib/journey'

// Turns page scroll into a position along the walk. The scene reads the ref every frame; CSS reads the variables.
export function useJourney(root, compact) {
  const walk = useRef(0)
  const [stop, setStop] = useState(0)
  useEffect(() => {
    const el = root.current
    let rests = [[0, 0], [1, 1]]
    let frame = 0
    const apply = () => {
      frame = 0
      const p = progress(rests, window.scrollY)
      walk.current = p
      el.style.setProperty('--sink', smooth(0.02, 0.5, p).toFixed(3))
      el.style.setProperty('--sun', Math.min(1, p / 4).toFixed(3))
      el.style.setProperty('--dusk', duskAt(p).toFixed(3))
      el.style.setProperty('--night', nightAt(p).toFixed(3))
      setStop(p < 0.4 ? 0 : Math.max(1, Math.round(p)))
    }
    const measure = () => {
      const vh = window.innerHeight
      const stage = compact ? el.querySelector('.stage').offsetHeight : 0
      const line = stage + (vh - stage) / 2
      const reach = (vh - stage) * 0.36
      const box = (node) => { const r = node.getBoundingClientRect(); return [r.top + window.scrollY, r.height] }
      const [panelTop, panelHeight] = box(el.querySelector('[data-panel]'))
      const first = compact ? Math.max(0, panelTop + panelHeight - vh) : vh * 0.06
      rests = [[0, first], ...[...el.querySelectorAll('[data-stop]')].map((card) => {
        const [top, height] = box(card)
        const edge = Math.min(height / 2, reach)
        return [top + edge - line, top + height - edge - line]
      })]
      apply()
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(apply) }
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(el)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
    }
  }, [root, compact])
  return { walk, stop }
}
