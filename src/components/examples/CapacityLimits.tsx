import { useState } from 'react'
import { Choice, Toggle } from './LabControls'

export function ArrivalClock() {
  const [open, switchModel] = useState(false)
  const [delay, test] = useState(2)
  const pause = [1, 3, 5][delay]!
  const starts = Array.from({ length: 8 }, (_, i) => open || i < 2 || i >= 2 + pause)
  const count = starts.filter(Boolean).length
  return (
    <div className="card-demo" data-testid="arrival-clock">
      <p className="font-bold">A shop serves one shopper per second. At second 2 it pauses. Compare one client waiting for replies with independent arrivals each second.</p>
      <Choice label="Test model" labels={['Wait for reply', 'Keep arriving']} index={Number(open)} choose={i => switchModel(!!i)} />
      <Choice label="Pause length" labels={['1 s', '3 s', '5 s']} index={delay} choose={test} />
      <div role="status" aria-atomic className="rounded-xl p-3 bg-card text-sm">
        <p className="font-bold">Starts by second · {count} of 8</p>
        <div className="my-2 grid grid-cols-8 gap-1 text-center" aria-hidden>
          {starts.map((sent, i) => <div key={i} className="text-xs">{i}
            <div className={'mt-1 h-8 grid place-items-center rounded ' + (sent ? i >= 2 && i < 2 + pause ?
              'bg-gold-soft-2 text-gold-ink-2' : 'bg-teal-shadow text-card' : 'bg-paper-2')}>{sent ? '●' : '–'}</div>
          </div>)}
        </div>
        <p>{open ? pause + ' arrivals during the pause. Those customers have to wait.' :
          'The waiting client started no new requests for ' + pause + (pause === 1 ? ' second.' : ' seconds.')}</p>
      </div>
    </div>
  )
}

export function PeakFit() {
  const [rate, setRate] = useState(0)
  const [lost, remove] = useState(1)
  const [plan, scale] = useState(0)
  const peak = [5000, 6000][rate]!
  const count = [20, 24, 28, 32][plan]!
  const serving = count - 4 * lost
  const gap = serving * 250 - peak
  return (
    <div className="card-demo" data-testid="peak-fit">
      <p className="font-bold">Each worker serves 250 requests per second. Find the smallest fleet that can cover the sale.</p>
      <Choice label="Demand per second" labels={['5,000', '6,000']} index={rate} choose={setRate} />
      <Choice label="Workers unavailable" labels={['0', '4', '8']} index={lost} choose={remove} />
      <Choice label="Fleet size" labels={['20', '24', '28', '32']} index={plan} choose={scale} />
      <div className="rounded-xl bg-card p-3 text-sm" role="status" aria-atomic>
        <div className="grid grid-cols-8 gap-1 mb-2" aria-hidden>
          {Array.from({ length: count }, (_, i) => <i key={i} className={'h-4 rounded ' +
            (i >= serving ? 'bg-rail' : i * 250 >= peak ? 'bg-right-soft border-2 border-right-ink' : 'bg-teal-shadow')} />)}
        </div>
        <strong>{serving} working · {serving * 250} requests per second</strong>
        <p>{gap < 0 ? -gap + ' per second over capacity.' : !gap ? 'An exact fit for the forecast.' :
          gap + ' spare per second. Can you use fewer workers?'}</p>
      </div>
    </div>
  )
}

export function NodeQuota() {
  const [range, choose] = useState(0)
  const [cores, increase] = useState(0)
  const free = [1019, 2043, 4091][range]!
  const cpu = [320, 640, 960][cores]!
  const addresses = Math.floor(free / 31)
  const machines = Math.min(addresses, cpu / 8, 120)
  return (
    <div className="card-demo" data-testid="node-quota">
      <p className="font-bold">A machine and its Pods need 31 addresses and 8 virtual CPU cores. Allow 120 machines with five addresses reserved per subnet.</p>
      <Choice label="Subnet size" labels={['/22', '/21', '/20']} index={range} choose={choose} />
      <Choice label="Available virtual cores" labels={['320', '640', '960']} index={cores} choose={increase} />
      <div role="status" aria-atomic className="bg-card p-3 rounded-xl text-sm">
        <p>Addresses · {free} ÷ 31 fits {addresses} machines</p>
        <p>CPU · {cpu} ÷ 8 fits {cpu / 8} machines</p>
        <p className="font-bold mt-2">{machines} of 120 fit</p>
        <p>{machines === 120 ? 'The launch fits both allowances. Check supply separately.' :
          machines === addresses ? 'Address space runs out first.' : 'The CPU quota runs out first.'}</p>
      </div>
    </div>
  )
}

export function ZoneSurvival() {
  const [four, expand] = useState(false)
  const [loss, fail] = useState(true)
  const [units, prepare] = useState(1)
  const size = [70, 100, 105, 120][units]!
  const count = four ? 4 : 3
  const available = (count - Number(loss)) * size
  return (
    <div className="card-demo" data-testid="zone-survival">
      <p className="font-bold">Serve 210 units of demand with one zone offline. What changes if the service has four zones?</p>
      <Toggle label="Use four equal zones" on={four} change={expand} />
      <Choice label="Capacity per zone" labels={['70', '100', '105', '120']} index={units} choose={prepare} />
      <Toggle label="Lose one zone" on={loss} change={fail} />
      <div role="status" aria-atomic className="bg-card rounded-xl p-3 text-sm">
        <div className="flex gap-2 mb-2">
          {Array.from({ length: count }, (_, i) => <p key={i} className={'grow text-center p-1 rounded-lg ' +
            (loss && i === 2 ? 'bg-wrong-soft text-wrong-ink' : 'bg-sky text-teal-shadow')}>
            {'ABCD'[i]}<br /><strong>{loss && i === 2 ? 'Off' : size}</strong>
          </p>)}
        </div>
        <p>Prepared · {size * count} / Available · {available}</p>
        <strong>{available < 210 ? 210 - available + ' units short' : 'Peak covered · ' + (available - 210) + ' spare'}</strong>
      </div>
    </div>
  )
}
