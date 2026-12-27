import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

const calls = ['A', 'B', 'C', 'A', 'C', 'D', 'C']
export function RepeatCalls() {
  const [report, change] = useState(0)
  const [volume, count] = useState(false)
  const repeats = new Set(calls.filter((v, i) => calls.indexOf(v) < i)).size
  return (
    <div className="card-demo" data-testid="repeat-calls">
      <p className="font-bold">A support team wants to count {volume ? 'calls this week' : 'people who called at least twice this week'}. What is the least detail it needs?</p>
      <Toggle label="Switch to counting calls only" on={volume} change={count} />
      <Choice label="Send to the analyst" labels={['Caller name', 'Weekly token', 'Total only']} index={report} choose={change} />
      <div className="bg-card p-3 rounded-xl text-sm" role="status" aria-atomic>
        {report < 2 && <ol className="flex flex-wrap gap-1 mb-2" aria-label="Seven calls">
          {calls.map((name, i) => <li className="font-extrabold bg-sky-wash text-teal-shadow rounded-lg py-1 px-2" key={i}>
            {report === 0 ? ({ A: 'Dev', B: 'Sara', C: 'Asha', D: 'Jay' } as Record<string, string>)[name] : 'ID ' + name}
          </li>)}
        </ol>}
        <p>{calls.length} calls in total</p>
        <p className="font-extrabold mb-1">Repeat callers · {report === 2 ? 'Unknown' : repeats}</p>
        {volume ? report === 2 ? 'The total answers the new question. No link between calls is needed.' :
          'You can count calls with less detail. Drop the link between visits.' :
          report === 2 ? 'Seven calls could all come from one person or from seven people. The total cannot tell you.' :
            report === 1 ? 'A and C called more than once. The tokens link calls for this week, so keep the rows protected.' :
              'The repeated names stand out here. Names can be shared by different people and add personal details. Try the weekly token.'}
      </div>
      <p className="text-sm text-dim mt-2">Four fictional callers. A restricted service assigns one token per person for this week.</p>
    </div>
  )
}

export function BackupVersions() {
  const [newer, rotate] = useState(true)
  const [earlier, retain] = useState(false)
  const [authorised, grant] = useState(true)
  const check = (version: number) => !authorised ? 'No permission' :
    version === 1 && !earlier ? 'Version 1 offline' : 'Readable'
  return (
    <div className="card-demo" data-testid="backup-versions">
      <p className="font-bold">Rehearse a restore after a key change. Can the recovery worker open both archives?</p>
      <Toggle label="Use version 2 for today’s backup" on={newer} change={rotate} />
      <Toggle label="Keep version 1 available for reads" on={earlier} change={retain} />
      <Toggle label="Authorise the recovery worker" on={authorised} change={grant} />
      <div role="status" aria-atomic className="rounded-xl bg-card text-sm p-3">
        {[1, newer ? 2 : 1].map((version, i) =>
          <div key={i} className="flex gap-3 py-2 items-center">
            <svg viewBox="0 0 50 46" width="50" height="46" className="shrink-0" aria-hidden>
              <path d="M3 10V4H20L26 10H46V41H3Z" fill="var(--color-gold-soft-2)" stroke="var(--color-gold-ink-2)" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M3 17H46" stroke="var(--color-gold-ink-2)" strokeWidth="2" />
              <circle cx="35" cy="32" r="12" fill={check(version) === 'Readable' ? 'var(--color-right-ink)' : 'var(--color-wrong-ink)'} />
              <path d={check(version) === 'Readable' ? 'M29 32l4 4 8-8' : 'M31 28l8 8m0-8-8 8'} stroke="var(--color-card)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>{i ? 'Today' : 'Yesterday'} · v{version}<strong className="block">{check(version)}</strong></div>
          </div>)}
        <p className="mt-2">{!authorised ? 'The files are present, but the key service refuses the worker’s request.' :
          !earlier ? 'A backup still needs the version that protected its data key.' :
            'Both reads work. Check the restored records before using them.'}</p>
      </div>
      <p className="text-dim text-sm mt-2">Simulated backups. Changing today’s setting replays the write with that version available. Yesterday’s file stays the same.</p>
    </div>
  )
}

const tasks = ['Introduce version 2', 'Move day worker', 'Move night worker', 'Retire version 1']
export function ChangeKey() {
  const [done, set] = useState<number[]>([])
  const available = done.includes(0)
  const retired = done.includes(3)
  const missed = retired && !(done.includes(1) && done.includes(2))
  const gap = retired && done.indexOf(3) < 3
  return (
    <div className="card-demo" data-testid="change-key">
      <p className="font-bold">Move both workers to version 2. Keep both shifts connected throughout a planned change.</p>
      <div className="grid gap-1 my-2">
        {tasks.map((label, i) => <button className="demo-choice text-start" type="button" key={i}
          onClick={() => set([...done, i])} disabled={done.includes(i) || !available && i > 0}>
          {done.includes(i) && '✓ '}{label}
        </button>)}
      </div>
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <p>Accepted · {retired ? 'v2' : available ? 'v1 and v2' : 'v1'}</p>
        {['Day', 'Night'].map((name, i) => <p key={i} className="font-extrabold">
          {name} · {done.includes(i + 1) ? 'v2' : retired ? 'Offline' : 'v1'}
        </p>)}
        <p className="mt-2">{missed ? 'A worker still needed v1. Move it to v2 to restore service.' :
          gap ? 'Both workers are back. Replay to avoid the earlier interruption.' :
            retired ? 'Both shifts stayed online. Version 1 is retired.' :
              !available ? 'Start by allowing the new version.' :
                done.length === 3 ? 'Both workers now use v2. The old version can retire.' :
                  'The service accepts both versions during the move.'}</p>
      </div>
      <button className="demo-choice mt-2 w-full" type="button" onClick={() => set([])}>Replay the change</button>
    </div>
  )
}
