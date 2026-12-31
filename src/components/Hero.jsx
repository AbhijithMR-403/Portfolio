import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createPipeline } from '../lib/pipeline'
import { createRecords } from '../lib/records'
import FindRecord from './FindRecord'
import Monitor from './Monitor'
import Panel from './Panel'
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
  const records = useRef(null)
  if (!records.current) records.current = createRecords()
  const area = useRef()
  const [view, setView] = useState('queue')
  const [found, setFound] = useState(() => records.current.view())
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
    const timer = setInterval(() => {
      setCounts(sim.current.counts())
      setFound((old) => (old.step === records.current.step && old.record === records.current.record ? old : records.current.view()))
    }, 200)
    return () => { watch.disconnect(); clearInterval(timer) }
  }, [])

  const act = (change, skip = 8) => () => { change(); if (still) sim.current.advance(skip); setCounts(sim.current.counts()) }
  const show = (next) => {
    if (next === view) return
    records.current.setAuto(next === 'queue')
    setFound(records.current.view())
    setView(next)
  }
  const ask = (id) => {
    records.current.ask(id)
    if (still) records.current.finish()
    setFound(records.current.view())
  }
  const rebuild = act(() => { sim.current = createPipeline({ autoRestart: !still }); clock.current = still ? 99 : 0 }, 20)

  return (
    <section ref={area} className="hero relative isolate overflow-hidden pt-20 lg:h-[100svh] lg:min-h-[42rem] lg:pt-0">
      <div className="sun" aria-hidden="true" />
      {/* The name sits behind the scene, so the cave rises in front of it. */}
      <h1 className="hero-name relative px-5 lg:absolute lg:inset-x-0 lg:top-[2vh] lg:px-0 lg:text-center">{person.name}</h1>

      <div className="pointer-events-none relative z-20 mt-5 px-5 lg:absolute lg:left-[4vw] lg:top-[calc(3.5vh+min(14.6vw,25vh)*0.98)] lg:mt-0 lg:w-[18rem] lg:px-0">
        <p className="text-[1.375rem] font-semibold leading-tight lg:text-[1.5rem]">{person.role}</p>
        <p className="mt-3 max-w-[36ch] leading-relaxed text-soft lg:leading-snug">{person.intro}</p>
        <div className="pointer-events-auto mt-5 flex flex-wrap gap-3">
          <a className="btn btn-main" href="#work">See my work</a>
          <a className="btn btn-quiet" href={`mailto:${person.email}`}>Email me</a>
        </div>
      </div>

      <div className="hero-scene relative z-10 mt-2 h-[25rem] md:h-[36rem] lg:absolute lg:inset-0 lg:m-0 lg:h-auto">
        <Suspense fallback={null}><Scene sim={sim} records={records} view={view} found={found} clock={clock} active={active} still={still} compact={compact} version={`${counts.received}-${counts.running}-${counts.stored}-${found.record}-${found.step}-${view}`} /></Suspense>
      </div>

      <div className="relative z-20 px-5 pb-8 lg:absolute lg:inset-x-[4vw] lg:bottom-[3vh] lg:p-0">
        <Panel
          view={view} onView={show}
          queue={<Monitor
            counts={counts} reads={found} still={still} onRebuild={rebuild}
            onStop={act(() => sim.current.stopWorker())}
            onRestart={act(() => sim.current.restartWorkers(), 25)}
          />}
          find={<FindRecord found={found} onAsk={ask} />}
        />
      </div>
    </section>
  )
}
