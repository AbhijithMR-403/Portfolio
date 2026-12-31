import { ALERT_AT, SAMPLES, WORKERS } from '../lib/pipeline'

const TOP = 36
const x = (i, n) => 300 - ((n - 1 - i) / (SAMPLES - 1)) * 300
const y = (queued) => 88 - (Math.min(queued, TOP) / TOP) * 84

const STATE = { ok: 'Healthy', alert: 'Alert', recovering: 'Recovering' }

function message({ health, running, restartIn, restartedBy }, still) {
  if (health === 'alert') {
    if (still) return 'The queue is too long. You are on call: restart the workers.'
    return `The queue is too long. You are on call: restart the workers, or they restart automatically in ${restartIn}.`
  }
  if (health === 'recovering') {
    return `${restartedBy === 'auto' ? 'The workers restarted automatically' : 'You restarted the workers'}. They are clearing the queue.`
  }
  if (running === 0) return 'All workers are down. New events still arrive and wait in Redis.'
  if (running < WORKERS) return `${running} of ${WORKERS} workers left. The queue starts to grow.`
  return 'All workers are keeping up with new events.'
}

export default function Monitor({ counts, reads, still, onStop, onRestart, onRebuild }) {
  const { health, history, queued, received, stored, moving, running } = counts
  const down = running < WORKERS
  const alert = health === 'alert'
  const line = history.map((q, i) => `${x(i, history.length).toFixed(1)},${y(q).toFixed(1)}`).join(' ')
  const cannotStop = running === 0 || health === 'recovering'
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)_auto] lg:items-center lg:gap-x-8">
      <div className="flex items-stretch gap-4">
        <div className="relative min-w-0 flex-1">
          <svg viewBox="0 0 300 90" preserveAspectRatio="none" className="block h-20 w-full" aria-hidden="true">
            <line x1="0" x2="300" y1="88" y2="88" stroke="#fff" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
            <line x1="0" x2="300" y1={y(ALERT_AT)} y2={y(ALERT_AT)} stroke="#ff8178" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            <polygon points={`${x(0, history.length)},88 ${line} 300,88`} fill="#f4570b" fillOpacity="0.28" />
            <polyline points={line} fill="none" stroke="#ff7a35" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <p className="absolute bottom-[42%] left-0 text-[0.8125rem] leading-none text-white/75">Alert at {ALERT_AT}</p>
        </div>
        <div className="flex w-[5.75rem] shrink-0 flex-col items-end justify-between gap-2">
          <p className={`rounded-md px-2 py-0.5 text-[0.875rem] font-semibold ${alert ? 'bg-[#ff5a4f] text-ink' : 'bg-white/15'}`}>{STATE[health]}</p>
  <p className="text-right leading-none">
            <span className="block text-[2rem] font-bold tabular-nums">{queued}</span>
            <span className="mt-1 block text-[0.8125rem] text-white/75">in queue</span>
          </p>
        </div>
      </div>
      <div>
        <p className="mt-3 lg:mt-0 min-h-[2.75em] text-[0.9375rem] leading-snug">{message(counts, still)}</p>
        <p className="mt-1 text-[0.8125rem] tabular-nums text-white/75">Simulation. {received} received, {stored} stored, {received - stored - queued - moving} lost.</p>
        <p className="text-[0.8125rem] tabular-nums text-white/75">Reads answered: {reads.reads}, from memory: {reads.hits}. Reads skip the queue.</p>
      </div>
      {/* Announced only when the state changes, not on every countdown tick. */}
      <p className="sr-only" role="status">{alert ? 'Alert: the queue is too long.' : STATE[health]}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 lg:mt-0 lg:w-[21rem] lg:whitespace-nowrap lg:flex-nowrap lg:justify-end">
        <button type="button" className="btn btn-dark aria-disabled:opacity-45" aria-disabled={cannotStop} onClick={cannotStop ? undefined : onStop}>Stop a worker</button>
        <button type="button" className={`btn ${down ? 'btn-main' : 'btn-dark'}`} onClick={down ? onRestart : onRebuild}>{down ? 'Restart workers' : 'Rebuild'}</button>
      </div>
    </div>
  )
}
