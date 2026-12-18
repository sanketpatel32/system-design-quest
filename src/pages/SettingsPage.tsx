import { useEffect, useRef, useState } from 'react'
import { parseImportedJson } from '../lib/storage/migrate'
import { Mascot } from '../components/art/Mascot'
import { PageHero } from '../components/ui/PageHero'
import { SaveWhere } from '../components/SaveWhere'
import { useGameStore } from '../stores/gameStore'
import { GoalPicker } from '../components/home/Today'
import { setGoal, usePractice } from '../lib/fun/practice'

type Notice = { tone: 'ok' | 'error'; text: string } | null

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 py-3 border-b border-[var(--color-rail)] last:border-0 cursor-pointer">
      <input type="checkbox" role="switch" className="switch mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-chalk">{label}</span>
        <span className="block text-sm text-dim">{hint}</span>
      </span>
    </label>
  )
}

export function SettingsPage() {
  const prefs = useGameStore((s) => s.preferences)
  const practice = usePractice()
  const setPreferences = useGameStore((s) => s.setPreferences)
  const exportProgress = useGameStore((s) => s.exportProgress)
  const importProgress = useGameStore((s) => s.importProgress)
  const resetProgress = useGameStore((s) => s.resetProgress)
  const [importText, setImportText] = useState('')
  const [notice, setNotice] = useState<Notice>(null)
  const [backup, setBackup] = useState<{ text: string; xp: number; cleared: number } | null>(null)
  const [resetDone, setResetDone] = useState(false)
  const restoreRef = useRef<HTMLDialogElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const noticeRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (notice) noticeRef.current?.scrollIntoView({ block: 'nearest' })
  }, [notice])

  const previewBackup = (text: string) => {
    setNotice(null)
    try {
      const data = parseImportedJson(text)
      const cleared = Object.values(data.topicProgress).filter((t) => t.completed).length
      setBackup({ text, xp: data.xp, cleared })
      restoreRef.current?.showModal()
    } catch {
      setNotice({ tone: 'error', text: 'This backup is invalid or unsupported. Check the file or paste the full backup text. Your progress is unchanged.' })
    }
  }

  const restoreFile = async (file: File | undefined) => {
    if (!file) return
    if (fileRef.current) fileRef.current.value = ''
    try {
      previewBackup(await file.text())
    } catch {
      setNotice({ tone: 'error', text: 'Couldn’t read that file. Choose a different backup.' })
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportProgress())
      setNotice({ tone: 'ok', text: 'Progress copied to the clipboard.' })
    } catch {
      setNotice({ tone: 'error', text: 'The browser blocked clipboard access. Use Download instead.' })
    }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `system-design-quest-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setNotice({ tone: 'ok', text: 'Progress file downloaded.' })
  }

  const doImport = async () => {
    if (!backup) return
    try {
      await importProgress(backup.text)
      setResetDone(false)
      setImportText('')
      setNotice({ tone: 'ok', text: 'Progress restored.' })
    } catch {
      setNotice({ tone: 'error', text: 'Couldn’t restore this backup. Try again.' })
    } finally {
      restoreRef.current?.close()
    }
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <SaveWhere>{(c) => (
      <PageHero meta={c.eyebrow} title="Settings" icon="settings" tone="slate">
        {c.text}
      </PageHero>
      )}</SaveWhere>

      <section className="panel px-5 py-2" aria-labelledby="prefs">
        <h2 id="prefs" className="sr-only">Preferences</h2>
        <Toggle
          label="Reduce motion"
          hint="Turns off confetti, pulsing stations and card slides."
          checked={prefs.reducedMotion}
          onChange={(v) => setPreferences({ reducedMotion: v })}
        />
        <Toggle
          label="Celebration sound"
          hint="A short chime when you clear a topic. Plays only after you have interacted with the page."
          checked={prefs.soundEnabled}
          onChange={(v) => setPreferences({ soundEnabled: v, hasGestureForSound: true })}
        />
      </section>

      <section className="panel p-5 space-y-3" aria-labelledby="goal" data-testid="settings-goal">
        <h2 id="goal" className="font-display text-lg font-bold text-chalk">Daily goal</h2>
        <p className="text-sm text-dim">Quiz answers, quick play and reviews count toward your daily goal. You can change it anytime.</p>
        <div className="flex flex-wrap gap-2">
          <GoalPicker goal={practice.goal} onPick={setGoal} />
          <button type="button" className={`play-pill ${practice.goal === 0 ? 'play-pill-on' : ''}`} aria-pressed={practice.goal === 0} onClick={() => setGoal(0)} data-testid="goal-0">No goal</button>
        </div>
      </section>

      <section className="panel p-5 space-y-3" aria-labelledby="backup">
        <h2 id="backup" className="font-display text-lg font-bold text-chalk">Back up or move your progress</h2>
        <p className="text-sm text-dim">Save your lessons, XP, flashcards and drafts as a JSON file. Your daily goal and quick play history stay on this device.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-cta" onClick={download}>Download backup</button>
          <button type="button" className="btn-quiet" onClick={() => fileRef.current?.click()}>Restore from file</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label="Backup file to restore"
            onChange={(e) => restoreFile(e.target.files?.[0])}
          />
        </div>
        <details className="pt-1">
          <summary className="min-h-[44px] cursor-pointer py-3 text-sm font-extrabold text-teal">Use copy and paste instead</summary>
          <div className="mt-3 space-y-2">
            <button type="button" className="btn-quiet" onClick={copy}>Copy backup text</button>
            <label htmlFor="import-json" className="block text-sm text-dim">Paste backup text to restore it</label>
            <textarea
              id="import-json"
              className="field w-full h-24 font-mono text-xs"
              value={importText}
              onChange={(e) => { setImportText(e.target.value); setNotice(null) }}
            />
            <button type="button" className="btn-quiet" disabled={!importText.trim()} onClick={() => previewBackup(importText)}>
              Restore backup
            </button>
          </div>
        </details>
        {notice && (
          <p ref={noticeRef} className={`scroll-mt-20 feedback ${notice.tone === 'ok' ? 'feedback-ok' : 'feedback-miss'} text-sm`} role={notice.tone === 'ok' ? 'status' : 'alert'}>
            {notice.text}
          </p>
        )}
        <dialog ref={restoreRef} className="confirm-dialog" aria-labelledby="restore-title" aria-describedby="restore-details" onClose={() => setBackup(null)}>
          <h3 id="restore-title" className="font-display text-2xl text-chalk">Replace your progress?</h3>
          <p id="restore-details" className="my-4 text-chalk">
            This backup contains <strong>{backup?.xp} XP</strong> and {backup?.cleared} cleared {backup?.cleared === 1 ? 'topic' : 'topics'}.
            Restoring it will replace your current progress and drafts. You can’t undo this.
          </p>
          <div className="flex flex-col gap-3">
            <button type="button" className="btn-quiet" autoFocus onClick={() => restoreRef.current?.close()}>Cancel</button>
            <button type="button" className="btn-danger" onClick={doImport}>Replace progress</button>
          </div>
        </dialog>
      </section>

      <section className="panel p-5 space-y-2 border-wrong-edge-soft" aria-labelledby="danger">
        <h2 id="danger" className="font-display text-lg font-bold text-[var(--color-fault)]">Danger zone</h2>
        <p className="text-sm text-dim">Clears XP, badges, opened lessons, review history and drafts. This cannot be undone.</p>
        <button type="button" className="btn-danger" onClick={() => dialogRef.current?.showModal()}>
          Reset all progress
        </button>
        {resetDone && <p className="feedback feedback-ok text-sm" role="status">Progress reset. You can start again from Learn.</p>}
        <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby="reset-title">
          <Mascot mood="sad" size={90} className="mx-auto" />
          <h3 id="reset-title" className="font-display text-2xl text-chalk text-center mt-1">Reset all progress?</h3>
          <p className="font-bold text-dim mt-2 text-center">XP, badges, cleared stations, review history and drafts will be deleted. Download a backup first if you might want them back.</p>
          <div className="mt-5 flex flex-col gap-3">
            <button type="button" className="btn-cta" autoFocus onClick={() => dialogRef.current?.close()}>Keep my progress</button>
            <button
              type="button"
              className="btn-quiet !text-[var(--color-fault)]"
              onClick={async () => {
                await resetProgress()
                dialogRef.current?.close()
                setNotice(null)
                setResetDone(true)
              }}
            >
              Yes, reset everything
            </button>
          </div>
        </dialog>
      </section>
    </div>
  )
}
