import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { Sketch } from '../content/types'

type Arrow = Sketch['arrows'][number]

function Connection({ sketch, arrow }: { sketch: Sketch; arrow: Arrow }) {
  return (
    <>
      <span>{sketch.nodes[arrow.from]!.text}</span>
      <span className="text-teal-shadow">
        {arrow.kind && <span className="font-bold"> · {arrow.kind === 'later' ? 'Later' : 'Alternative'}</span>}
        {arrow.label && <span className="font-bold"> · {arrow.label}</span>}
        <span aria-hidden> → </span><span className="sr-only"> to </span>
      </span>
      <span>{sketch.nodes[arrow.to]!.text}</span>
    </>
  )
}

/** Frame the two endpoints and the actual path, including return arrows
 * and detours. A fixed display area keeps the controls still as it changes. */
function Highlight({ sketch, arrow, src }: { sketch: Sketch; arrow: Arrow; src: string }) {
  const id = useId()
  const { width, height, nodes } = sketch
  const boxes = [nodes[arrow.from]!, nodes[arrow.to]!]
  const points = arrow.path.map(p => p.join(',')).join(' ')
  const bounds = [...arrow.path, ...boxes.flatMap(({ box: [x, y, w, h] }) => [[x, y], [x + w, y + h]] as const)]
  const xs = bounds.map(p => p[0])
  const ys = bounds.map(p => p[1])
  const left = Math.min(...xs) - 20
  const top = Math.min(...ys) - 24
  const span = Math.max(...xs) - left + 20
  const rise = Math.max(...ys) - top + 24
  return (
    <svg aria-hidden viewBox={`${left} ${top} ${span} ${rise}`} className="sketch-trace">
      <defs>
        <clipPath id={id}>
          {boxes.map(({ box: [x, y, w, h] }, i) => <rect key={i} x={x - 4} y={y - 4} width={w + 8} height={h + 8} />)}
        </clipPath>
        <marker id={id + '-end'} markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" refX="16" refY="10" orient="auto">
          <path d="M0 1L17 10 0 19 4 10Z" fill="var(--color-teal-shadow)" />
        </marker>
      </defs>
      <image href={src} width={width} height={height} opacity="0.25" />
      <image href={src} width={width} height={height} clipPath={'url(#' + id + ')'} />
      {boxes.map(({ box: [x, y, w, h] }, i) => (
        <rect key={i} x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx="6"
          fill="none" stroke="var(--color-teal-shadow)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      ))}
      <polyline points={points} fill="none" stroke="var(--color-teal-shadow)" strokeWidth="3.5"
        strokeDasharray={arrow.kind === 'later' ? '9 5' : arrow.kind ? '2 6' : undefined} strokeLinejoin="round"
        strokeLinecap="round" markerEnd={'url(#' + id + '-end)'} />
    </svg>
  )
}

/** Serve the sketch, interactive reading view and editable source from the same build. */
export function DiagramFigure({ topicId, ascii, label, sketch }: {
  topicId: number; ascii?: string; label: string; sketch?: Sketch
}) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(-1)
  const viewer = useRef<HTMLDialogElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const id = useId()
  if (!sketch) return ascii ? <pre className="deep-diagram" role="region" tabIndex={0} aria-label={label}><code>{ascii}</code></pre> : null
  const src = `/diagrams/${topicId}.svg`
  const arrow = sketch.arrows[active]
  const total = sketch.arrows.length
  function show() {
    viewer.current?.showModal()
    setOpen(true)
  }
  function inspect(index: number) {
    setActive(index)
    requestAnimationFrame(() => frame.current?.scrollIntoView({ block: 'nearest' }))
  }
  return (
    <figure className="sketch-figure" data-testid="sketch-figure">
      <div className="sketch-frame scroll-mt-20 scroll-mb-24" ref={frame}>
        {failed ? (
          <div className="p-3">
            <p role="status" className="text-dim font-bold">The drawing couldn’t load.</p>
            <p className="mt-2">{sketch.alt}</p>
            <button type="button" className="btn-quiet btn-sm mt-3" onClick={() => setFailed(false)}>Retry diagram</button>
          </div>
        ) : (
          <>
            <button type="button" className="sketch-zoom-btn relative" onClick={show} aria-haspopup="dialog"
              aria-label={`Open the diagram full screen: ${label}`} aria-describedby={id + '-alt'} data-testid="diagram-zoom">
              {arrow ? <Highlight src={src} sketch={sketch} arrow={arrow} /> :
                <img src={src} alt={sketch.alt} width={sketch.width} height={sketch.height} loading="lazy" decoding="async"
                  className="sketch-img" style={{ maxWidth: sketch.width * 1.25 }} onError={() => setFailed(true)} />}
              <span className="sketch-zoom-hint" aria-hidden>
                <svg width="16" height="16" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                Zoom
              </span>
            </button>
            <button type="button" className="btn-text relative -mt-11 flex w-fit max-w-[calc(100%-5rem)] text-sm text-teal gap-1"
              onClick={() => inspect(arrow ? -1 : 0)} aria-expanded={!!arrow} aria-controls={id + '-trace'}>
              <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="4" cy="15" r="2" /><path d="M6 15h6a2 2 0 0 0 2-2V6m-4 2 4-5 4 5" />
              </svg>
              {arrow ? 'Show all arrows' : 'Trace arrows'}
            </button>
            <div id={id + '-trace'} hidden={!arrow} className="rounded-xl bg-sky-wash mt-1 p-2.5 text-sm">
              {arrow && (
                <>
                  <div className="flex gap-1 items-center justify-between">
                    <button type="button" className="diagram-scale" aria-label="Previous arrow"
                      onClick={() => inspect((active + total - 1) % total)}>←</button>
                    <span className="font-extrabold text-teal-shadow tabular-nums">Arrow {active + 1} of {total}</span>
                    <button type="button" className="diagram-scale" aria-label="Next arrow"
                      onClick={() => inspect((active + 1) % total)}>→</button>
                  </div>
                  <p role="status" aria-atomic className="mt-2 text-center font-extrabold text-base [overflow-wrap:anywhere]">
                    <span className="sr-only">Arrow {active + 1} of {total}. </span>
                    <Connection sketch={sketch} arrow={arrow} />
                  </p>
                </>
              )}
            </div>
          </>
        )}
      </div>
      <dialog ref={viewer} className="diagram-viewer" aria-labelledby={open ? id : undefined}
        data-testid="diagram-viewer" onClose={() => setOpen(false)}>
        {open && <DiagramViewer src={src} entry={sketch} label={label} id={id} />}
      </dialog>
      <figcaption className="sketch-caption">
        {!failed && <p id={id + '-alt'} className="basis-full text-base font-semibold text-chalk">{sketch.alt}</p>}
        <details className="sketch-ascii">
          <summary>Read the diagram</summary>
          <ol className="list-decimal ps-6 text-chalk space-y-1 text-[0.9375rem] mb-2 [overflow-wrap:anywhere]">
            {sketch.arrows.map((a, i) => <li key={i}><Connection sketch={sketch} arrow={a} /></li>)}
          </ol>
        </details>
        <a href={`/diagrams/${topicId}.excalidraw`} download={`sdq-${topicId}.excalidraw`} className="sketch-link">
          Download .excalidraw
        </a>
        <a href="https://excalidraw.com" target="_blank" rel="noreferrer" className="sketch-link">
          Open Excalidraw
        </a>
      </figcaption>
    </figure>
  )
}

/** Keep the same point in view when changing scale. Native scrolling also works with touch and arrow keys. */
function DiagramViewer({ src, entry, label, id }: { src: string; entry: Sketch; label: string; id: string }) {
  const [zoom, setZoom] = useState(100)
  const body = useRef<HTMLDivElement>(null)
  const overview = useRef<HTMLInputElement>(null)
  const centre = useRef<{ x: number; y: number } | null>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  function resize(next: number) {
    const area = body.current!
    centre.current = {
      x: (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth,
      y: (area.scrollTop + area.clientHeight / 2) / area.scrollHeight,
    }
    setZoom(next)
  }
  useLayoutEffect(() => {
    if (!centre.current) return
    const area = body.current!
    area.scrollLeft = area.scrollWidth * centre.current.x - area.clientWidth / 2
    area.scrollTop = area.scrollHeight * centre.current.y - area.clientHeight / 2
  }, [zoom])
  // A full-width thumbnail keeps the viewer oriented on a narrow screen. The
  // native range thumb spans the visible part and works with a tap or the keys.
  useLayoutEffect(() => {
    const area = body.current!
    const strip = overview.current!
    const sync = () => {
      const max = area.scrollWidth - area.clientWidth
      strip.hidden = max <= 1
      strip.style.setProperty('--viewport', 100 * area.clientWidth / area.scrollWidth + '%')
      strip.value = String(Math.round(area.scrollLeft * 100 / (max || 1)))
      strip.setAttribute('aria-valuetext', strip.value + '% across')
    }
    const observer = new ResizeObserver(sync)
    observer.observe(area)
    observer.observe(area.querySelector('img')!)
    area.addEventListener('scroll', sync)
    sync()
    return () => {
      observer.disconnect()
      area.removeEventListener('scroll', sync)
    }
  }, [])
  return (
    <>
      <div className="diagram-viewer-bar">
        <h1 id={id} className="max-sm:sr-only min-w-0 flex-1 truncate text-xl">{label}</h1>
        <div className="flex items-center gap-1" role="group" aria-label="Diagram size">
          <button type="button" className="diagram-scale" aria-label="Zoom out"
            disabled={zoom <= 50} onClick={() => resize(zoom - 25)}>−</button>
          <output className="text-sm font-extrabold tabular-nums min-w-11 text-center">{zoom ? zoom + '%' : 'Fit'}</output>
          <button type="button" className="diagram-scale" aria-label="Zoom in"
            disabled={zoom >= 250} onClick={() => resize(zoom ? zoom + 25 : 125)}>+</button>
        </div>
        <button type="button" className="btn-quiet !min-h-[44px] !px-3 text-sm shrink-0"
          onClick={() => resize(zoom ? 0 : 100)}>{zoom ? 'Fit screen' : 'Actual size'}</button>
        <form method="dialog">
          <button type="submit" autoFocus className="diagram-viewer-close" aria-label="Close the diagram">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" /></svg>
          </button>
        </form>
      </div>
      <div ref={body} tabIndex={0} role="region" aria-label="Diagram. Use arrow keys to scroll."
        className="diagram-viewer-body" data-testid="diagram-viewer-body"
        onPointerDown={e => {
          if (!zoom || e.pointerType !== 'mouse' || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX + e.currentTarget.scrollLeft, y: e.clientY + e.currentTarget.scrollTop }
        }}
        onPointerMove={e => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          e.currentTarget.scrollLeft = drag.current.x - e.clientX
          e.currentTarget.scrollTop = drag.current.y - e.clientY
        }}
        onLostPointerCapture={() => { drag.current = null }}>
        <img src={src} alt={entry.alt} width={entry.width} height={entry.height} draggable={false}
          className={zoom ? 'diagram-viewer-img-actual' : 'diagram-viewer-img-fit'}
          style={zoom ? { width: entry.width * zoom / 100 } : undefined} />
      </div>
      <input type="range" className="diagram-strip" ref={overview} aria-label="Pan across the diagram"
        min="0" max="100" defaultValue="0"
        style={{ backgroundImage: 'url(' + src + ')', aspectRatio: entry.width + ' / ' + entry.height }}
        onInput={e => {
          const area = body.current!
          area.scrollLeft = (area.scrollWidth - area.clientWidth) * e.currentTarget.valueAsNumber / 100
        }} />
    </>
  )
}
