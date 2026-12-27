import { useState } from 'react'

export function CopyOnWrite() {
  const [writes, change] = useState([0, 0, 0, 0])
  const [exec, replace] = useState(false)
  const count = writes.filter(n => n > 0).length
  return (
    <div className="card-demo" data-testid="cow-pages">
      <p className="font-bold">The shell forked a child. Change a byte twice on one page, then try a second page.</p>
      <p className="mt-2 text-sm font-bold">Parent · PID 14 · fork returned 15</p>
      <ol className="grid grid-cols-4 gap-1 mt-1" aria-label="Parent’s private pages">
        {writes.map((_, i) => <li key={i} className="rounded-lg bg-card p-1 text-center text-sm font-bold">
          {i + 1} · 0
        </li>)}
      </ol>
      <p className="mt-2 text-sm font-bold">Child · PID 15 · {exec ? 'new program' : 'fork returned 0'}</p>
      <div className="grid grid-cols-4 gap-1 mt-1" role="group" aria-label="Write to a child page">
        {writes.map((value, i) => <button type="button" key={i} disabled={exec}
          className={'demo-choice !px-0.5 ' + (value && !exec ? 'bg-teal-shadow text-card' : '')}
          aria-label={'Write to page ' + (i + 1)} onClick={() => change(writes.map((n, j) => n + Number(i === j)))}>
          {exec ? '–' : <>{i + 1} · {value}<span className="block text-xs">+1</span></>}
        </button>)}
      </div>
      <div className="rounded-xl bg-card p-3 my-2 text-sm" role="status" aria-atomic>
        <strong className="block">Extra data from copies · {exec ? 0 : 4 * count} KiB</strong>
        {exec ? 'The child kept PID 15. Its new program has dropped these old pages. The parent still sees zeroes.' :
          count ? writes.some(n => n > 1) ? 'Rewriting an already private page costs no extra copy.' :
            'The parent still reads 0. Each newly changed page costs another 4 KiB.' :
            'Four private pages share their original physical storage. Each cell shows page number and value.'}
      </div>
      <button className="demo-choice w-full" type="button" onClick={() => {
        if (exec) change([0, 0, 0, 0])
        replace(!exec)
      }}>{exec ? 'Try a new fork' : 'Load a program with exec'}</button>
    </div>
  )
}

export function SignalRoute() {
  const [route, choose] = useState(0)
  const [sent, send] = useState(false)
  const reaches = route !== 0
  return (
    <div className="card-demo" data-testid="signal-demo">
      <p className="font-bold">The server has a shutdown handler. The platform asks process 1 to stop, then waits up to 30 seconds.</p>
      <fieldset className="my-2">
        <legend className="text-sm font-bold mb-1">Which process gets the signal first?</legend>
        <div className="grid gap-1">
          {['Shell that waits without forwarding', 'Shell replaced by the server', 'Init that forwards signals'].map((label, i) =>
            <button type="button" key={i} aria-pressed={route === i} className="demo-choice text-start" onClick={() => choose(i)}>{label}</button>)}
        </div>
      </fieldset>
      <button type="button" className="btn-cta w-full btn-sm min-h-11" onClick={() => send(!sent)}>
        {sent ? 'Clear trace' : 'Send SIGTERM'}
      </button>
      <div role="status" aria-atomic className="text-sm bg-card rounded-xl p-3 mt-3">
        <strong className="block">PID 1 · {['Shell', 'Server', 'Init'][route]}</strong>
        {!sent ? 'One booking still needs a reply.' :
          <>
            <p>{reaches ? route === 1 ? 'SIGTERM → server' : 'SIGTERM → init → server' : 'SIGTERM → shell only'}</p>
            <strong className="block mt-1">{reaches ? 'At 12 s · reply sent. At 16 s · clean exit.' :
              'At 30 s · handler never ran. Forced stop.'}</strong>
          </>}
      </div>
      <p className="mt-2 text-sm text-dim">The booking can finish in either case. Only the handler stops new work and closes the pool before the deadline.</p>
    </div>
  )
}

type Child = 'Running' | 'Exited' | 'Collected'
export function Reap() {
  const [children, update] = useState<Child[]>(['Running', 'Running', 'Running'])
  const [report, show] = useState('Try a non-blocking wait before anyone finishes.')
  const count = (state: Child) => children.filter(c => c === state).length
  function finish(i: number) {
    update(children.map((c, j) => i === j ? 'Exited' : c))
    show('PID ' + (i + 21) + ' finished. Its exit status is ready to collect.')
  }
  function collect(all: boolean) {
    const first = children.indexOf('Exited')
    if (first < 0) {
      show(count('Running') ? 'Returned 0. Children exist but none has finished.' :
        'No children left to wait for. The call reports ECHILD.')
      return
    }
    show(all ? 'Collected ' + count('Exited') + ' ready results. The loop stops without blocking.' :
      'Collected PID ' + (first + 21) + '. Check again for other finished children.')
    update(children.map((c, i) => c === 'Exited' && (all || first === i) ? 'Collected' : c))
  }
  return (
    <div className="card-demo" data-testid="reap-demo">
      <p className="font-bold">Three helpers can finish in any order. Let two exit before the parent checks for results.</p>
      <div className="my-2 grid gap-1">
        {children.map((c, i) =>
          <button type="button" className="demo-choice flex justify-between items-center flex-wrap gap-1" key={i}
            aria-disabled={c !== 'Running'} onClick={() => { if (c === 'Running') finish(i) }}>
            <span>PID {21 + i}</span><span>{c === 'Running' ? 'Finish job' : c === 'Exited' ? 'Zombie' : 'Collected'}</span>
          </button>)}
      </div>
      <div className="p-3 bg-card rounded-xl text-sm" role="status" aria-atomic>
        <strong className="block mb-1">{count('Running')} running · {count('Exited')} waiting for collection</strong>
        {report}
      </div>
      <div className="grid grid-cols-2 gap-1 mt-2">
        <button type="button" className="demo-choice" onClick={() => collect(false)}>Wait once</button>
        <button type="button" className="demo-choice" onClick={() => collect(true)}>Loop until clear</button>
      </div>
      <p className="mt-2 text-sm text-dim">Both options use waitpid with WNOHANG. This example collects the lowest ready ID first. Real ordering can differ.</p>
    </div>
  )
}
