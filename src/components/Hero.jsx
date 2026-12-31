import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createPipeline } from '../lib/pipeline'
import Monitor from './Monitor'
import { person } from '../content'

const Scene = lazy(() => import('../three/Scene'))

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

export default function Hero() {
  const sim = useRef(null)
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const compact = !useMedia('(min-width: 1024px)')
  const clock = useRef(0)
  if (!sim.current) sim.current = createPipeline()
  const area = useRef()
  const [active, setActive] = useState(true)
  const [counts, setCounts] = useState(() => sim.current.counts())

  // Reduced motion: show the finished machine, already at work.
  useEffect(() => {
    if (!still) return
    clock.current = 99
    sim.current = createPipeline({ autoRestart: false })
    sim.current.advance(20)
    setCounts(sim.current.counts())
  }, [still])

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    watch.observe(area.current)
    const timer = setInterval(() => setCounts(sim.current.counts()), 200)
    return () => { watch.disconnect(); clearInterval(timer) }
  }, [])

  const act = (change, skip = 8) => () => { change(); if (still) sim.current.advance(skip); setCounts(sim.current.counts()) }
  const rebuild = act(() => { sim.current = createPipeline({ autoRestart: !still }); clock.current = still ? 99 : 0 }, 20)

  return (
    <section ref={area} className="hero relative isolate overflow-hidden px-5 pb-12 pt-24 lg:grid lg:min-h-[max(100svh,43rem)] lg:grid-cols-[minmax(0,27rem)_1fr] lg:content-between lg:gap-y-8 lg:px-[4.5vw] lg:pb-8 lg:pt-[clamp(2rem,11vh,7rem)]">
      <div className="relative z-10 lg:col-start-1">
        <h1 className="text-[clamp(3.25rem,min(6.6vw,11.5vh),7rem)] font-bold leading-[0.93] tracking-[-0.035em]">{person.name}</h1>
        <p className="mt-5 text-[clamp(1.375rem,1.8vw,1.75rem)] font-semibold leading-tight">{person.role}</p>
        <p className="mt-3 max-w-[36ch] text-[1.0625rem] leading-relaxed text-soft">{person.intro}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="btn btn-main" href="#work">See my work</a>
          <a className="btn btn-quiet" href={`mailto:${person.email}`}>Email me</a>
        </div>
      </div>

      <div className="relative -mx-5 h-[33rem] md:h-[44rem] lg:absolute lg:inset-0 lg:mx-0 lg:h-auto">
        <Suspense fallback={null}><Scene sim={sim} clock={clock} active={active} still={still} compact={compact} version={`${counts.received}-${counts.running}-${counts.stored}`} /></Suspense>
      </div>

      <div className="relative z-10 lg:col-start-1">
        <Monitor
          counts={counts} still={still} onRebuild={rebuild}
          onStop={act(() => sim.current.stopWorker())}
          onRestart={act(() => sim.current.restartWorkers(), 25)}
        />
      </div>
    </section>
  )
}
