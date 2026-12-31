import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createPipeline } from '../lib/pipeline'
import { createRecords } from '../lib/records'
import FindRecord from './FindRecord'
import Chapters from './Chapters'
import Menu from './Menu'
import Monitor from './Monitor'
import SceneGuard, { canDraw } from './SceneGuard'
import { useJourney } from './useJourney'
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
  const name = useRef()
  const { walk, stop } = useJourney(area, compact)
  const [drawable, setDrawable] = useState(canDraw)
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
    <div ref={area} className={`journey ${drawable ? '' : 'journey-flat'}`}>
      <Menu stop={stop} />
      <div className="stage">
        <div className="sky" aria-hidden="true"><div className="sun" /><div className="sky-dusk" /><div className="sky-night" /></div>
        {/* The name sits behind the scene and sinks behind the mountains as the walk begins. */}
        <h1 ref={name} className="hero-name absolute inset-x-5 top-9 md:top-0 lg:inset-x-0 lg:top-[2vh] lg:text-center"><span>{person.name}</span></h1>
        <div className="absolute inset-0">
          {drawable && (
            <SceneGuard onFail={() => setDrawable(false)}>
              <Suspense fallback={null}><Scene name={name} walk={walk} away={stop > 0} sim={sim} records={records} view={view} found={found} clock={clock} active={active} still={still} compact={compact} crew={counts.crew} version={`${counts.received}-${counts.running}-${counts.crew}-${counts.stored}-${found.record}-${found.step}-${view}-${stop}`} /></Suspense>
            </SceneGuard>
          )}
        </div>
      </div>

      <div className="hero">
        <div className="hero-words">
          <p className="text-[1.375rem] font-semibold leading-tight lg:text-[1.5rem]">{person.role}</p>
          <p className="mt-3 max-w-[36ch] leading-relaxed text-soft lg:leading-snug">{drawable ? person.intro : person.plainIntro}</p>
          <div className="pointer-events-auto mt-5 flex flex-wrap gap-3">
            <a className="btn btn-main" href="#work">See my work</a>
            <a className="btn btn-quiet" href={`mailto:${person.email}`}>Email me</a>
          </div>
        </div>
        <div data-panel className="hero-panel">
          {drawable && <Panel
            view={view} onView={show}
            queue={<Monitor
              counts={counts} reads={found} still={still} onRebuild={rebuild}
              onStop={act(() => sim.current.stopWorker())}
              onRate={(step) => act(() => sim.current.changeRate(step))()}
              onCrew={(step) => act(() => (step > 0 ? sim.current.addWorker() : sim.current.removeWorker()))()}
              onRestart={act(() => sim.current.restartWorkers(), 25)}
            />}
            find={<FindRecord found={found} onAsk={ask} />}
          />}
        </div>
      </div>

      <Chapters />
    </div>
  )
}
