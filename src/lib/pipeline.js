// The simulation behind the hero machine. No drawing here, so counts can be tested.
// Every event is in exactly one stage; `received` always equals held + stored.

export const WORKERS = 3
export const MAX_WORKERS = 6
// Stones arriving per minute.
export const RATES = [60, 100, 130, 180, 240, 300]
const START_RATE = 130
// What one worker safely handles in a minute. The autoscaler plans with this.
const PER_WORKER = 50
export const APPS = 2
export const ALERT_AT = 14
export const SAMPLE_GAP = 0.5
export const SAMPLES = 90

const STEP = 1 / 60
const DISPATCH_GAP = 0.18
const CLEAR_AT = 4
// If nobody responds to the alert, stopped workers are restarted automatically.
const AUTO_RESTART_AFTER = 6
// A queue this long is dealt with at once.
const QUEUE_LIMIT = 40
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
  toWorker: byWorker(0.8, 1.16, 1.52, 1.9, 1.9, 2.25),
  working: () => 1.05,
  toStore: byWorker(1.0, 1.45, 1.9, 2.3, 1.0, 1.4),
}
// Distant workers need more stones on the way, or they would wait between two.
const HOLDS = [2, 2, 2, 3, 3, 3]
const NEXT = { inbound: 'app', app: 'toQueue', working: 'toStore' }

export function createPipeline({ autoRestart = true } = {}) {
  const workers = Array.from({ length: WORKERS }, () => ({ running: true, spin: 0 }))
  let events = []
  let queue = []
  let received = 0
  let stored = 0
  let rate = START_RATE
  let sinceArrival = 60 / START_RATE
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

  const running = () => workers.filter((w) => w.running).length
  const needed = () => Math.ceil(rate / PER_WORKER)
  const enough = () => running() >= needed()

  // `by` says who solved the alert: auto, visitor, scaler or added.
  const restart = (by) => {
    workers.forEach((w) => { w.running = true })
    restartedBy = by
  }
  const add = (by) => {
    if (workers.length >= MAX_WORKERS) return
    workers.push({ running: true })
    restartedBy = by
  }
  // A worker that goes away hands its unfinished stones back to the front of the queue.
  const release = (index) => {
    const returned = events
      .filter((e) => e.worker === index && (e.stage === 'toWorker' || e.stage === 'working'))
      .sort((a, b) => a.id - b.id)
    returned.forEach((e) => { enter(e, 'queued'); e.worker = -1 })
    queue = [...returned, ...queue]
  }
  function respond() {
    if (running() < workers.length) restart('auto')
    while (!enough() && workers.length < MAX_WORKERS) add('scaler')
  }

  function watch() {
    if (health === 'ok' && queue.length >= ALERT_AT) {
      health = 'alert'
      alertAge = 0
      restartedBy = null
    } else if (health === 'alert') {
      alertAge += STEP
      if (autoRestart && (alertAge >= AUTO_RESTART_AFTER || queue.length >= QUEUE_LIMIT)) respond()
      if (enough()) health = 'recovering'
    } else if (health === 'recovering' && (queue.length <= CLEAR_AT || !enough())) {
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

    if (sinceArrival >= 60 / rate) {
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
        .filter((w) => w.running && w.load < HOLDS[w.index])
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
    // Stops the last running worker, as if it crashed. It keeps its place until restarted.
    stopWorker() {
      const index = workers.map((w) => w.running).lastIndexOf(true)
      if (index < 0) return
      workers[index].running = false
      release(index)
    },
    addWorker() { add('added') },
    removeWorker() {
      if (workers.length <= 1) return
      workers.pop()
      release(workers.length)
    },
    changeRate(step) { rate = RATES[Math.min(RATES.length - 1, Math.max(0, RATES.indexOf(rate) + step))] },
    restartWorkers() { restart('visitor') },
    get health() { return health },
    counts() {
      return {
        received,
        stored,
        queued: queue.length,
        moving: events.length - queue.length,
        running: running(),
        crew: workers.length,
        needed: needed(),
        rate,
        health,
        restartedBy,
        restartIn: Math.max(0, Math.ceil(AUTO_RESTART_AFTER - alertAge)),
        history,
      }
    },
  }
}
