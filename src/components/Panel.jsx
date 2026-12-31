import { useRef } from 'react'

const TABS = [['queue', 'Queue monitoring'], ['find', 'Find a record']]

// Both views stay in the same grid cell, so switching never changes the panel's height.
export default function Panel({ view, onView, queue, find }) {
  const buttons = useRef({})
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const other = view === 'queue' ? 'find' : 'queue'
    onView(other)
    buttons.current[other].focus()
  }
  return (
    <div className="rounded-xl bg-ink p-4 text-white lg:flex lg:gap-6">
      <div role="tablist" aria-label="What to watch" className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-white/10 p-1 lg:mb-0 lg:w-44 lg:shrink-0 lg:grid-cols-1">
        {TABS.map(([id, label]) => (
          <button
            key={id} ref={(b) => { buttons.current[id] = b }} type="button" role="tab" id={`tab-${id}`} aria-controls={`view-${id}`}
            aria-selected={view === id} tabIndex={view === id ? 0 : -1} className="tab" onClick={() => onView(id)} onKeyDown={onKeyDown}
          >{label}</button>
        ))}
      </div>
      <div className="grid min-w-0 flex-1 lg:items-center">
        {[['queue', queue], ['find', find]].map(([id, content]) => (
          <div key={id} role="tabpanel" id={`view-${id}`} aria-labelledby={`tab-${id}`} className={`col-start-1 row-start-1 min-w-0 ${view === id ? '' : 'invisible'}`}>{content}</div>
        ))}
      </div>
    </div>
  )
}
