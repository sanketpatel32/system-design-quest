import { useState } from 'react'

const resources = ['CPU demand', 'Disk reads', 'Host scheduling']
const machines = [
  {
    busy: 98, runnable: 14, read: 4, steal: 0,
    why: 'Fourteen runnable tasks are competing for eight busy cores. Check which jobs use those cores.',
    next: 'Both the read time and steal time are low. Check how many tasks are ready for the CPU.',
  },
  {
    busy: 18, runnable: 2, read: 380, steal: 0,
    why: 'Reads take 380 ms. Check the device queue and which jobs are making those reads.',
    next: 'Few tasks are runnable. Compare the read time with the usual 4 ms.',
  },
  {
    busy: 50, runnable: 12, read: 4, steal: 45,
    why: 'The guest lost 45% of its CPU time to the host. Check whether other machines on that host saw a change.',
    next: 'The guest’s CPUs are busy only half the time. Which figure accounts for most of the other half?',
  },
]
export function MachineReport() {
  const [index, view] = useState(0)
  const [picks, answer] = useState<number[]>([])
  const choice = picks[index]
  const current = machines[index]!
  return (
    <div className="card-demo" data-testid="machine-report">
      <p className="font-bold">All three guests show load 12. Pick the first thing to investigate on each machine.</p>
      <div className="my-2 flex gap-1 flex-wrap" role="group" aria-label="Machine">
        {['A', 'B', 'C'].map((label, i) => <button key={i} type="button" className="demo-choice grow"
          aria-pressed={index === i} onClick={() => view(i)}>{label}{picks[i] === i && ' ✓'}</button>)}
      </div>
      <dl className="rounded-xl bg-card p-3 text-sm grid gap-1">
        {[['CPU busy', current.busy + '%'], ['Runnable now', current.runnable + ' on 8 cores'],
          ['Read time', current.read + ' ms'], ['Steal time', current.steal + '%']].map(([label, value]) =>
          <div key={label} className="flex justify-between gap-x-1 flex-wrap"><dt>{label}</dt><dd className="font-extrabold">{value}</dd></div>)}
      </dl>
      <p className="text-dim text-sm mt-2">Usual read time · 4 ms. Steal time is normally below 1%.</p>
      <div className="flex flex-wrap gap-1 my-2" role="group" aria-label="Check first">
        {resources.map((label, i) => <button type="button" key={i} className="demo-choice grow"
          aria-pressed={i === choice} onClick={() => { const next = [...picks]; next[index] = i; answer(next) }}>{label}</button>)}
      </div>
      <p role="status" className="font-bold text-sm" aria-atomic>
        {choice === undefined ? 'Look for a queue or a change from normal.' : choice === index ? current.why : current.next}
        {machines.every((_, i) => picks[i] === i) && ' You found a different lead on all three machines.'}
      </p>
    </div>
  )
}

// Counts include every frame further up this call path. Geometry and readout use the same data.
const frames = [
  { label: 'View', path: 'The preview request', size: 1000, below: null },
  { label: 'Draw', path: 'Drawing the frame', size: 600, below: 0 },
  { label: 'Encode', path: 'Encoding the image', size: 400, below: 0 },
  { label: 'Scale', path: 'Scaling the picture', size: 250, below: 1 },
  { label: 'Tint', path: 'Applying a colour', size: 200, below: 1 },
]
export function FlameGraph() {
  const [frame, select] = useState(1)
  const focus = frames[frame]!
  const children = frames.filter(f => f.below === frame).reduce((n, f) => n + f.size, 0)
  const own = focus.size - children
  const total = frames[0]!.size
  function box(index: number) {
    const item = frames[index]!
    return <button type="button" key={index} className="demo-choice min-w-0 px-0 rounded-md"
      style={{ width: item.size / total * 100 + '%' }} aria-pressed={index === frame}
      onClick={() => select(index)}>{item.label}</button>
  }
  return (
    <div className="card-demo" data-testid="flame-graph">
      <p className="font-bold">Explore this CPU flame graph. Which has more work of its own, Draw or Encode?</p>
      <div className="my-3 rounded-md bg-gold-wash" role="group" aria-label="Choose a frame">
        <div className="flex">{box(3)}{box(4)}</div>
        <div className="flex">{box(1)}{box(2)}</div>
        <div className="flex">{box(0)}</div>
      </div>
      <div role="status" aria-atomic className="p-3 text-sm bg-card rounded-xl">
        <strong>{focus.path} · {focus.size} of {total} samples</strong>
        <p>On this path · {focus.size / total * 100}%</p>
        <p>Inside child calls · {children} samples</p>
        <p className="font-extrabold mt-1">{focus.label} alone · {own} samples ({own / total * 100}%)</p>
        <p className="mt-1">{frame === 1 ? 'Scale and Tint account for 450 of the 600 samples. Only 150 end at Draw.' :
          frame === 2 ? 'Encode has no child calls here. Its own 400 samples outweigh Draw’s 150.' :
            frame === 0 ? 'All the work happens in calls above View. Start with the two boxes directly above.' :
              'This is the end of the stack. These samples also count towards Draw and View.'}</p>
      </div>
      <p className="text-dim text-sm mt-2">Read upwards from View. Width shows samples. Calls appear above their caller.</p>
    </div>
  )
}
