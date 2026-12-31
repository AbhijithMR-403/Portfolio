import { GLYPHS } from '../lib/glyphs'
import { FROM_DISK, FROM_MEMORY } from '../lib/records'
import { Glyph } from './Glyph'

const STEPS = [['ask', 'Ask'], ['plan', 'Plan'], ['index', 'Index'], ['memory', 'Memory'], ['disk', 'Disk'], ['answer', 'Answer']]

function message({ step, record, hit }) {
  const glyph = GLYPHS.find((g) => g.id === record)
  const name = glyph?.name.toLowerCase()
  switch (step) {
    case 'ask': return `A user asks for the ${name}. The app sends Postgres a query.`
    case 'plan': return `Postgres plans the quickest way to find the ${name}.`
    case 'index': return `The index says where it is: painting ${glyph.row} on the wall.`
    case 'memory': return 'Is it already in memory? He checks the stones by the fire.'
    case 'disk': return 'Not in memory, so he walks to the wall. This is a disk read.'
    case 'load': return 'He copies it onto a stone by the fire, ready for next time.'
    case 'answer': return hit
      ? 'Found in memory. No walk to the wall, so it was faster.'
      : 'Found on disk. Ask for it again and it comes from memory.'
    default: return 'Pick a painting, then pick it again. See why the second request is faster.'
  }
}

// The point of the demo: the same request, with and without the walk to the disk.
function note({ step, hit }) {
  if (step !== 'answer') return 'Simplified from how Postgres works.'
  const disk = `Disk: ${FROM_DISK.toFixed(1)} s.`
  return hit ? `${disk} Memory: ${FROM_MEMORY.toFixed(1)} s. Slowed down to watch.` : `${disk} Slowed down to watch.`
}

// What goes into Postgres and what comes back.
function Data({ step, record, hit }) {
  const glyph = GLYPHS.find((g) => g.id === record)
  const done = step === 'answer'
  const cells = glyph && done ? [glyph.row, glyph.id, glyph.paint] : ['', '', '']
  return (
    <div className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-[0.8125rem] leading-snug lg:mt-0">
      <code className="block font-mono text-[0.75rem] text-white">
        SELECT * FROM paintings<br />WHERE name = {glyph ? <span className="text-[#ffb184]">&apos;{glyph.id}&apos;</span> : '…'};
      </code>
      <table className="mt-1.5 w-full table-fixed text-left">
        <thead className="text-white/70"><tr><th className="w-10 font-normal">id</th><th className="font-normal">name</th><th className="font-normal">paint</th></tr></thead>
        <tbody><tr className="h-[1.4em] font-semibold">{cells.map((c, i) => <td key={i}>{c}</td>)}</tr></tbody>
      </table>
      <p className="mt-1 text-white/75">{done ? `1 row, from ${hit ? 'memory' : 'disk'}` : glyph ? `Searching: step ${STEPS.findIndex(([id]) => id === (step === 'load' ? 'disk' : step)) + 1} of ${STEPS.length}` : 'No query yet'}</p>
    </div>
  )
}

export default function FindRecord({ found, onAsk }) {
  const { step, record, hit } = found
  const at = STEPS.findIndex(([id]) => id === (step === 'load' ? 'disk' : step))
  return (
    <div className="lg:grid lg:grid-cols-[19rem_minmax(0,1fr)_16rem] lg:items-center lg:gap-x-6">
      <div className="grid grid-cols-[1fr_1fr_1.35fr_1fr_1.1fr_1fr] gap-1 sm:gap-2">
        {GLYPHS.map((g) => (
          <button key={g.id} type="button" className="btn-glyph" aria-pressed={record === g.id} onClick={() => onAsk(g.id)}>
            <Glyph glyph={g} className="h-7 w-7" />
            <span>{g.name}</span>
          </button>
        ))}
      </div>
      <div>
      <ol className="mt-4 grid grid-cols-6 lg:mt-0 gap-1.5 text-[0.8125rem]">
        {STEPS.map(([id, label], i) => {
          const skipped = id === 'disk' && step === 'answer' && hit
          const done = i <= at && !skipped
          return (
            <li key={id} aria-current={i === at ? 'step' : undefined} className={done ? 'text-white' : 'text-white/70'}>
              <span className={`mb-1.5 block h-1 rounded-full ${done ? 'bg-[#ff7a35]' : 'bg-white/20'}`} />
              {skipped ? <s>{label}</s> : label}
            </li>
          )
        })}
      </ol>
      <p className="mt-3 min-h-[2.75em] lg:min-h-0 text-[0.9375rem] leading-snug" role="status">{message(found)}</p>
      <p className="mt-1 text-[0.8125rem] tabular-nums text-white/75">{note(found)}</p>
      </div>
      <Data {...found} />
    </div>
  )
}
