import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

const releases = [
  { name: 'East', build: 'A', helper: '2.4', source: 'Monday', builder: 'Shop CI' },
  { name: 'West', build: 'B', helper: '2.5', source: 'Friday', builder: 'Shop CI' },
]

export function ReleaseEvidence() {
  const [shop, visit] = useState(0)
  const [source, read] = useState(0)
  const [visited, track] = useState<number[]>([])
  const info = releases[shop]!
  return (
    <div className="card-demo" data-testid="release-evidence">
      <p className="font-bold">A notice mentions PrintLeaf 2.4. Find the shop running that version. Try the records available to the release team.</p>
      <Choice label="Shop" labels={releases.map(r => r.name)} index={shop} choose={i => {
        visit(i)
        if (source === 1 && !visited.includes(i)) track([...visited, i])
      }} />
      <Choice label="Record" labels={['Deployment', 'Inventory', 'Provenance']} index={source} choose={i => {
        read(i)
        if (i === 1 && !visited.includes(shop)) track([...visited, shop])
      }} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <p className="font-extrabold">{info.name} · Build {info.build}</p>
        <p className="font-mono my-2">{[info.name + ' till → ' + info.build, 'Receipt 1.2 → PrintLeaf ' + info.helper,
          info.builder + ' · ' + info.source + ' → ' + info.build][source]}</p>
        <p>{['The deployment identifies the running build. Which packages did it include?',
          info.helper === '2.4' ? 'This build includes the version named in the notice.' : 'A different version is installed at this shop.',
          'This record identifies the builder and source. Read the inventory for the helper version.'][source]}</p>
        {visited.length === 2 && <strong className="block mt-2">Both inventories checked. Follow up on East’s build A.</strong>}
      </div>
    </div>
  )
}

export function ReleaseRights() {
  const [reviewed, review] = useState(false)
  const [job, choose] = useState(0)
  const [approved, permit] = useState(false)
  const ready = job === 1 && reviewed && approved
  return (
    <div className="card-demo" data-testid="release-rights">
      <p className="font-bold">Start with a proposed change. Give only the protected release job temporary publish access.</p>
      <Choice label="Which job is running?" labels={['Test', 'Release']} index={job} choose={choose} />
      <Toggle label="Reviewed and merged into main" on={reviewed} change={review} />
      <Toggle label="Production environment approved" on={approved} change={permit} />
      <div role="status" className="bg-card rounded-xl text-sm p-3" aria-atomic>
        <p>Tests · Available</p>
        <p className="font-extrabold">Publish role · {ready ? 'Temporary access' : 'Not issued'}</p>
        <p className="mt-2">{job === 0 ? 'This job needs only test inputs. It never receives the publish role.' :
          !reviewed ? 'The release needs a reviewed build from main.' :
            !approved ? 'The reviewed build still needs the environment approval.' :
              'All three conditions match. The release job can request its limited grant.'}</p>
      </div>
    </div>
  )
}

const checks = ['Source review', 'Component list', 'Mail test']
const evidence = [
  'The source check shows which fields the template uses.',
  'The inventory lists the mail library in this build.',
  'The delivery test confirms the recipient and amount on the sample order.',
]
export function ReleaseCoverage() {
  const [passed, confirm] = useState(false)
  const [last, inspect] = useState<number>()
  const [online, connect] = useState(false)
  const covered = passed ? 3 : 2
  return (
    <div className="card-demo" data-testid="release-coverage">
      <p className="font-bold">A release report says “No failures”. Inspect the checks. Can you get evidence for all three?</p>
      <Toggle label="Mail test service online" on={online} change={value => {
        connect(value)
        inspect(undefined)
      }} />
      <div className="grid gap-1 my-2" role="group" aria-label="Release checks">
        {checks.map((name, i) => <button type="button" key={i} className="demo-choice flex flex-wrap gap-x-2 justify-between"
          onClick={() => {
            inspect(i)
            if (i === 2) confirm(online)
          }}>
          <span>{i === 2 ? 'Run mail test' : name}</span><span>{i < 2 || passed ? '✓ Passed' : 'Skipped'}</span>
        </button>)}
      </div>
      <div role="status" className="rounded-xl p-3 bg-card text-sm" aria-atomic>
        <strong>{covered} of 3 covered · 0 failures</strong>
        <p className="mt-1">{last !== undefined && last < 2 ? evidence[last] :
          passed ? evidence[2] : online ? 'The mail service is ready. The test still needs to run.' :
            last === 2 ? 'Skipped again. Bring the test inbox online and rerun the mail test.' :
              'The test inbox was offline. You have no evidence about delivery.'}</p>
      </div>
    </div>
  )
}

export function PatchQueue() {
  const [arrivals, enter] = useState(15)
  const [rate, close] = useState(25)
  const net = rate - arrivals
  const finish = net > 0 ? Math.ceil(300 / net) : null
  const remaining = Math.max(0, 300 - 10 * net)
  return (
    <div className="card-demo" data-testid="patch-queue">
      <p className="font-bold">Start with 300 distinct items. Find a plan that clears the queue in ten weeks even as new reports arrive.</p>
      <Choice label="New items per week" labels={['5', '15', '30']} index={[5, 15, 30].indexOf(arrivals)}
        choose={i => enter([5, 15, 30][i]!)} />
      <Choice label="Fixes per week" labels={['25', '30', '45', '60']} index={[25, 30, 45, 60].indexOf(rate)}
        choose={i => close([25, 30, 45, 60][i]!)} />
      <div className="bg-card rounded-xl p-3 text-sm" role="status" aria-atomic>
        <p className="font-bold">{net > 0 ? net + ' fewer' : net < 0 ? -net + ' more' : 'No change'} each week</p>
        <div className="my-2 h-24 flex items-end gap-1 border-b-2 border-rail" aria-hidden>
          {Array.from({ length: 11 }, (_, i) => <i key={i} className="grow bg-teal-shadow rounded-t"
            style={{ height: Math.max(0, 300 - i * net) / 3.5 + '%' }} />)}
        </div>
        <p className="flex justify-between font-bold mb-2"><span>Start · 300</span><span>Week 10 · {remaining}</span></p>
        <strong>{finish ? 'Clear after ' + finish + ' weeks.' : 'The queue cannot clear at this rate.'}</strong>
      </div>
    </div>
  )
}
