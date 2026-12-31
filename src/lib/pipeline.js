// The simulation behind the hero machine. No drawing here, so counts can be tested.
// Every event is in exactly one stage; `received` always equals held + stored.

export const WORKERS = 3
export const APPS = 2
export const ALERT_AT = 14
export const SAMPLE_GAP = 0.5
export const SAMPLES = 90

const STEP = 1 / 60
const ARRIVAL_GAP = 0.46
const DISPATCH_GAP = 0.3
const CLEAR_AT = 4
// If nobody responds to the alert, stopped workers are restarted automatically.
const AUTO_RESTART_AFTER = 6
// Workers have spare capacity and use it to clear a backlog.
const CATCH_UP = 1.8
// Longer paths take longer, so events keep an even speed and spacing on shared rails.
// The second app waits a little more so its events merge between those of the first.
const byApp = (...times) => (e) => times[e.app]
const byWorker = (...times) => (e) => times[e.worker]
const DURATION = {
  inbound: byApp(2.6, 3.3),
  app: byApp(0.5, 0.96),
  toQueue: byApp(1.6, 2.3),
  toWorker: byWorker(0.8, 1.2, 1.6),
  working: () => 1.05,
  toStore: byWorker(1.0, 1.5, 2.0),
}
const NEXT = { inbound: 'app', app: 'toQueue', working: 'toStore' }

export function createPipeline({ autoRestart = true } = {}) {
  const workers = Array.from({ length: WORKERS }, () => ({ running: true, spin: 0 }))
  let events = []
  let queue = []
  let received = 0
  let stored = 0
  let sinceArrival = ARRIVAL_GAP
  let sinceDispatch = 0
  let remainder = 0
  let health = 'ok' // ok, alert, recovering
  let alertAge = 0
  let restartedBy = null
  let sinceSample = 0
  let history = [0]

  const load = (index) =>
    events.filter((e) => e.worker === index && (e.stage === 'toWorker' || e.stage === 'working')).length

  const enter = (event, stage) => {
    event.stage = stage
    event.t = 0
  }

  const restart = (by) => {
    workers.forEach((w) => { w.running = true })
    if (health === 'alert') {
      health = 'recovering'
      restartedBy = by
    }
  }

  function watch() {
    if (health === 'ok' && queue.length >= ALERT_AT) {
      health = 'alert'
      alertAge = 0
    } else if (health === 'alert') {
      alertAge += STEP
      if (autoRestart && alertAge >= AUTO_RESTART_AFTER) restart('auto')
    } else if (health === 'recovering' && queue.length <= CLEAR_AT) {
      health = 'ok'
    }
    sinceSample += STEP
    if (sinceSample >= SAMPLE_GAP) {
      sinceSample = 0
      history = [...history, queue.length].slice(-SAMPLES)
    }
  }

  function tick() {
    sinceArrival += STEP
    sinceDispatch += STEP

    if (sinceArrival >= ARRIVAL_GAP) {
      sinceArrival = 0
      const event = { id: received, lane: received % 3, app: received % APPS, stage: 'inbound', t: 0, worker: -1 }
      events.push(event)
      received += 1
    }

    for (const event of [...events]) {
      if (event.stage === 'queued') continue
      const pace = health === 'recovering' && event.stage === 'working' ? CATCH_UP : 1
      event.t += (STEP * pace) / DURATION[event.stage](event)
      if (event.t < 1) continue
      if (event.stage === 'toQueue') {
        enter(event, 'queued')
        queue.push(event)
      } else if (event.stage === 'toWorker') {
        // Wait at the hatch until the worker is free.
        const busy = events.some((e) => e.worker === event.worker && e.stage === 'working')
        if (busy) event.t = 1
        else enter(event, 'working')
      } else if (event.stage === 'toStore') {
        events = events.filter((e) => e !== event)
        stored += 1
      } else {
        enter(event, NEXT[event.stage])
      }
    }

    if (queue.length && sinceDispatch >= DISPATCH_GAP / (health === 'recovering' ? CATCH_UP : 1)) {
      const free = workers
        .map((w, index) => ({ index, running: w.running, load: load(index) }))
        .filter((w) => w.running && w.load < 2)
        .sort((a, b) => a.load - b.load)[0]
      if (free) {
        const event = queue.shift()
        event.worker = free.index
        enter(event, 'toWorker')
        sinceDispatch = 0
      }
    }
    watch()
  }

  return {
    workers,
    get events() { return events },
    get queue() { return queue },
    advance(seconds) {
      remainder += seconds
      while (remainder >= STEP) {
        tick()
        remainder -= STEP
      }
    },
    // Stops the last running worker. Its unfinished events return to the front of the queue.
    stopWorker() {
      if (health === 'recovering') return
      const index = workers.map((w) => w.running).lastIndexOf(true)
      if (index < 0) return
      workers[index].running = false
      const returned = events
        .filter((e) => e.worker === index && (e.stage === 'toWorker' || e.stage === 'working'))
        .sort((a, b) => a.id - b.id)
      returned.forEach((e) => { enter(e, 'queued'); e.worker = -1 })
      queue = [...returned, ...queue]
    },
    restartWorkers() { restart('visitor') },
    get health() { return health },
    counts() {
      return {
        received,
        stored,
        queued: queue.length,
        moving: events.length - queue.length,
        running: workers.filter((w) => w.running).length,
        health,
        restartedBy,
        restartIn: Math.max(0, Math.ceil(AUTO_RESTART_AFTER - alertAge)),
        history,
      }
    },
  }
}
