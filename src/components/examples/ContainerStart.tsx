import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function ImageDownload() {
  const [fresh, reset] = useState(true)
  const [changed, edit] = useState(0)
  const [split, separate] = useState(true)
  const app = fresh || changed !== 2 && (changed !== 1 || !split)
  const fonts = fresh || changed !== 2 && (changed !== 0 || !split)
  const total = (app ? 40 : 0) + (fonts ? 20 : 0)
  return (
    <div className="card-demo" data-testid="image-download">
      <p className="font-bold">One station already has yesterday’s image. How much does it need to download for a new app?</p>
      <Choice label="What changed?" labels={['Board app', 'Fonts', 'Nothing']} index={changed} choose={edit} />
      <Toggle label="First download at a new station" on={fresh} change={reset} />
      <Toggle label="App and fonts in separate layers in both releases" on={split} change={separate} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-extrabold">{total} MB to download · {60 - total} MB reused</p>
        {split ? <div className="mt-2 grid gap-1">
          <p className={app ? 'bg-sky rounded-lg p-2' : 'bg-paper-2 rounded-lg p-2'}>Board app · 40 MB · {app ? 'Download' : 'Reuse'}</p>
          <p className={fonts ? 'bg-sky rounded-lg p-2' : 'bg-paper-2 rounded-lg p-2'}>Fonts · 20 MB · {fonts ? 'Download' : 'Reuse'}</p>
        </div> : <p className="mt-2 p-2 rounded-lg bg-paper-2">Combined layer · 60 MB · {app ? 'Download' : 'Reuse'}</p>}
        <p className="mt-2">{fresh ? 'An empty station has no layers to reuse.' : !total ? 'Both files match yesterday’s release.' :
          split ? 'The unchanged layer has the same digest as yesterday.' : 'A single file change gives the whole combined layer a new digest.'}</p>
      </div>
    </div>
  )
}

export function PodFit() {
  const [cores, setCores] = useState(1)
  const [memory, setMemory] = useState(0)
  const cpu = [2, 4, 8][cores]!
  const ram = [8, 16][memory]!
  const count = Math.min(6, cpu, Math.floor(ram / 2))
  return (
    <div className="card-demo" data-testid="pod-fit">
      <p className="font-bold">Fit six copies on one machine. Each needs 1 core and 2 GiB of memory. Which upgrade helps next?</p>
      <Choice label="Available cores" labels={['2', '4', '8']} index={cores} choose={setCores} />
      <Choice label="Available memory" labels={['8 GiB', '16 GiB']} index={memory} choose={setMemory} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-bold">{count} placed · {6 - count} waiting</p>
        <div className="grid grid-cols-6 gap-1 my-2" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => <div key={i} className={'rounded-md h-10 grid place-items-center font-bold ' +
            (i < count ? 'bg-teal-shadow text-card' : 'border-dashed border-2 border-dim')}>{i + 1}</div>)}
        </div>
        <p>{cpu - count} cores and {ram - 2 * count} GiB left.</p>
        <p className="mt-1">{count === 6 ? 'All six fit. Leave room for replacing them during updates.' :
          cpu === ram / 2 ? 'Both resources are full. Upgrading either one alone leaves two copies waiting.' :
            cpu === count ? 'The next copy needs a free core.' : 'The next copy needs another 2 GiB of memory.'}</p>
      </div>
    </div>
  )
}

export function ProbeStreak() {
  const [checks, record] = useState<boolean[]>([])
  const lastPass = checks.lastIndexOf(true)
  const streak = checks.length - lastPass - 1
  const stop = streak === 3
  const time = checks.length * 10
  return (
    <div className="card-demo" data-testid="probe-streak">
      <p className="font-bold">Liveness runs every ten seconds. Try two failures, one success and another failure. When does the service restart?</p>
      <div className="flex gap-2 my-3 flex-wrap">
        {[false, true].map(pass => <button type="button" className="demo-choice grow" key={String(pass)} disabled={stop}
          onClick={() => record([...checks, pass])}>{pass ? 'Pass' : 'Fail'} at {time + 10} s</button>)}
        <button type="button" className="demo-choice" onClick={() => record([])}>Reset</button>
      </div>
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-bold">{time} s · {streak} of 3 consecutive failures</p>
        <ol className="my-2 grid grid-cols-3 gap-1 text-center text-xs">
          {checks.slice(-6).map((pass, i) => {
            const second = (Math.max(0, checks.length - 6) + i + 1) * 10
            return <li className={'rounded-lg py-1.5 ' + (pass ? 'bg-right-wash text-right-ink' : 'bg-flame-wash-2 text-flame-ink-2')}
              key={second}>{second} s · {pass ? 'Pass' : 'Fail'}</li>
          })}
        </ol>
        <p>{stop ? 'Restart triggered. The three failures span 20 seconds from first to last.' :
          checks.length && !streak ? 'Success resets the count. Earlier failures no longer contribute.' :
            'Still running. The next check is at ' + (time + 10) + ' seconds.'}</p>
      </div>
    </div>
  )
}
