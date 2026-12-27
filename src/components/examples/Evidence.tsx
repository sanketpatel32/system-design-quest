import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function ArchiveWindow() {
  const [source, select] = useState(0)
  const [gap, setGap] = useState(true)
  const [age, setAge] = useState(20)
  const expired = age > (source === 0 ? 7 : 30)
  const missing = source === 1 && gap
  return (
    <div className="card-demo" data-testid="archive-window">
      <p className="font-bold">E42 started at 08:58. Its result was due just after 09:00. Compare sources, then change when the team asks.</p>
      <Choice label="Search" labels={['Local · 7 days', 'Archive · 30 days']} index={source} choose={select} />
      <Choice label="Time since export" labels={['2 days', '20 days', '45 days']} index={[2, 20, 45].indexOf(age)}
        choose={i => setAge([2, 20, 45][i]!)} />
      <Toggle label="Archive missed 09:00 to 10:00" on={gap} change={setGap} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-bold">{expired ? 'Records expired' : missing ? '1 event · Outcome unknown' : '2 events · Export completed'}</p>
        {!expired && <div className="font-mono text-xs my-2">
          <p>08:58 · E42 · Started</p>
          <p>{missing ? '09:00–10:00 · Gap' : '09:04 · E42 · Completed'}</p>
        </div>}
        <p className="mt-1">{expired ? age > 30 ? 'Both sources have expired by now.' : 'The local copy has gone. Check the archive.' :
          missing ? 'The archive received the start, but missed the next hour. An absent result cannot establish failure.' :
            'The job finished. To show who received the file, look for a separate delivery receipt.'}</p>
      </div>
    </div>
  )
}

const trail = [
  ['09:00', 'File becomes public', 'The response window starts here. Review earlier records if the publication time is uncertain.'],
  ['10:15', 'Build 17 signed', 'Check this release with its owner. Use of the key is recorded. Approval is still unknown.'],
  ['12:00', 'Alert reaches team', 'The alert is three hours after publication. The team needs records from before noon.'],
  ['12:05', 'Grant suspended', 'The key is now disabled. Its earlier activity still needs review.'],
]
export function IncidentTimeline() {
  const [start, select] = useState(2)
  const [event, inspect] = useState(2)
  return (
    <div className="card-demo" data-testid="incident-timeline">
      <p className="font-bold">A key appears in a public file at 09:00. Which release needs review? Change the start time and inspect an event.</p>
      <Choice label="Show events from" labels={['09:00', '10:15', '12:00']} index={start} choose={i => {
        select(i)
        inspect(i)
      }} />
      <div className="grid gap-1 mb-3">
        {trail.map(([time, label], i) => i >= start && (
          <button type="button" className="demo-choice text-left flex items-center gap-3" aria-pressed={event === i}
            key={time} onClick={() => inspect(i)}><span className="font-mono">{time}</span>{label}</button>
        ))}
      </div>
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <strong>{['Full window', 'First 75 minutes missing', 'First three hours missing'][start]}</strong>
        <p className="mt-1">{trail[event]![2]}</p>
      </div>
    </div>
  )
}
