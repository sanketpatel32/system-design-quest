import {
  defaultPersistedState,
  STORAGE_VERSION,
  type PersistedState,
} from './schema'

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function migrateState(raw: unknown): PersistedState {
  if (!isRecord(raw)) {
    return defaultPersistedState()
  }

  // Store data only. Zustand actions cannot be cloned into IndexedDB or restored from a backup.
  const defaults = defaultPersistedState()
  const state: PersistedState = {
    ...defaults,
    ...Object.fromEntries(Object.keys(defaults).filter((key) => Object.hasOwn(raw, key)).map((key) => [key, raw[key]])),
    version: typeof raw.version === 'number' ? raw.version : 0,
  } as PersistedState

  if (state.version < 2) {
    if (!Array.isArray(state.unlockedTopicIds) || state.unlockedTopicIds.length === 0) {
      state.unlockedTopicIds = [1]
    }
    state.version = 2
  }

  if (state.version < STORAGE_VERSION) {
    if (!state.preferences) {
      state.preferences = defaultPersistedState().preferences
    }
    if (!state.quizAttempts) {
      state.quizAttempts = {}
    }
    state.version = STORAGE_VERSION
  }

  if (!Array.isArray(state.unlockedTopicIds)) {
    state.unlockedTopicIds = [1]
  }
  // Unit 10 used to open only after the last boss; it follows Unit 9 (bosses are a parallel track)
  if (isRecord(state.topicProgress) && (state.topicProgress as Record<string, { completed?: boolean }>)[73]?.completed && !state.unlockedTopicIds.includes(115)) {
    state.unlockedTopicIds = [...state.unlockedTopicIds, 115]
  }
  if (!isRecord(state.lessonProgress)) {
    state.lessonProgress = {}
  }
  if (typeof state.xp !== 'number' || Number.isNaN(state.xp)) {
    state.xp = 0
  }

  return state
}

export function parseImportedJson(text: string): PersistedState {
  const raw: unknown = JSON.parse(text)
  if (!isRecord(raw) || typeof raw.version !== 'number' || !Number.isInteger(raw.version)
    || raw.version < 1 || raw.version > STORAGE_VERSION || typeof raw.xp !== 'number'
    || !Number.isFinite(raw.xp) || raw.xp < 0 || !isRecord(raw.topicProgress)) {
    throw new Error('Unrecognized progress backup')
  }
  const state = migrateState(raw)
  if (!Object.values(state.topicProgress).every((t) => isRecord(t) && typeof t.completed === 'boolean')
    || !Array.isArray(state.badges) || !state.badges.every((badge) => typeof badge === 'string')
    || !isRecord(state.streak) || !Array.isArray(state.streak.history)
    || !isRecord(state.preferences) || !isRecord(state.bossProgress)
    || !isRecord(state.quizAttempts) || !Object.values(state.quizAttempts).every((q) => isRecord(q) && isRecord(q.answers) && isRecord(q.results))
    || !Object.values(state.lessonProgress).every((lesson) => isRecord(lesson) && Number.isInteger(lesson.card))
    || !Array.isArray(state.interviews) || !state.interviews.every(isRecord)
    || !Array.isArray(state.srs) || !state.srs.every((card) => isRecord(card) && typeof card.dueAt === 'string' && Array.isArray(card.history))) {
    throw new Error('Invalid progress data')
  }
  return state
}
