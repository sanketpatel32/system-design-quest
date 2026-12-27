import { useState } from 'react'
import { PlayerDisplay } from '../art/PlayerDisplay'

export function CoverPlayer() {
  const [separate, isolate] = useState(false)
  const [crash, fail] = useState(false)
  const alive = separate || !crash
  return (
    <div className="card-demo" data-testid="cover-player">
      <p className="font-bold">A music player loads artwork in the background. What survives a fatal decoder error?</p>
      <fieldset className="my-2">
        <legend className="font-bold text-sm">Run the decoder in</legend>
        <div className="grid grid-cols-2 gap-2 mt-1">
          {['Another thread', 'Another process'].map((label, i) =>
            <button type="button" key={label} className="demo-choice" aria-pressed={separate === !!i} onClick={() => isolate(!!i)}>
              {label}
            </button>)}
        </div>
      </fieldset>
      <div className="rounded-xl bg-card p-3" role="status" aria-atomic>
        <PlayerDisplay playing={alive} art={crash ? separate ? 'default' : 'missing' : 'ready'}
          title={alive ? 'Still playing' : 'Playback stopped'} subtitle={crash ? 'Cover unavailable' : 'Cover loaded'} />
        <ul className="mt-3 text-sm font-bold border-y border-rail divide-y divide-rail">
          <li className="py-1.5 flex flex-wrap gap-x-2 justify-between"><span>Player · PID 14</span><span>{alive ? 'Running' : 'Exited'}</span></li>
          <li className="py-1.5 flex flex-wrap gap-x-2 justify-between"><span>Decoder · PID {separate ? 15 : 14}</span><span>{crash ? 'Exited' : 'Running'}</span></li>
        </ul>
        <p className="mt-2 text-sm">{crash ? separate ?
          'Only process 15 stopped. The player can show a default cover and restart the decoder.' :
          'Both threads belonged to process 14. The fatal signal ended the whole process.' :
          'PID means process ID. Watch which IDs disappear when the decoder crashes.'}</p>
      </div>
      <button type="button" className="demo-choice w-full mt-2" onClick={() => fail(!crash)}>
        {crash ? 'Restart with a good cover' : 'Simulate a decoder crash'}
      </button>
    </div>
  )
}

const jobs = ['Mix', 'Draw', 'Poll']
export function RoundRobin() {
  const [waiting, block] = useState(false)
  const [rounds, play] = useState(0)
  const queue = waiting ? jobs.slice(0, 2) : jobs
  const history = Array.from({ length: rounds }, (_, i) => queue[i % queue.length])
  const upcoming = [...queue.slice(rounds % queue.length), ...queue.slice(0, rounds % queue.length)]
  return (
    <div className="card-demo" data-testid="cpu-turns">
      <p className="font-bold">Mix sound and draw frames on one CPU. A third task keeps checking for data that won’t arrive during these 12 ms.</p>
      <label className="flex gap-2 items-center font-bold text-sm min-h-11 cursor-pointer">
        <input type="checkbox" checked={waiting} className="accent-teal-shadow size-5 shrink-0"
          onChange={e => block(e.currentTarget.checked)} />
        Replay with Poll asleep until data arrives
      </label>
      <div className="p-3 rounded-xl bg-card text-sm font-bold" role="status" aria-atomic>
        <p>{rounds < 6 ? 'Ready · ' + upcoming.join(' → ') : 'End of the 12 ms sample'}</p>
        <ol aria-label="One block per 2 ms slice" className="grid grid-cols-3 gap-1 mt-2 mb-3">
          {Array.from({ length: 6 }, (_, i) => {
            const task = history[i]
            return (
              <li key={i} className={'rounded-lg p-1 text-center ' + (!task ? 'bg-paper-2 text-dim' :
                task === 'Poll' ? 'bg-gold-soft-2 text-gold-ink-2' : 'bg-teal-shadow text-card')}>
                <span className="block text-xs tabular-nums">{2 * i}–{2 * i + 2} ms</span>
                {task ?? '…'}
              </li>
            )
          })}
        </ol>
        <p>Mix and Draw · {history.filter(t => t !== 'Poll').length * 2} ms</p>
        <p>Polling · {history.filter(t => t === 'Poll').length * 2} ms</p>
      </div>
      <div className="flex flex-wrap mt-2 gap-2">
        <button className="demo-choice grow" type="button" disabled={rounds >= 6} onClick={() => play(rounds + 1)}>Run 2 ms</button>
        <button className="demo-choice grow" type="button" onClick={() => play(rounds === 6 ? 0 : 6)}>
          {rounds === 6 ? 'Restart' : 'Finish 12 ms'}
        </button>
      </div>
      <p className="mt-2 text-sm text-dim">Round robin gives each ready task a turn. This trace ignores the time it takes to switch.</p>
    </div>
  )
}

const message = 'ORDER42'
export function PartialWrite() {
  const [size, accept] = useState(3)
  const [offset, retry] = useState<number | null>(null)
  const written = message.slice(0, size)
  const result = written + (offset === null ? '' : message.slice(offset))
  return (
    <div className="card-demo" data-testid="partial-write">
      <p className="font-bold">You asked to send ORDER42. The first write accepted only part of it. Finish the message without repeating a byte.</p>
      <fieldset className="mt-2">
        <legend className="text-sm font-bold">Bytes accepted on the first call</legend>
        <div className="flex gap-1 mt-1">
          {[2, 3, 5].map(n => <button className="demo-choice grow" type="button" key={n} aria-pressed={n === size}
            onClick={() => { accept(n); retry(null) }}>{n}</button>)}
        </div>
      </fieldset>
      <div className="rounded-xl p-3 bg-card my-3">
        <p className="font-bold text-sm">Where will the second write start?</p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] gap-1 my-2" role="group" aria-label="Start at byte">
          {[...message].map((char, i) => <button className="demo-choice" type="button" key={i} aria-pressed={offset === i}
            aria-label={'Byte ' + i + ' · ' + char} onClick={() => retry(i)}>
            <span className="block text-xs">{i}</span><span className="block text-base font-mono">{char}</span>
          </button>)}
        </div>
        <div role="status" aria-atomic>
          <p className="text-sm font-bold">Received · <code className="text-base">{result}</code></p>
          <p className="text-sm">{offset === null ? 'Choose the first unsent byte. Counting starts at zero.' :
            offset === size ? 'Complete. The second call sent only ' + message.slice(offset) + '.' :
              offset < size ? 'You sent ' + message.slice(offset, size) + ' twice. Move the starting position forward.' :
                'You skipped ' + message.slice(size, offset) + '. Move the starting position back.'}</p>
        </div>
      </div>
      <p className="text-sm text-dim">The second call accepts the whole suffix here. In a real loop, check the count again.</p>
    </div>
  )
}
