import { useId, useState } from 'react'
import { fmt } from '../../lib/interactive/models'

const authors = ["D'Souza", 'Khan', 'Iyer']
const books = [
  { title: 'The Last Ferry', year: 2019, author: authors[0] },
  { title: 'A Sunday Walk', year: 2022, author: authors[0] },
  { title: 'Rooftop Gardens', year: 2008, author: authors[1] },
]

export function BoundValue() {
  const [author, select] = useState(authors[0]!)
  const [year, sortByYear] = useState(false)
  const matches = books.filter(b => b.author === author)
    .sort((a, b) => year ? a.year - b.year : a.title.localeCompare(b.title))
  return (
    <div className="card-demo" data-testid="binding-demo">
      <p className="font-bold">Which control changes the query structure?</p>
      <div className="mt-2 grid grid-cols-2 gap-2 font-bold text-sm">
        <label>Author
          <select className="field block mt-1 w-full !px-1" value={author} onChange={e => select(e.currentTarget.value)}>
            {authors.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>Sort by
          <select className="field block mt-1 w-full !px-1" value={year ? 'Year' : 'Title'}
            onChange={e => sortByYear(e.currentTarget.value === 'Year')}>
            <option>Title</option><option>Year</option>
          </select>
        </label>
      </div>
      <div role="status" aria-atomic="true" className="mt-3 bg-card p-3 text-sm rounded-xl">
        <code className="block">SELECT title, year<br />FROM books<br />WHERE author = <strong>?</strong><br />ORDER BY {year ? 'year' : 'title'}</code>
        <p className="my-2 font-bold text-teal-shadow">Bound value · {author}</p>
        {matches.map(b => <p key={b.title}>{b.year} · {b.title}</p>)}
        {!matches.length && <p>No books for this author.</p>}
      </div>
      <p className="mt-2 text-sm text-dim">A local model with three books. Only a predefined sort choice changes the statement.</p>
    </div>
  )
}

const samples = ['निशा', 'José', 'Jose\u0301', '👩‍💻']
const labels = ['निशा', 'José · NFC', 'José · NFD', 'Coder emoji']

export function TextLengths() {
  const [value, edit] = useState(samples[0]!)
  const [normalise, nfc] = useState(false)
  const text = normalise ? value.normalize('NFC') : value
  const groups = typeof Intl.Segmenter === 'function' ?
    Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), item => item.segment) : null
  return (
    <div className="card-demo" data-testid="unicode-demo">
      <label className="font-extrabold">Try a short line of sample text
        <input className="field w-full block my-2" autoComplete="off" spellCheck={false} maxLength={80}
          value={value} dir="auto" onChange={e => edit(e.currentTarget.value)} />
      </label>
      <div className="grid grid-cols-2 gap-1">
        {samples.map((s, i) => <button key={s} type="button" className="demo-choice" aria-pressed={s === value}
          onClick={() => edit(s)}>{labels[i]}</button>)}
      </div>
      <label className="flex items-center gap-2 min-h-11 text-sm cursor-pointer font-bold">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-shadow" checked={normalise} onChange={e => nfc(e.currentTarget.checked)} />
        Normalise to NFC before counting
      </label>
      <div className="rounded-xl p-3 bg-card font-bold text-sm" role="status" aria-atomic="true">
        <p>UTF-8 bytes · {new TextEncoder().encode(text).length}</p>
        <p>Code points · {Array.from(text).length}</p>
        <p>Grapheme clusters · {groups?.length ?? 'Unsupported here'}</p>
        <div className="flex gap-1 mt-2 flex-wrap" aria-hidden>
          {groups?.map((s, i) => <span key={i} className="bg-sky-wash rounded-md py-1 px-2 text-lg" dir="auto">{s === ' ' ? '␣' : s}</span>)}
        </div>
        <p className="text-xs font-mono text-dim mt-2">{Array.from(text, ch =>
          'U+' + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(' ')}</p>
      </div>
    </div>
  )
}

const size = 1500
export function UploadParts() {
  const [part, choose] = useState(50)
  const [sent, drop] = useState(975)
  const saved = Math.floor(sent / part) * part
  const wasted = sent - saved
  const id = useId()
  return (
    <div className="card-demo" data-testid="upload-demo">
      <p className="font-bold">A 1,500 MB video loses its connection. Only complete parts have receipts.</p>
      <p className="mt-2 text-sm font-extrabold">Part size</p>
      <div className="my-2 grid grid-cols-2 gap-1" role="group" aria-label="Part size">
        {[25, 50, 100, size].map(n =>
          <button key={n} type="button" className="demo-choice" aria-pressed={part === n}
            onClick={() => choose(n)}>{n === size ? 'One upload' : n + ' MB'}</button>)}
      </div>
      <label className="font-bold text-sm" htmlFor={id}>Disconnect at {fmt(sent)} MB</label>
      <input type="range" className="sdq-range block w-full" id={id} min="5" max="1495" step="5"
        value={sent} style={{ '--fill': (sent - 5) / 1490 * 100 + '%' } as React.CSSProperties}
        aria-valuetext={sent + ' megabytes'} onChange={e => drop(e.currentTarget.valueAsNumber)} />
      <div className="p-3 bg-card rounded-xl text-sm font-bold" role="status" aria-atomic="true">
        <div className="flex gap-px h-8 mb-2" aria-hidden>
          {Array.from({ length: size / part }, (_, i) =>
            <div key={i} className={`flex-1 rounded-sm overflow-hidden ${(i + 1) * part <= saved ? 'bg-teal-shadow' : 'bg-rail'}`}>
              {i * part === saved && <div className="h-full bg-wrong-ink" style={{ width: wasted * 100 / part + '%' }} />}
            </div>)}
        </div>
        <p>Saved · {fmt(saved)} MB in {saved / part} of {size / part} parts</p>
        <p className="text-wrong-ink">Repeated bytes · {fmt(wasted)} MB</p>
        <p>Send after reconnecting · {fmt(size - saved)} MB</p>
      </div>
      <p className="mt-2 text-sm text-dim">The new request starts at the last confirmed boundary. Its first part can include both repeated and new bytes.</p>
    </div>
  )
}
