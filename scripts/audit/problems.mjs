// These are learner-facing simulations. A failed attempt can leave the data unchanged,
// but a successful one must have an observable effect on the displayed artefact.
const views = new Set(['receipt', 'screen', 'bars', 'trace', 'chat', 'table', 'terminal'])
const hasText = s => typeof s === 'string' && s.trim().length > 0
const strings = (a, size) => Array.isArray(a) && a.length === size && a.every(hasText)
const unique = values => new Set(values.map(v => v.trim().toLowerCase())).size === values.length

export function checkProblems(topics) {
  const errors = []
  const titles = new Set(), prompts = new Set()
  for (const { id, problem: p } of topics) {
    const fail = message => errors.push(`Topic ${id} problem: ${message}`)
    if (!p || ![p.title, p.prompt, p.caption].every(hasText) || !views.has(p.view)) {
      fail('missing title, prompt, caption or supported view')
      continue
    }
    for (const [s, set] of [[p.title, titles], [p.prompt, prompts]]) {
      const key = s.trim().toLowerCase()
      if (set.has(key)) fail(`repeated title or prompt “${s}”`)
      set.add(key)
    }
    if (!Array.isArray(p.actions) || p.actions.length < 2 || p.actions.some(a => !hasText(a?.label))) {
      fail('needs at least two named actions')
      continue
    }
    const n = p.actions.length, rows = p.labels?.length
    if (!unique(p.actions.map(a => a.label))) fail('two actions have the same name')
    if (!rows || !strings(p.labels, rows)) fail('needs row labels')
    function scenario(before, outcomes) {
      if (!strings(before, rows) || !Array.isArray(outcomes) || outcomes.length !== n ||
          outcomes.some(a => !strings(a?.values, rows) || !hasText(a.feedback))) {
        fail('each row needs a value before and after every action, with feedback for each outcome')
        return
      }
      const good = outcomes.filter(a => a.solved === true)
      if (good.length !== 1 || outcomes.some(a => a.solved !== undefined && typeof a.solved !== 'boolean')) fail('mark one solution')
      else if (good[0].values.every((v, i) => v === before[i])) fail('solution leaves all rows unchanged')
      if (!unique(outcomes.map(a => a.feedback))) fail('give each outcome its own explanation')
      if (p.view === 'bars' && [before, ...outcomes.map(a => a.values)].flat().some(
        value => !/^\d+(?:,\d{3})*(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value.replaceAll(',', '')))
      )) fail('bar values must be non-negative numbers, with their common unit in the caption')
    }
    scenario(p.before, p.actions)
    if (p.preview && ['office', 'player', 'customers'].includes(p.preview.kind)) {
      if (p.view !== (p.preview.kind === 'player' ? 'screen' : 'table') || rows !== 3) fail('preview does not match the display')
    } else if (p.preview) {
      const states = {
        coupon: ['visible', 'none', 'hidden', 'transparent'],
        waterfall: ['import', 'parallel', 'extra'],
        badge: ['legacy', 'layered', 'specific', 'later'],
        columns: ['percentage', 'fraction', 'flush', 'double'],
        literal: ['markup', 'plain', 'stripped', 'twice'],
      }[p.preview.kind]
      if (!states || p.view !== 'screen' || !strings(p.preview.states, n + 1) ||
          p.preview.states.some(s => !states.includes(s))) fail('invalid preview or missing state')
    }
    const x = p.experiment
    if (!x) continue
    switch (x.kind) {
      case 'pack':
      case 'share': {
        if (x.kind === 'pack' && (!(x.capacity > 0) || p.before.some(v => !/^[1-9]\d* MB$/.test(v)) ||
            !Array.isArray(x.required) || x.required.reduce((n, i) => n + parseInt(p.before[i]), 0) > x.capacity ||
            p.before.reduce((n, s) => n + parseInt(s), 0) <= x.capacity)) fail('invalid download budget or file sizes')
        if (p.view !== 'table' || !Array.isArray(x.required) || !x.required.length || x.required.length >= rows ||
            new Set(x.required).size !== x.required.length || x.required.some(i => !Number.isInteger(i) || i < 0 || i >= rows) ||
            p.before.includes('Omitted') ||
            p.actions.some(a => a.values.some((v, i) => v !== 'Omitted' && v !== p.before[i]) ||
              !!a.solved !== a.values.every((v, i) => (v !== 'Omitted') === x.required.includes(i)))) fail('field list and answer disagree')
        break
      }
      case 'scores':
        if (p.view !== 'bars' || x.demand?.length !== 3 || x.demand.some(d => !Number.isInteger(d) || d <= x.capacity) ||
            !Number.isInteger(x.capacity) || x.capacity <= 0 || x.rates?.length !== n ||
            x.rates.some(r => !Number.isInteger(r) || r < 0 || r > 100) ||
            x.demand.some(d => !x.rates.some(rate => d * (100 - rate) <= x.capacity * 100))) fail('invalid or impossible score traffic')
        break
      case 'test':
        if (!strings(x.conditions, 2) || !unique(x.conditions) || !hasText(x.prompt) || p.prompt === x.prompt) fail('give both scenarios distinct names and prompts')
        scenario(x.before, x.outcomes)
        break
      case 'inspect':
        if (!hasText(x.instruction) || !strings(x.details, n)) fail('each candidate needs an inspection clue')
        break
      case 'links':
        if (!strings(x.destinations, rows) || !Number.isInteger(x.target) || !x.destinations[x.target]) fail('missing link destination')
        break
      case 'checkout':
        if (p.view !== 'receipt' || !(x.amount > 0) || !['charge', 'replay'].every(mode => p.actions.some(a => a.retry === mode))) fail('incomplete retry policies')
        break
      case 'dispatch':
        if (p.view !== 'bars' || !Number.isInteger(x.jobs) || x.jobs < 1 || !Number.isInteger(x.capacity) ||
            p.before?.some(v => !Number.isInteger(Number(v)) || +v > x.capacity) ||
            p.before?.reduce((space, v) => space + x.capacity - Number(v), 0) < x.jobs) fail('jobs cannot fit on the workers')
        break
      case 'ring':
        if (x.positions?.length !== n || x.positions.some(pos => !Number.isInteger(pos) || pos < 1 || pos > 12 || pos % 4 === 0)) fail('invalid clock positions')
        break
      default: fail(`unsupported experiment ${x.kind}`)
    }
  }
  return errors
}
