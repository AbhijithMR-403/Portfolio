import { ALERT_AT, MAX_WORKERS, RATES, SAMPLES } from '../lib/pipeline'

const TOP = 48
const x = (i, n) => 300 - ((n - 1 - i) / (SAMPLES - 1)) * 300
const y = (queued) => 88 - (Math.min(queued, TOP) / TOP) * 84

const STATE = { ok: 'Healthy', alert: 'Alert', recovering: 'Recovering' }

const FIXED = {
  auto: 'The workers restarted automatically',
  visitor: 'You restarted the workers',
  scaler: 'The autoscaler added workers',
  added: 'You added workers',
}

function message({ health, running, crew, needed, restartIn, restartedBy }, still) {
  if (health === 'alert') {
    const [you, auto] = running < crew ? ['restart the workers', 'they restart automatically'] : ['add workers', 'the autoscaler adds them']
    return `The queue is too long. You are on call: ${you}${still ? '' : `, or ${auto} in ${restartIn}`}.`
  }
  if (health === 'recovering') return `${FIXED[restartedBy] ?? 'There are enough workers again'}. They are clearing the queue.`
  if (running === 0) return 'All workers are down. New stones still arrive and wait in Redis.'
  if (running < needed) return `Stones arrive faster than ${running} ${running === 1 ? 'worker' : 'workers'} can carve. The queue grows.`
  if (running < crew) return `${running} of ${crew} workers left. They can still keep up.`
  if (running > needed) return `${needed} workers would be enough. In the cloud, extra ones cost money.`
  return 'All workers are keeping up with new stones.'
}

function Stepper({ label, value, less, more, onLess, onMore }) {
  const button = 'btn-step aria-disabled:opacity-40'
  return (
    <div role="group" aria-label={label} className="min-w-0 flex-1">
      <p className="mb-1 text-[0.8125rem] leading-none text-white/75" aria-hidden="true">{label}</p>
      <div className="flex items-center justify-between rounded-lg bg-white/10">
        <button type="button" className={button} aria-label={less} aria-disabled={!onLess} onClick={onLess}>&minus;</button>
        <span className="font-semibold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" className={button} aria-label={more} aria-disabled={!onMore} onClick={onMore}>+</button>
      </div>
    </div>
  )
}

export default function Monitor({ counts, reads, still, onStop, onRestart, onRebuild, onRate, onCrew }) {
  const { health, history, queued, received, stored, moving, running, crew, rate } = counts
  const down = running < crew
  const alert = health === 'alert'
  const line = history.map((q, i) => `${x(i, history.length).toFixed(1)},${y(q).toFixed(1)}`).join(' ')
  const cannotStop = running === 0
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)_auto] lg:items-center lg:gap-x-6">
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
      <div className="mt-3 lg:mt-0 lg:w-[18rem]">
        <div className="flex gap-2">
          <Stepper label="Stones a minute" value={rate} less="Fewer stones" more="More stones" onLess={rate > RATES[0] ? () => onRate(-1) : undefined} onMore={rate < RATES.at(-1) ? () => onRate(1) : undefined} />
          <Stepper label="Workers" value={crew} less="Remove a worker" more="Add a worker" onLess={crew > 1 ? () => onCrew(-1) : undefined} onMore={crew < MAX_WORKERS ? () => onCrew(1) : undefined} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 whitespace-nowrap">
        <button type="button" className="btn btn-bar btn-dark aria-disabled:opacity-45" aria-disabled={cannotStop} onClick={cannotStop ? undefined : onStop}>Stop a worker</button>
        <button type="button" className={`btn btn-bar ${down ? 'btn-main' : 'btn-dark'}`} onClick={down ? onRestart : onRebuild}>{down ? 'Restart workers' : 'Rebuild'}</button>
        </div>
      </div>
    </div>
  )
}
