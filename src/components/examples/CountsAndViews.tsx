import { useState } from 'react'
import { Choice, Range, Toggle } from './LabControls'
import { fmt } from '../../lib/interactive/models'

export function ReportViews() {
  const [role, set] = useState(1)
  const [guard, check] = useState(true)
  const [operation, request] = useState(0)
  const app = !guard || operation === 0
  const db = role >= operation
  return (
    <div className="card-demo" data-testid="report-views">
      <p className="font-bold">A report needs only the totals. Test what happens if the app skips a check.</p>
      <Choice label="Report role" labels={['Summary views', 'All reads', 'Reads and writes']} index={role} choose={set} />
      <Toggle label="App checks the operation" on={guard} change={check} />
      <Choice label="Job requests" labels={['Read totals', 'Read addresses', 'Update an order']} index={operation} choose={request} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-extrabold">App · {app ? 'Passed' : 'Blocked'} → Database · {!app ? 'No request' : db ? 'Allowed' : 'Denied'}</p>
        <p>{!operation ? 'The job can still produce the report. Now test an operation outside its scope.' :
          !app ? 'The app stopped the request. Turn its check off to test the second layer.' :
          db ? 'The role permits more than this job needs. Restrict it to the approved views.' :
          'The database stopped the operation even though the app let it through.'}</p>
      </div>
    </div>
  )
}

export function UploadPath() {
  const [direct, change] = useState(true)
  const [count, choose] = useState(100)
  const [mb, size] = useState(0)
  const amount = count * (mb ? 90 : 3)
  return (
    <div className="card-demo" data-testid="upload-path">
      <p className="font-bold">Trace the photo bytes. Leave out small messages such as the upload permission and the final receipt.</p>
      <Range label="Photos" min={10} max={200} step={10} value={count} change={choose} />
      <Choice label="File size" labels={['3 MB', '90 MB']} index={mb} choose={size} />
      <Toggle label="Upload directly to private storage" on={direct} change={change} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="flex gap-1 flex-wrap items-center mb-2 font-extrabold">
          <span className="bg-sky py-1 px-2 rounded">Phone</span> →
          {!direct && <><span className="bg-gold-soft-2 py-1 px-2 rounded">App</span> →</>}
          <span className="bg-right-wash py-1 px-2 rounded">Bucket</span>
        </p>
        <p>Phone sends · {fmt(amount)} MB</p>
        <p>App receives · {direct ? 0 : fmt(amount)} MB</p>
        <p>App forwards · {direct ? 0 : fmt(amount)} MB</p>
        <p className="font-extrabold">Storage gets · {fmt(amount)} MB</p>
      </div>
    </div>
  )
}

const songs = ['Rain', 'Sun', 'Moon']

export function SongCount() {
  const [plays, record] = useState([0, 0, 1])
  const [combine, change] = useState(false)
  const counts = songs.map((_, i) => plays.filter(s => s === i).length)
  const size = combine ? counts.filter(n => n > 0).length : plays.length
  return (
    <div className="card-demo" data-testid="song-count">
      <p className="font-bold">Add plays to one mapper. What happens to the shuffle if it adds up repeated plays first?</p>
      <div className="flex flex-wrap gap-1 mt-2">
        {songs.map((song, i) => <button key={song} type="button" className="demo-choice grow" disabled={plays.length >= 12}
          onClick={() => record([...plays, i])}>Play {song}</button>)}
      </div>
      <Toggle label="Add up each song before sending" on={combine} change={change} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-bold">Shuffle · {size} {size === 1 ? 'pair' : 'pairs'}</p>
        <div className="flex gap-1 flex-wrap my-2">
          {(combine ? counts.flatMap((n, i) => n ? [i] : []) : plays).map((i, k) => (
            <span key={k} className={'rounded-md px-2 py-1 ' + ['bg-sky', 'bg-gold-soft-2', 'bg-lilac-soft'][i]}>
              {songs[i]} · {combine ? counts[i] : 1}
            </span>
          ))}
        </div>
        <p>Reducer totals · {counts.map((n, i) => songs[i] + ' ' + n).join(', ')}</p>
      </div>
      <button className="btn-text text-teal text-sm" type="button" onClick={() => record([0, 0, 1])}>Restore three plays</button>
    </div>
  )
}

export function VoteTime() {
  const [lag, delay] = useState(80)
  const [useTap, key] = useState(false)
  const arrival = lag + 50
  const minute = Math.floor(arrival / 60)
  const bin = useTap ? 0 : minute
  return (
    <div className="card-demo" data-testid="vote-time">
      <p className="font-bold">The tap happened at 12:00:50. Move the delivery time across a minute boundary.</p>
      <Range label="Delivery delay" min={0} max={120} unit=" s" value={lag} step={5} change={delay} />
      <Choice label="Group votes by" labels={['Arrival', 'Tap']} index={Number(useTap)} choose={i => key(!!i)} />
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm">
        <p>Arrived at 12:0{minute}:{String(arrival % 60).padStart(2, '0')}</p>
        <div className="flex gap-2 text-center mt-2" aria-hidden>
          {[0, 1, 2].map(i => <span className="flex-1" key={i}>
            <span className={'block rounded-md py-2 font-bold ' + (i === bin ? 'bg-teal-shadow text-card' : 'bg-paper-3')}>{i === bin ? '+1' : '0'}</span>
            12:0{i}
          </span>)}
        </div>
        <p className="font-bold mt-2">Counted in 12:0{bin}. {!minute ? 'Both clocks agree on this minute.' :
          useTap ? 'Update the earlier bar while it still accepts corrections.' : 'This chart shows when the server got the work.'}</p>
      </div>
    </div>
  )
}

export function SpikeSeries() {
  const [spike, adjust] = useState(100)
  const [mode, pick] = useState(1)
  const raw = [10, 10, spike, 10, 10, 10]
  const average = Number(((spike + 50) / 6).toFixed(1))
  const values = mode === 0 ? raw : mode === 1 ? [average] : [average, spike]
  return (
    <div className="card-demo" data-testid="spike-series">
      <p className="font-bold">CPU stayed at 10% except for the third sample. Would a monthly chart tell you it passed 80%?</p>
      <Range label="Third sample" min={10} max={100} value={spike} step={10} unit="%" change={adjust} />
      <Choice label="Keep" labels={['Every 10 s', 'Minute mean', 'Mean and max']} index={mode} choose={pick} />
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm font-bold">
        <div className="flex gap-2 relative h-20 border-b border-rail" aria-hidden>
          {values.map((n, i) => <div key={i} className="grow self-end rounded-t bg-teal" style={{ height: n + '%' }} />)}
          <span className="absolute inset-x-0 top-1/5 border-b-2 border-dashed border-chalk" />
        </div>
        <p className="my-1">{values.map(n => n + '%').join(' · ')}</p>
        <p>{spike <= 80 ? 'No sample exceeds the threshold.' : mode === 1 ?
          'The mean hides the spike. No individual observation survives.' :
          mode === 2 ? 'The maximum reveals the spike, but the time within the minute is gone.' : 'The third sample passed the threshold.'}</p>
      </div>
    </div>
  )
}

export function LetterID() {
  const [position, insert] = useState(0)
  const [rule, choose] = useState(0)
  const chars = [...'cats'].map((letter, i) => ({ letter, id: 'ABCD'[i]! }))
  chars.splice(position, 0, { letter: 's', id: 'E' })
  const remove = rule === 2 ? chars.findIndex(c => c.id === 'D') : 3 + Number(rule === 1 && position <= 3)
  return (
    <div className="card-demo" data-testid="letter-id">
      <p className="font-bold">Ben deleted the original s, labelled D. Isha inserts another s, labelled E. Keep Isha’s letter.</p>
      <Choice label="Insert E" labels={['At the start', 'Before D', 'After D']} index={[0, 3, 4].indexOf(position)}
        choose={i => insert([0, 3, 4][i]!)} />
      <Choice label="Apply the delete" labels={['Position 4', 'Shift position', 'Find D']} index={rule} choose={choose} />
      <div role="status" aria-atomic className="rounded-xl bg-card p-3 text-sm">
        <div className="flex gap-1 justify-center" aria-hidden>
          {chars.map(({ letter, id }, i) => (
            <div key={id} className={'grow text-center rounded-lg py-1 ' + (i === remove ? 'bg-wrong-soft text-wrong-ink' : id === 'E' ? 'bg-right-wash text-right-ink' : 'bg-paper-2')}>
              <b className="block text-xs">{id}</b><span className={'font-mono text-xl ' + (i === remove ? 'line-through' : '')}>{letter}</span>
            </div>
          ))}
        </div>
        <p className="my-1 font-bold">Delete {chars[remove]!.id} at {remove + 1} → {chars.filter((_, i) => i !== remove).map(c => c.letter).join('')}</p>
        <p>{chars[remove]!.id === 'D' ? 'Both edits survived.' : chars[remove]!.id === 'E' ?
          'The word looks right, but Isha’s new s was removed. Check the letter IDs.' : 'Position four now points at t. Ben wanted to remove D.'}</p>
      </div>
    </div>
  )
}
