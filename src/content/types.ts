export type RegionId =
  | 'r1-foundations'
  | 'r2-networking'
  | 'r3-load-balancing'
  | 'r4-caching'
  | 'r5-databases'
  | 'r6-messaging'
  | 'r7-coordination'
  | 'r8-microservices'
  | 'r9-security-storage'
  | 'boss-arena'
  | 'r10-strategy'
  | 'f1-frontend'
  | 'f2-backend'
  | 'f3-networking'
  | 'f4-databases'
  | 'f5-os'
  | 'f6-security'
  | 'f7-cloud'

export type TopicKind = 'lesson' | 'boss' | 'tutorial'

export type CardKind = 'text' | 'diagram' | 'animation'

export interface Outcome {
  values: string[]
  feedback: string
  solved?: boolean
}

/** An ungraded case. Each change runs against the same starting state. */
export interface Problem {
  view: 'receipt' | 'chat' | 'screen' | 'table' | 'trace' | 'terminal' | 'bars'
  title: string
  prompt: string
  caption: string
  labels: string[]
  before: string[]
  /** The initial scene, then one display state for each proposed change. */
  preview?: { kind: 'coupon' | 'waterfall' | 'badge' | 'columns' | 'literal'; states: string[] }
    | { kind: 'player' | 'office' | 'customers' }
  /** Optional hands-on controls on the artefact itself. */
  experiment?:
    | { kind: 'checkout'; amount: number }
    | { kind: 'scores'; demand: [number, number, number]; rates: number[]; capacity: number }
    | { kind: 'share'; required: number[] }
    | { kind: 'pack'; required: number[]; capacity: number }
    | { kind: 'links'; destinations: string[]; target: number }
    | { kind: 'dispatch'; jobs: number; capacity: number }
    | { kind: 'ring'; positions: number[] }
    | { kind: 'inspect'; instruction: string; details: string[] }
    | { kind: 'test'; conditions: [string, string]; prompt: string; before: string[]; outcomes: Outcome[] }
  actions: (Outcome & {
    label: string
    /** A checkout retry can create a new charge or recover the first receipt. */
    retry?: 'charge' | 'replay'
  })[]
}

export interface LessonCard {
  id: string
  kind: CardKind
  /** A worked example whose inputs the learner can change on this card. */
  demo?: 'postings' | 'rack' | 'interview' | 'nearby' | 'nearest' | 'feed' | 'buffer' | 'seat' | 'suggest' | 'labels' | 'book' | 'live' | 'fragments'
    | 'image-slot' | 'locale' | 'toggle' | 'validation' | 'phone-fit' | 'focus' | 'event-loop' | 'propagation' | 'machine'
    | 'hydration' | 'history'
    | 'basket-scripts' | 'text-preview' | 'target-pages' | 'selector-game'
    | 'fare-deadline' | 'counter-owners' | 'wallet-view' | 'shop-cells' | 'export-slots'
    | 'report-views' | 'upload-path' | 'song-count' | 'vote-time' | 'spike-series' | 'letter-id'
    | 'fruit-bits' | 'module-calls' | 'order-banner' | 'payment-registry' | 'recovery-clocks'
    | 'order-offsets' | 'timeline-post' | 'cancel-trip' | 'rota-lease'
    | 'checkout-stop' | 'partition-seat' | 'read-path' | 'versions-seen'
    | 'pending-requests' | 'lunch-price' | 'price-rebuilds' | 'score-order'
    | 'restore-seat' | 'rehearsal'
    | 'ticket-incident' | 'route-alerts' | 'payback'
    | 'photo-concurrency' | 'day-bill'
    | 'arrival-clock' | 'peak-fit' | 'node-quota' | 'zone-survival'
    | 'error-budget' | 'slow-span'
    | 'scale-target' | 'sync-loop'
    | 'report-trust' | 'rotate-consumers' | 'account-limits' | 'admission-mode'
    | 'zone-places' | 'zonal-disk' | 'safe-drain'
    | 'till-connections' | 'service-name' | 'retry-deadline'
    | 'mesh-count' | 'lunch-route'
    | 'compare-release' | 'machine-boot' | 'resource-plan'
    | 'promote-image' | 'test-split' | 'advisory-feed'
    | 'image-download' | 'pod-fit' | 'probe-streak'
    | 'archive-window' | 'incident-timeline'
    | 'release-evidence' | 'release-rights' | 'release-coverage' | 'patch-queue'
    | 'ticket-holds'
    | 'referrer' | 'frame-policy' | 'preview-config'
    | 'batch-scope' | 'approved-photo' | 'unpack-budget'
    | 'gateway-cert' | 'ledger-call' | 'partner-keys'
    | 'repeat-calls' | 'backup-versions' | 'change-key'
    | 'tenant-totals' | 'policy-failure' | 'preview-worker'
    | 'invoice-check' | 'folder-access' | 'report-access' | 'access-change'
    | 'calendar-grant' | 'service-pass' | 'session-clock'
    | 'shared-class' | 'reset-window'
    | 'upgrade-record' | 'backup-key'
    | 'signed-board' | 'public-reply'
    | 'gift-flow'
    | 'flame-graph' | 'machine-report'
    | 'two-views' | 'cpu-budget' | 'memory-peak'
    | 'save-file' | 'inode' | 'send-file'
    | 'amdahl-bars' | 'rcu'
    | 'permits' | 'priority'
    | 'reader-gate' | 'futex' | 'compare-max'
    | 'carriers' | 'pool-wait' | 'steal' | 'completions'
    | 'file-limits' | 'pipes' | 'ready-read'
    | 'cache-lines' | 'tlb-walk' | 'local-ram' | 'page-walk'
    | 'private-pages' | 'reap' | 'signal-route'
    | 'file-pages' | 'heap-holes' | 'gc-roots' | 'gc-budget'
    | 'cover-player' | 'cpu-turns' | 'partial-write'
    | 'recovery' | 'wal' | 'log-lag' | 'slot-lag' | 'cheers'
    | 'vacuum' | 'partitions' | 'rename' | 'shards'
    | 'lock-order' | 'claim-rows' | 'query-timeout' | 'pool-limit'
    | 'points' | 'rota' | 'seat-snapshot'
    | 'refresh-age' | 'disk-budget' | 'recent-pages'
    | 'column-pair' | 'reuse-plan' | 'fixed-plan'
    | 'heap-visits' | 'block-range'
    | 'index-path' | 'leaf-cache' | 'worker-id'
    | 'chat-buckets'
    | 'restaurant-batch' | 'folder-move'
    | 'decimal'
    | 'sql'
    | 'dns-checks' | 'mail-alignment' | 'keep-checkout'
    | 'uplinks' | 'edge-copies'
    | 'chat-frames' | 'call-status' | 'handover' | 'relay-budget'
    | 'proxy-notes' | 'flow-balance' | 'reuse-race'
    | 'failure-report' | 'hop-times' | 'reassembly' | 'burst'
    | 'loss-rate'
    | 'transfer' | 'split-writes' | 'jitter' | 'radio'
    | 'name-coverage' | 'page-streams' | 'page-timing'
    | 'lookup' | 'two-resolvers' | 'office-dns' | 'missing-name'
    | 'position-race' | 'byte-stream' | 'send-window' | 'tracking-table'
    | 'nat' | 'tunnel' | 'anycast'
    | 'first-hop' | 'lease-clock' | 'broadcast-net'
    | 'packet' | 'ipv6' | 'subnet'
    | 'pay-trip' | 'timetable' | 'score-cache'
    | 'config' | 'tests' | 'shutdown'
    | 'limit-key' | 'pressure' | 'gap'
    | 'checkpoint' | 'deletion'
    | 'split' | 'skew' | 'reminder'
    | 'sorted-files' | 'relay' | 'booking'
    | 'counter' | 'lease' | 'export-poll' | 'parked'
    | 'deliveries'
    | 'shared-cache' | 'contract' | 'identifier'
    | 'http-cache' | 'storage' | 'outbox' | 'broadcast'
    | 'spread' | 'edit-race' | 'window'
    | 'origin' | 'release-policy'
    | 'visits' | 'load-budget' | 'font-timing' | 'widget'
    | 'reserve' | 'worker' | 'layers' | 'retain'
    | 'selector' | 'field-segments'
    | 'latency' | 'method-repeat'
    | 'sessions' | 'refund-policy' | 'fields'
    | 'binding' | 'unicode' | 'upload'
  /** Free response, followed by a model answer and a self-check. */
  rehearsal?: { example: string; checks: string[] }
  title: string
  body: string
  /** SVG or mermaid-like description rendered as diagram */
  diagram?: string
  /** Ordered steps of a request flow, rendered as a connected sequence */
  steps?: string[]
  accent?: string
  /** Concepts this card teaches (matched against question.concept by the audit) */
  teaches?: string[]
  /** Shown after the steps, e.g. the result of a worked example */
  note?: string
  /** 'deep-numbers' when the card is the lesson's worked calculation (the deep section then links to it) */
  source?: 'deep-numbers'
}

/** A small in-lesson experiment or decision, shown as the last step before the quiz */
export type Interactive = InteractiveSlider | InteractivePredict

export interface InteractiveSlider {
  kind: 'slider'
  title: string
  /** What to try, e.g. "Find the lowest hit rate the database survives" */
  prompt: string
  model: import('../lib/interactive/models.ts').ModelId
  params: Record<string, number>
  control: { label: string; min: number; max: number; step: number; initial: number; unit?: string; /** Show 10^x instead of x */ log10?: boolean }
  /** Shown once the learner has moved the slider */
  takeaway: string
}

export interface InteractivePredict {
  kind: 'predict' | 'tradeoff'
  title: string
  prompt: string
  /** Optional facts to reason from */
  setup?: string[]
  choices: { id: string; label: string; feedback: string }[]
  correctId: string
  /** The reasoning, shown after a correct prediction or an explicit reveal. */
  reveal: string
}

export interface SourceRef {
  title: string
  url: string
}

export interface Flashcard {
  id: string
  front: string
  back: string
}

export type QuestionType =
  | 'multiple_choice'
  | 'spot_bottleneck'
  | 'drag_order'
  | 'estimation'
  | 'tradeoff'

export interface BaseQuestion {
  id: string
  type: QuestionType
  prompt: string
  explanation: string
  /** For flashcard-derived review */
  tags?: string[]
  /** Concept this question tests; a card in the topic (or a prerequisite) must teach it */
  concept?: string
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: 'multiple_choice'
  choices: { id: string; label: string }[]
  correctChoiceIds: string[]
  /** Alternative valid choice ids */
  alternativeChoiceIds?: string[]
}

export interface SpotBottleneckQuestion extends BaseQuestion {
  type: 'spot_bottleneck'
  diagramNodes: { id: string; label: string; x: number; y: number }[]
  diagramEdges: { from: string; to: string }[]
  correctNodeIds: string[]
}

export interface DragOrderQuestion extends BaseQuestion {
  type: 'drag_order'
  items: { id: string; label: string }[]
  correctOrder: string[]
  /** Other complete orders that are equally valid (e.g. two independent steps that may swap) */
  alternativeOrders?: string[][]
}

export interface EstimationQuestion extends BaseQuestion {
  type: 'estimation'
  unit: string
  target: number
  assumptions: string[]
  formula: string
  workedAnswer: string
  /**
   * Accepted relative error: accept if abs(ans - target) / target <= tolerance.
   * Defaults to 0.5 for order-of-magnitude estimates; use 0 for exact counts
   * (round trips, hosts, levels) and a tight value when a classic mistake is close.
   */
  tolerance?: number
  /** Classic wrong answers this question is designed to catch; the audit checks they fall outside the tolerance */
  trapAnswers?: number[]
}

export interface TradeoffQuestion extends BaseQuestion {
  type: 'tradeoff'
  constraints: string[]
  approaches: { id: string; label: string; description: string }[]
  correctApproachId: string
  /** Structured rationale — select valid option ids (not free text). */
  rationaleOptions: { id: string; label: string }[]
  correctRationaleIds: string[]
  /** Optional distractor rationale ids that fail grading if selected */
  distractorRationaleIds?: string[]
  /** Why each distractor reason is wrong under the stated constraints */
  rationaleConflicts?: Record<string, string>
}

export type Question =
  | MultipleChoiceQuestion
  | SpotBottleneckQuestion
  | DragOrderQuestion
  | EstimationQuestion
  | TradeoffQuestion

export type CanvasComponentType =
  | 'client'
  | 'dns'
  | 'load_balancer'
  | 'api_gateway'
  | 'service'
  | 'cache'
  | 'sql_db'
  | 'nosql_db'
  | 'queue'
  | 'cdn'
  | 'blob_storage'
  | 'search'
  | 'worker'

export interface BossStage {
  id: string
  title: string
  kind:
    | 'requirements'
    | 'estimation'
    | 'api'
    | 'architecture'
    | 'deep_dive'
    | 'tradeoffs'
  prompt: string
  questions: Question[]
}

export interface GraphNodeSpec {
  id: string
  type: CanvasComponentType
  label?: string
  /** What this stop contributes to a worked request, including the terminal outcome. */
  result?: string
}

export interface GraphEdgeSpec {
  from: string
  to: string
  label?: string
}

export interface ArchitectureRubric {
  requiredCapabilities: CanvasComponentType[]
  acceptableAlternatives: Partial<Record<CanvasComponentType, CanvasComponentType[]>>
  requiredPaths: { from: CanvasComponentType; to: CanvasComponentType }[]
  unsafeFlows: { from: CanvasComponentType; to: CanvasComponentType }[]
  minSeparation: { types: CanvasComponentType[]; reason: string }[]
  reliabilityChecks: string[]
}

export interface BossContent {
  functionalRequirements: string[]
  nonFunctionalRequirements: string[]
  exclusions: string[]
  requirementDistractors: string[]
  estimationScenario: string
  apiPrompt: string
  deepDivePrompts: string[]
  tradeoffPrompt: string
  rubric: ArchitectureRubric
  referenceNodes: GraphNodeSpec[]
  referenceEdges: GraphEdgeSpec[]
  referenceNotes: string
  workedEstimate: string
  exampleApi: string
  deepDiveAnswers: string[]
  tradeoffAnalysis: string
  alternativeArchitectures: string[]
  prerequisiteTopicIds: number[]
}

/** Deeper lesson material shown under the card deck (authored in scripts/authored/deep/*.json). */
export interface DeepLesson {
  /** Concepts this material teaches, so quiz questions can point at it */
  teaches: string[]
  mechanism: { title: string; steps: string[] }
  useWhen: string[]
  avoidWhen: string[]
  tradeoffs: { columns: string[]; rows: string[][] }
  numbers: { title: string; assumptions: string[]; steps: string[]; result: string }
  /** Indian-market example. `label` says how sure we are, e.g. "Publicly reported" or "Illustrative estimate". */
  india: { title: string; body: string; label: string }
  pitfalls: { trap: string; say: string }[]
  /** Optional monospace diagram */
  diagram?: string
  takeaways: string[]
}

/** Boss-fight study brief (authored in scripts/authored/boss-deep/*.json). */
export interface BossDeep {
  pitch: string
  requirements: { functional: string[]; nonFunctional: string[]; outOfScope: string[] }
  capacity: { assumptions: string[]; steps: string[]; result: string }
  architecture: { steps: string[]; diagram: string }
  deepDives: { title: string; body: string }[]
  /** What a strong answer covers */
  rubric: string[]
}

export interface Sketch {
  alt: string
  width: number
  height: number
  nodes: { text: string; box: [x: number, y: number, width: number, height: number] }[]
  arrows: {
    from: number; to: number; path: [number, number][]
    label?: string; kind?: 'later' | 'alternative'
  }[]
}

export interface Topic {
  /** Included in the one lesson payload, never in the course index. */
  sketch?: Sketch
  problem: Problem
  interactive?: Interactive
  /** Fundamentals: existing system-design lessons that cover the same ground at the architecture level */
  seeAlso?: { topicId: number; why: string }[]
  id: number
  slug: string
  region: RegionId
  order: number
  title: string
  kind: TopicKind
  objectives: string[]
  difficulty: 1 | 2 | 3 | 4 | 5
  durationMinutes: number
  prereqIds: number[]
  cards: LessonCard[]
  questions: Question[]
  flashcards: Flashcard[]
  sources: SourceRef[]
  boss?: BossContent
  deep?: DeepLesson
  bossDeep?: BossDeep
  bossStages?: BossStage[]
}

/** Enough to browse, try a fix, resume, or review flashcards without downloading the whole library. */
export interface TopicSummary extends Pick<Topic, 'id' | 'slug' | 'region' | 'title' | 'kind' | 'problem' | 'prereqIds' | 'flashcards'> {
  file: string
  minutes: number
  cardCount: number
  hasPractice: boolean
  /** One-based walkthrough positions for direct entry from the problem finder. */
  experiments: { step: number; title: string; concepts?: string[]; sql?: true; kind?: 'trace' | 'rehearsal' }[]
  questions: Pick<Question, 'id' | 'type'>[]
  seeAlso?: { topicId: number }[]
  takeaways?: string[]
}

export interface RegionMeta {
  id: RegionId
  name: string
  subtitle: string
  theme: string
  topicIds: number[]
  /** 'fundamentals' regions live on the Fundamentals track, outside the numbered system-design units */
  track?: 'fundamentals'
}
