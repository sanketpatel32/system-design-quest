import { useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const stages = ['Name', 'TCP', 'TLS', 'HTTP']
const reports = [
  { label: 'A', trace: ['Address found', 'No reply by 3 s'], note: 'The wait was in TCP setup. The report alone cannot distinguish a lost reply from an unavailable service.' },
  { label: 'B', trace: ['Address found', 'Connected', 'Name mismatch'], note: 'The client connected but could not verify the requested name. No order reached the shop over this session.' },
  { label: 'C', trace: ['Address found', 'Connected', 'Verified', 'Proxy sent 504'], note: 'A proxy timed out waiting for another service. The connection from the client to the proxy worked.' },
  { label: 'D', trace: ['No such name'], note: 'The client received a negative DNS reply. It still needs an address to begin connecting.' },
]
export function FailureReport() {
  const [which, choose] = useState(0)
  const [guess, mark] = useState<number>()
  const report = reports[which]!
  const answer = report.trace.length - 1
  return (
    <div className="card-demo" data-testid="failure-report">
      <p className="font-bold">Pick the stage that first failed in each saved report.</p>
      <div className="my-2 grid grid-cols-4 gap-1" aria-label="Saved report" role="group">
        {reports.map(({ label }, i) =>
          <button key={label} type="button" className="demo-choice" aria-pressed={which === i}
            onClick={() => { choose(i); mark(undefined) }}>{label}</button>)}
      </div>
      <ol className="grid gap-1">
        {stages.map((name, i) => (
          <li key={name}>
            <button type="button" className="demo-choice w-full flex items-center justify-between gap-2 text-start"
              aria-pressed={guess === i} onClick={() => mark(i)}>
              {name}<span className="text-sm font-semibold text-end">{report.trace[i] ?? 'No record'}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm font-bold" role="status">{guess == null ? 'Start with the earliest result you can explain.' :
        guess < answer ? 'This step completed. Look at what happened next.' :
        guess > answer ? 'There’s no evidence this stage started. Check the earlier result.' : report.note}</p>
    </div>
  )
}

const samples = [
  { name: 'Spike', times: [3, 8, 85, 12, 14, 18], note: 'Only the third reply was late. The destination still answered in 18 ms.' },
  { name: 'Step', times: [3, 8, 85, 87, 91, 93], note: 'Longer times persist from row 3. Check that part of the journey and the return paths.' },
  { name: 'Silence', times: [3, 8, null, 12, 14, 18], note: 'No sample for row 3. The destination still answered in 18 ms.' },
]
export function HopTimes() {
  const [selected, show] = useState(0)
  const data = samples[selected]!
  return (
    <div className="card-demo" data-testid="hop-times">
      <p className="font-bold">Three recordings from the same office. Which one shows a longer wait at the destination?</p>
      <div className="grid grid-cols-3 gap-1 my-2">
        {samples.map(({ name }, i) => <button type="button" key={name} className="demo-choice"
          aria-pressed={selected === i} onClick={() => show(i)}>{name}</button>)}
      </div>
      <div className="bg-card rounded-xl p-3 font-bold text-sm" role="status" aria-atomic="true">
        <p>Round trip from the office</p>
        <ol className="space-y-2 my-3 tabular-nums">
          {data.times.map((ms, i) => (
            <li key={i} className="grid grid-cols-[2.75rem_minmax(0,1fr)_3.5rem] items-center gap-1">
              <span>{i === 5 ? 'Shop' : 'Hop ' + (i + 1)}</span>
              <span aria-hidden className={'h-4 rounded ' + (ms ? 'bg-rail' : 'border border-dashed border-dim')}>
                {ms && <span className={'h-full block rounded ' + (i === 5 ? 'bg-lilac-shadow' : 'bg-teal-shadow')} style={{ width: ms + '%' }} />}
              </span>
              <span className="text-end">{ms ? ms + ' ms' : 'Missing'}</span>
            </li>
          ))}
        </ol>
        <p>{data.note}</p>
      </div>
      <p className="text-sm text-dim mt-2">Each row is a separate trip. A missing reply has no measured duration.</p>
    </div>
  )
}

const pieces = [
  { offset: 0, length: 800 }, { offset: 100, length: 800 }, { offset: 200, length: 400 },
]
export function Reassembly() {
  const [here, select] = useState([false, false, true])
  const ready = here.every(Boolean)
  const total = pieces.reduce((sum, part, i) => sum + (here[i] ? part.length : 0), 0)
  return (
    <div className="card-demo" data-testid="reassembly">
      <p className="font-bold">The end of a weather report arrived first. Toggle the pieces to find what’s missing.</p>
      <div className="grid gap-1 my-2" role="group" aria-label="Received fragments">
        {pieces.map(({ offset, length }, i) => (
          <button type="button" key={i} aria-pressed={here[i]}
            className="demo-choice flex justify-between gap-1 items-center text-start"
            onClick={() => select(here.map((on, j) => i === j ? !on : on))}>
            <span>Offset {offset}<span className="block text-xs">{length} data bytes</span></span>
            <span>{i === 2 ? 'Final' : 'More'}</span>
          </button>
        ))}
      </div>
      <div className="bg-card rounded-xl p-3 font-bold text-sm tabular-nums" role="status" aria-atomic="true">
        <p>{fmt(total)} bytes present</p>
        <div className="flex my-2 gap-0.5" aria-hidden>
          {pieces.map((part, i) => <div key={i} className={'rounded h-7 ' + (here[i] ? 'bg-teal-shadow' : 'bg-rail')}
            style={{ flexGrow: part.length }} />)}
        </div>
        {pieces.map(({ offset, length }, i) => here[i] && <p key={i}>Bytes {fmt(offset * 8)}–{fmt(offset * 8 + length - 1)}</p>)}
        <p className="mt-2">{ready ? 'Complete. Deliver the datagram to UDP.' :
          !here[2] ? 'The receiver doesn’t know the end yet.' :
          here[0] ? 'Still missing bytes 800–1,599.' : here[1] ? 'Still missing bytes 0–799.' : 'Still missing bytes 0–1,599.'}</p>
      </div>
      <p className="mt-2 text-sm text-dim">Offsets count groups of eight bytes. The bar shows the three possible pieces. Only received ones are shaded.</p>
    </div>
  )
}

export function Burst() {
  const [width, group] = useState(60)
  // A 10 Gbit/s link runs at 1 Gbit/s, except the two seconds starting at t=20.
  const bins = Array.from({ length: 60 / width }, (_, i) => {
    const start = width * i
    const busy = Math.max(0, Math.min(22, start + width) - Math.max(start, 20))
    return 10 + 90 * busy / width
  })
  const peak = Math.max(...bins)
  return (
    <div className="card-demo" data-testid="burst-demo">
      <p className="font-bold">A backup filled the link for two seconds. Find it in the same minute of counters.</p>
      <div className="my-2 grid grid-cols-4 gap-1" role="group" aria-label="Averaging interval">
        {[1, 5, 10, 60].map(n => <button key={n} type="button" className="demo-choice !px-0" aria-pressed={width === n}
          onClick={() => group(n)}>{n} s</button>)}
      </div>
      <div className="rounded-xl bg-card p-3 text-sm font-bold tabular-nums" role="status" aria-atomic="true">
        <p>Highest {width}-second average · {fmt(peak, 1)}%</p>
        <div className="my-2 flex h-28 gap-px items-end bg-paper-2 rounded-md overflow-hidden" aria-hidden>
          {bins.map((v, i) => <span key={i} className={'flex-1 ' + (v === 100 ? 'bg-wrong-ink' : 'bg-teal-shadow')}
            style={{ height: v + '%' }} />)}
        </div>
        <div className="flex justify-between text-dim text-xs mb-2" aria-hidden>
          <span>0 s</span><span>20 s</span><span>40 s</span><span>60 s</span>
        </div>
        <p>Whole minute · 13%</p>
        <p className="mt-1">{width === 1 ? 'Full capacity from 20 s to 22 s. Check drops in that interval.' :
          'Averaging hides the peak. Try a shorter interval.'}</p>
      </div>
    </div>
  )
}
