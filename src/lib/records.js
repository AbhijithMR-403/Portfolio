// How a read works, simplified from PostgreSQL: a user asks, then plan, index, shared buffers, then disk only if needed.
export const MEMORY_SLOTS = 3
export const SECONDS = { ask: 1.2, plan: 0.7, index: 1.1, memory: 0.9, disk: 1.5, load: 1.2 }
// How long a whole request takes, for the comparison in the panel.
const total = (...steps) => steps.reduce((sum, s) => sum + SECONDS[s], 0)
export const FROM_MEMORY = total('ask', 'plan', 'index', 'memory')
export const FROM_DISK = FROM_MEMORY + total('disk', 'load')
// While nobody is choosing, users keep asking on their own. Popular records come up more often.
const AUTO = ['deer', 'bison', 'deer', 'fish', 'bison', 'deer', 'sun', 'fish', 'mammoth', 'sun', 'hunter', 'mammoth']
const AUTO_PAUSE = 5

export function createRecords() {
  let memory = [] // least recently used first
  let slots = Array(MEMORY_SLOTS).fill(null)
  let record = null
  let step = 'idle'
  let age = 0
  let hit = false
  let auto = true
  let turn = 0
  let reads = 0
  let hits = 0

  const use = (id) => { memory = [...memory.filter((m) => m !== id), id] }

  const answer = () => {
    step = 'answer'
    reads += 1
    if (hit) hits += 1
  }
  const ask = (id) => {
    // Asking again for what is already on its way must not start over.
    if (id === record && SECONDS[step]) return
    record = id; step = 'ask'; age = 0; hit = false
  }

  function next() {
    age = 0
    if (step === 'ask') step = 'plan'
    else if (step === 'plan') step = 'index'
    else if (step === 'index') { step = 'memory'; hit = memory.includes(record) }
    else if (step === 'memory') {
      if (hit) use(record)
      if (hit) answer()
      else step = 'disk'
    } else if (step === 'disk') {
      // Make room for the copy before he brings it back.
      if (memory.length === MEMORY_SLOTS) {
        const [oldest, ...rest] = memory
        memory = rest
        slots = slots.map((s) => (s === oldest ? null : s))
      }
      step = 'load'
    } else if (step === 'load') {
      const free = slots.indexOf(null)
      slots = slots.map((s, i) => (i === free ? record : s))
      use(record)
      answer()
    }
  }

  return {
    get step() { return step },
    get record() { return record },
    get slots() { return slots },
    ask,
    // Turning this off clears an automatic request, so the visitor starts fresh. Memory stays.
    setAuto(on) {
      auto = on
      if (!on) { step = 'idle'; record = null }
      age = 0
    },
    advance(seconds) {
      age += seconds
      if (SECONDS[step]) {
        if (age >= SECONDS[step]) next()
      } else if (auto && age >= (step === 'idle' ? 1.5 : AUTO_PAUSE)) {
        ask(AUTO[turn % AUTO.length])
        turn += 1
      }
    },
    finish() { while (SECONDS[step]) next() },
    view() { return { step, record, hit, slots, reads, hits } },
  }
}
