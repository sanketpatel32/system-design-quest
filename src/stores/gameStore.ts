import { initialSrs, scheduleNext, type SrsRating } from '../lib/srs/scheduler'
import { create } from 'zustand'
import { topicsById } from '../content/catalog'
import { badgeAfterMock, badgeAfterStreak, badgesAfterTopicClear } from '../lib/progression/badges'
import { awardBossClearXp, awardTopicClearXp } from '../lib/progression/xp'
import { computeUnlocksAfterClear, levelFromXp } from '../lib/progression/unlocks'
import { INITIAL_HEARTS, computeQuizSummary } from '../lib/scoring/quiz'
import { recordStreakActivity, currentStreakCount } from '../lib/streak/kolkata'
import { defaultPersistedState, type PersistedState } from '../lib/storage/schema'
import { loadState, saveState, resetState, exportStateJson, importStateJson } from '../lib/storage/persistence'
import type { Question } from '../content/types'
import { gradeQuestion, incompleteReason } from '../lib/scoring/questions'
import { recordAnswer, resetPractice } from '../lib/fun/practice'

interface GameStore extends PersistedState {
  hydrated: boolean
  hydrate: () => Promise<void>
  /** Only the open quiz shows its reward. This stays out of progress backups. */
  lastQuizAward?: { topicId: number; xpGained: number; newBadges: string[] }
  recordQuizAnswer: (topicId: number, question: Question, answer: unknown) => void
  finishQuizIfReady: (topicId: number) => { cleared: boolean; xpGained: number; newBadges: string[] }
  startQuizAttempt: (topicId: number) => void
  /** Start the quiz over with full hearts (Retry after a failed attempt) */
  resetQuizAttempt: (topicId: number) => void
  getQuizAttempt: (topicId: number) => { hearts: number; answers: Record<string, unknown>; results: Record<string, boolean> }
  markBossSubmission: (bossId: number, score: number, breakdown: Record<string, number>) => void
  saveBossDraft: (bossId: number, draft: Omit<PersistedState['bossProgress']['drafts'][number], 'updatedAt'>) => void
  recordActivity: () => void
  /** Quick play and review answers keep the streak alive too */
  markActive: () => void
  /** Remember the card the learner is on; reaching the last card marks the lesson as read */
  recordLessonCard: (topicId: number, card: number, total: number) => void
  setPreferences: (p: Partial<PersistedState['preferences']>) => void
  exportProgress: () => string
  importProgress: (json: string) => Promise<void>
  resetProgress: () => Promise<void>
  upsertInterview: (session: PersistedState['interviews'][number]) => void
  rateFlashcard: (topicId: number, flashcardId: string, rating: SrsRating) => string
}

function attemptKey(topicId: number) {
  return `topic-${topicId}`
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...defaultPersistedState(),
  hydrated: false,

  async hydrate() {
    const state = await loadState()
    set({ ...state, hydrated: true })
  },

  startQuizAttempt(topicId) {
    const key = attemptKey(topicId)
    if (get().quizAttempts[key]) {
      // Older sessions could stop after the last answer but before viewing the result.
      get().finishQuizIfReady(topicId)
      return
    }
    set((s) => ({
      quizAttempts: {
        ...s.quizAttempts,
        [key]: { hearts: INITIAL_HEARTS, answers: {}, results: {}, completed: false },
      },
    }))
    void saveState(get())
  },

  resetQuizAttempt(topicId) {
    const key = attemptKey(topicId)
    set((s) => ({
      quizAttempts: {
        ...s.quizAttempts,
        [key]: { hearts: INITIAL_HEARTS, answers: {}, results: {}, completed: false },
      },
    }))
    void saveState(get())
  },

  getQuizAttempt(topicId) {
    const key = attemptKey(topicId)
    const a = get().quizAttempts[key] ?? {
      hearts: INITIAL_HEARTS,
      answers: {},
      completed: false,
      results: {},
    }
    return {
      hearts: a.hearts,
      answers: a.answers,
      results: (a as { results?: Record<string, boolean> }).results ?? {},
    }
  },

  recordQuizAnswer(topicId, question, answer) {
    const key = attemptKey(topicId)
    const state = get()
    const attempt = state.quizAttempts[key] ?? {
      hearts: INITIAL_HEARTS,
      answers: {},
      completed: false,
      results: {},
    }
    const prevResults = (attempt as { results?: Record<string, boolean> }).results ?? {}
    // Each question is graded once per attempt (practice re-tries don't call this). Hearts never stop play.
    if (question.id in prevResults) return
    // Blank or partial answers are not attempts: never grade them, never take a heart
    if (incompleteReason(question, answer)) return
    const grade = gradeQuestion(question, answer)
    const hearts = grade.correct ? attempt.hearts : Math.max(0, attempt.hearts - 1)
    const results = { ...prevResults, [question.id]: grade.correct }
    set({
      quizAttempts: {
        ...state.quizAttempts,
        [key]: { ...attempt, hearts, answers: { ...attempt.answers, [question.id]: answer }, results, completed: false },
      },
    })
    recordAnswer(topicId, question.id, grade.correct)
    // Save the pass with the final answer, even if the learner leaves the feedback open.
    if (!get().finishQuizIfReady(topicId).cleared) get().markActive()
  },

  finishQuizIfReady(topicId) {
    const topic = topicsById.get(topicId)
    if (!topic || topic.kind === 'boss') return { cleared: false, xpGained: 0, newBadges: [] }
    const key = attemptKey(topicId)
    const attempt = get().quizAttempts[key]
    if (!attempt || attempt.completed) return { cleared: false, xpGained: 0, newBadges: [] }
    const results = (attempt as { results?: Record<string, boolean> }).results ?? {}
    const summary = computeQuizSummary(topic.questions, results, attempt.hearts)
    if (!summary.passed) return { cleared: false, xpGained: 0, newBadges: [] }

    const prev = get().topicProgress[topicId]
    const xpAward = awardTopicClearXp(prev?.firstClearXpAwarded ?? false)
    const completed = new Set(
      Object.entries(get().topicProgress)
        .filter(([, v]) => v.completed)
        .map(([id]) => Number(id)),
    )
    completed.add(topicId)

    const newBadges = badgesAfterTopicClear(
      topicId,
      completed,
      get().badges,
    ).filter((b) => !get().badges.includes(b))

    const unlocked = computeUnlocksAfterClear(
      topicId,
      get().unlockedTopicIds,
      completed,
    )

    set((s) => ({
      xp: s.xp + xpAward.xp,
      lastQuizAward: xpAward.awarded ? { topicId, xpGained: xpAward.xp, newBadges } : undefined,
      badges: [...new Set([...s.badges, ...newBadges])],
      unlockedTopicIds: [...new Set([...s.unlockedTopicIds, ...unlocked])],
      topicProgress: {
        ...s.topicProgress,
        [topicId]: {
          completed: true,
          bestScorePercent: Math.max(prev?.bestScorePercent ?? 0, summary.percent),
          attempts: (prev?.attempts ?? 0) + 1,
          firstClearXpAwarded: prev?.firstClearXpAwarded || xpAward.awarded,
          lastAttemptAt: new Date().toISOString(),
        },
      },
      quizAttempts: {
        ...s.quizAttempts,
        [key]: { ...attempt, completed: true },
      },
    }))
    get().markActive()
    return { cleared: true, xpGained: xpAward.xp, newBadges }
  },

  markBossSubmission(bossId, score, breakdown) {
    const xpAward = awardBossClearXp(get().topicProgress[bossId]?.firstClearXpAwarded ?? false)
    const cleared = score >= 70
    const completed = new Set(
      Object.entries(get().topicProgress)
        .filter(([, v]) => v.completed)
        .map(([id]) => Number(id)),
    )
    if (cleared) completed.add(bossId)
    const newBadges = cleared ? badgesAfterTopicClear(bossId, completed, get().badges).filter(
      (b) => !get().badges.includes(b),
    ) : []
    const unlocked = cleared
      ? computeUnlocksAfterClear(bossId, get().unlockedTopicIds, completed)
      : get().unlockedTopicIds

    set((s) => ({
      xp: s.xp + (cleared ? xpAward.xp : 0),
      badges: [...new Set([...s.badges, ...newBadges])],
      unlockedTopicIds: [...new Set(unlocked)],
      bossProgress: {
        ...s.bossProgress,
        bestScore: Math.max(s.bossProgress.bestScore, score),
        completed: s.bossProgress.completed || cleared,
        submissions: {
          ...s.bossProgress.submissions,
          [bossId]: { score, breakdown, at: new Date().toISOString() },
        },
      },
      topicProgress: {
        ...s.topicProgress,
        [bossId]: {
          completed: cleared || Boolean(s.topicProgress[bossId]?.completed),
          bestScorePercent: Math.max(s.topicProgress[bossId]?.bestScorePercent ?? 0, score),
          attempts: (s.topicProgress[bossId]?.attempts ?? 0) + 1,
          firstClearXpAwarded:
            s.topicProgress[bossId]?.firstClearXpAwarded || (cleared && xpAward.awarded),
          lastAttemptAt: new Date().toISOString(),
        },
      },
    }))
    get().recordActivity()
    void saveState(get())
  },

  saveBossDraft(bossId, draft) {
    set((s) => ({
      bossProgress: {
        ...s.bossProgress,
        drafts: { ...s.bossProgress.drafts, [bossId]: { ...draft, updatedAt: new Date().toISOString() } },
      },
    }))
    void saveState(get())
  },

  recordLessonCard(topicId, card, total) {
    const prev = get().lessonProgress[topicId]
    const viewed = Boolean(prev?.viewed) || card >= total - 1
    if (prev && prev.card === card && prev.viewed === viewed) return
    set((s) => ({
      lessonProgress: { ...s.lessonProgress, [topicId]: { card, viewed, updatedAt: new Date().toISOString() } },
    }))
    void saveState(get())
  },

  recordActivity() {
    const streak = recordStreakActivity(get().streak.history, get().streak.lastActiveDay)
    const streakBadges = badgeAfterStreak(streak.history).filter((b) => !get().badges.includes(b))
    set((s) => ({
      streak,
      badges: [...new Set([...s.badges, ...streakBadges])],
    }))
  },

  setPreferences(p) {
    set((s) => ({ preferences: { ...s.preferences, ...p } }))
    void saveState(get())
  },

  exportProgress() {
    return exportStateJson(get())
  },

  async importProgress(json) {
    const next = await importStateJson(json)
    set({ ...next, hydrated: true })
  },

  async resetProgress() {
    resetPractice()
    const fresh = await resetState()
    set({ ...fresh, hydrated: true })
  },

  upsertInterview(session) {
    const wasFinished = get().interviews.find(i => i.id === session.id)?.finished
    const completed = session.finished && !wasFinished && (session.notes.trim() || session.draft?.nodes.length)
    set((s) => {
      const others = s.interviews.filter((i) => i.id !== session.id)
      return {
        interviews: [...others, session],
        badges: completed ? badgeAfterMock(s.badges) : s.badges,
      }
    })
    if (completed) get().recordActivity()
    void saveState(get())
  },

  markActive() {
    get().recordActivity()
    void saveState(get())
  },

  rateFlashcard(topicId, flashcardId, rating) {
    const { srs } = get()
    const previous = srs.find((card) => card.topicId === topicId && card.flashcardId === flashcardId)
    const now = new Date()
    const next = scheduleNext(previous ?? initialSrs(), rating, now)
    const history = [...(previous?.history ?? []), { at: now.toISOString(), rating }]
    set({ srs: [...srs.filter((card) => card !== previous), { topicId, flashcardId, ...next, history }] })
    get().markActive()
    return next.dueAt
  },
}))

export function useLevel() {
  return levelFromXp(useGameStore((s) => s.xp))
}

export function useStreak() {
  const history = useGameStore((s) => s.streak.history)
  return currentStreakCount(history)
}

export function completedTopicIds(state: PersistedState): Set<number> {
  return new Set(
    Object.entries(state.topicProgress)
      .filter(([, v]) => v.completed)
      .map(([id]) => Number(id)),
  )
}
