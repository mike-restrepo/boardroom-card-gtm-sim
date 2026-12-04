export const METRIC_KEYS = ['readiness', 'risk', 'morale', 'demand'] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];

export type ConditionMetricKey = MetricKey | 'budget';

export const STAKEHOLDER_IDS = ['cfo', 'risk', 'eng', 'sales'] as const;
export type StakeholderId = (typeof STAKEHOLDER_IDS)[number];

export const ARCHETYPE_TAGS = [
  'speed',
  'caution',
  'people',
  'revenue',
  'alignment',
] as const;
export type ArchetypeTag = (typeof ARCHETYPE_TAGS)[number];

export type ArchetypeConfigTag = ArchetypeTag | 'tie';

export const DECISION_OPTION_IDS = ['A', 'B', 'C'] as const;
export type DecisionOptionId = (typeof DECISION_OPTION_IDS)[number];

export const EVENT_CHOICE_IDS = ['A', 'B'] as const;
export type EventChoiceId = (typeof EVENT_CHOICE_IDS)[number];

export type ChoiceLetter = DecisionOptionId | EventChoiceId;

export const COMPARISON_OPS = ['>=', '<=', '>', '<', '==', '!='] as const;
export type ComparisonOp = (typeof COMPARISON_OPS)[number];

export interface CompanyInfo {
  name: string;
  product: string;
  brand: string;
  pitch: string;
}

export interface StartStateConfig {
  budget: number;
  metrics: Record<MetricKey, number>;
}

export interface DisplayBand {
  min: number;
  label: string;
}

export interface DisplayBands {
  good: DisplayBand[];
  risk: DisplayBand[];
  trust: DisplayBand[];
}

export interface StakeholderEpilogue {
  low: string;
  mid: string;
  high: string;
}

export interface Stakeholder {
  id: StakeholderId;
  name: string;
  role: string;
  voice: string;
  startTrust: number;
  epilogue: StakeholderEpilogue;
}

export type Condition =
  | {
      type: 'metric';
      key: ConditionMetricKey;
      op: ComparisonOp;
      value: number;
    }
  | {
      type: 'trust';
      key: StakeholderId;
      op: ComparisonOp;
      value: number;
    }
  | {
      type: 'flag';
      key: string;
      is: boolean;
    }
  | {
      type: 'turn';
      op: ComparisonOp;
      value: number;
    }
  | {
      type: 'anyOf';
      conditions: Condition[];
    };

export interface TextVariant {
  conditions: Condition[];
  text: string;
}

export interface ScheduledTrigger {
  eventId: string;
  inTurns: number;
}

export interface Effect {
  budget?: number;
  metrics?: Partial<Record<MetricKey, number>>;
  trust?: Partial<Record<StakeholderId, number>>;
  setFlags?: string[];
  clearFlags?: string[];
  schedule?: ScheduledTrigger[];
}

export interface Option {
  id: DecisionOptionId;
  label: string;
  summary: string;
  summaryVariants?: TextVariant[];
  tags: ArchetypeTag[];
  requires?: Condition[];
  requiresText?: string;
  effect: Effect;
  resultText: string;
  resultTextVariants?: TextVariant[];
}

export interface Decision {
  id: string;
  turn: number;
  weeks: string;
  title: string;
  brief: string;
  briefVariants?: TextVariant[];
  takes: Record<StakeholderId, string>;
  takeVariants?: Partial<Record<StakeholderId, TextVariant[]>>;
  options: Option[];
}

export interface EventOutcome {
  chance: number;
  text: string;
  textVariants?: TextVariant[];
  effect: Effect;
}

export interface EventChoice {
  id: EventChoiceId;
  label: string;
  tags: ArchetypeTag[];
  requires?: Condition[];
  requiresText?: string;
  effect: Effect;
  resultText: string;
  resultTextVariants?: TextVariant[];
}

export interface EventTiming {
  statusLabel: string;
  eyebrowLabel: string;
}

export interface ScenarioEventBase {
  id: string;
  kind: 'scheduled' | 'random';
  title: string;
  text: string;
  textVariants?: TextVariant[];
  timing?: EventTiming;
  conditions?: Condition[];
  chance?: number;
  weight?: number;
  once?: boolean;
}

export type EffectEvent = ScenarioEventBase & {
  effect: Effect;
  outcomes?: undefined;
  choices?: undefined;
};

export type OutcomeEvent = ScenarioEventBase & {
  outcomes: EventOutcome[];
  effect?: undefined;
  choices?: undefined;
};

export type ChoiceEvent = ScenarioEventBase & {
  choices: EventChoice[];
  effect?: undefined;
  outcomes?: undefined;
};

export type ScenarioEvent = EffectEvent | OutcomeEvent | ChoiceEvent;

export interface ArchetypeRules {
  balancerMaxShare: number;
  tieBreak: 'mostRecent';
}

export interface ScenarioRules {
  maxRandomEventsPerTurn: number;
  scheduledBlocksRandom: boolean;
  archetype: ArchetypeRules;
}

export interface ScoringWeights {
  readiness: number;
  demand: number;
  safety: number;
  morale: number;
  trust: number;
}

export interface BudgetModifier {
  minBudget: number;
  bonus: number;
  text: string;
}

export interface ScoringGate {
  id: string;
  conditions: Condition[];
  tierId: string;
}

export interface Tier {
  id: string;
  minScore: number;
  title: string;
  text: string;
  textVariants?: TextVariant[];
  gateOnly?: boolean;
}

export interface ScenarioScoring {
  weights: ScoringWeights;
  budgetModifiers: BudgetModifier[];
  gates: ScoringGate[];
  tiers: Tier[];
}

export interface Archetype {
  id: string;
  tag: ArchetypeConfigTag;
  title: string;
  text: string;
}

export interface Scenario {
  id: string;
  version: number;
  title: string;
  company: CompanyInfo;
  playerRole: string;
  intro: string;
  start: StartStateConfig;
  displayBands: DisplayBands;
  stakeholders: Stakeholder[];
  decisions: Decision[];
  events: ScenarioEvent[];
  rules: ScenarioRules;
  scoring: ScenarioScoring;
  archetypes: Archetype[];
}

export interface ScheduledInstance {
  eventId: string;
  dueTurn: number;
  sourceDecisionId: string;
}

export interface StateDelta {
  budget: number;
  metrics: Record<MetricKey, number>;
  trust: Record<StakeholderId, number>;
  impact: number;
}

export interface ResolvedEventRecord {
  eventId: string;
  kind: 'scheduled' | 'random';
  sourceDecisionId?: string;
  resolution: 'effect' | 'outcome' | 'choice';
  outcomeIndex?: number;
  choiceId?: EventChoiceId;
  text: string;
  delta: StateDelta;
}

export interface TurnRecord {
  turn: number;
  decisionId: string;
  optionId: DecisionOptionId;
  resultText: string;
  decisionDelta: StateDelta;
  events: ResolvedEventRecord[];
}

export interface PendingEventState {
  eventId: string;
  kind: 'scheduled' | 'random';
  sourceDecisionId?: string;
  remainingDueScheduled: ScheduledInstance[];
  anyScheduledFiredThisTurn: boolean;
  randomEventsFiredThisTurn: number;
}

export type GamePhase = 'decision' | 'event' | 'complete';

export interface GameState {
  scenarioId: string;
  seed: number;
  rngState: number;
  turn: number;
  phase: GamePhase;
  budget: number;
  metrics: Record<MetricKey, number>;
  trust: Record<StakeholderId, number>;
  flags: string[];
  scheduled: ScheduledInstance[];
  firedEventIds: string[];
  tagCounts: Record<ArchetypeTag, number>;
  tagSequence: ArchetypeTag[];
  decisionImpacts: Record<string, number>;
  choiceLog: ChoiceLetter[];
  pendingEvent: PendingEventState | null;
  turnHistory: TurnRecord[];
}

export type Action =
  | { type: 'decide'; optionId: DecisionOptionId }
  | { type: 'choose_event'; choiceId: EventChoiceId };

export interface AvailableOption {
  option: Option;
  enabled: boolean;
}

export interface AvailableEventChoice {
  choice: EventChoice;
  enabled: boolean;
}

export interface FinalResult {
  score: number;
  tier: Tier;
  archetype: Archetype;
  pivotal: {
    decisionId: string;
    impact: number;
  };
  finals: {
    budget: number;
    metrics: Record<MetricKey, number>;
    trust: Record<StakeholderId, number>;
  };
}
