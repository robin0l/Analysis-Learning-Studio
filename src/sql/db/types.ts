export type SqlPrimitive = string | number | null | Uint8Array;

export interface ForeignKeyRef {
  table: string;
  toColumn: string;
}

export interface ColumnSchema {
  name: string;
  type: string;
  pk: number;
  notnull: boolean;
  dflt_value?: string | null;
  foreignKey?: ForeignKeyRef;
}

export interface IndexSchema {
  name: string;
  tableName: string;
  columns: string[];
  unique?: boolean;
}

export interface TableSchema {
  name: string;
  rowCount: number;
  sql?: string;
  columns: ColumnSchema[];
  indexes: IndexSchema[];
}

export interface ViewSchema {
  name: string;
  sql?: string;
  columns: ColumnSchema[];
}

export interface DatabaseMetadata {
  name: string;
  description: string;
  logicalFileLabel: string;
  byteSize: number;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface DatabaseInspection {
  metadata: DatabaseMetadata;
  tables: TableSchema[];
  views: ViewSchema[];
  indexes: IndexSchema[];
  functions: string[];
}

export interface StatementResult {
  statement: string;
  isSelect: boolean;
  columns: string[];
  rows: SqlPrimitive[][];
  rowCount: number;
  changes?: number;
}

export interface QueryExecutionResult {
  id: string;
  databaseName: string;
  sql: string;
  success: boolean;
  durationMs: number;
  statementResults: StatementResult[];
  messages: string[];
  errorMessage?: string;
  executedAt: string;
}

export interface QueryTab {
  id: string;
  title: string;
  databaseName: string;
  sql: string;
  savedQueryId?: string;
  isDirty: boolean;
}

export interface QueryHistoryEntry {
  id: string;
  databaseName: string;
  sql: string;
  status: 'success' | 'error';
  durationMs: number;
  rowCount: number;
  errorMessage?: string;
  executedAt: string;
}

export interface SavedQuery {
  id: string;
  name: string;
  databaseName: string;
  sql: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportedDatasetMeta {
  id: string;
  databaseName: string;
  tableName: string;
  fileName: string;
  rowCount: number;
  columnCount: number;
  importedAt: string;
}

export interface AttemptScores {
  resultCorrectness: number;
  conceptApplication: number;
  queryStructure: number;
  readability: number;
  overall: number;
}

export interface ExerciseAttempt {
  id: string;
  challengeId: string;
  databaseName: string;
  sql: string;
  passed: boolean;
  scores: AttemptScores;
  feedback: string[];
  attemptedAt: string;
}

export interface InterviewScoreEntry {
  id: string;
  title: string;
  score: number;
  date: string;
}

export interface LearningProgressState {
  completedLessonIds: string[];
  completedCodingTaskIds: string[];
  reviewedDayIds: string[];
  masteredDayIds: string[];
  completedChallengeIds: string[];
  completedProjectIds: string[];
  completedProjectSteps: Record<string, string[]>;
  attempts: ExerciseAttempt[];
  streakDays: number;
  lastActiveDate: string;
  activityDates: string[];
  interviewScores: InterviewScoreEntry[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface MentorConversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningPlanStep {
  topic: string;
  difficulty: string;
  database: string;
  explanation: string;
  practicalExampleSql: string;
  exercisePrompt: string;
  completionCriteria: string;
  revisionExercise: string;
}

export interface GeneratedLearningPlan {
  id: string;
  planTitle: string;
  targetOutcome: string;
  createdAt: string;
  steps: LearningPlanStep[];
  completedStepIndexes: number[];
}

export interface WorkspaceSettings {
  theme: 'dark' | 'light';
  editorFontSize: number;
  editorTabSize: number;
  autocompleteEnabled: boolean;
  educationalMode: boolean;
  learnerName: string;
  targetRole: string;
}

export interface DailyAssignment {
  title: string;
  difficulty: string;
  database: string;
  curriculumTopic: string;
  businessScenario: string;
  taskPrompt: string;
  expectedColumns: string[];
  hints: string[];
  pitfallWarning?: string;
}

export interface InterviewQuestion {
  title: string;
  roleLevel: string;
  difficulty: string;
  database: string;
  companyContext: string;
  questionPrompt: string;
  expectedOutputShape: string;
  hints: string[];
  followUpQuestion?: string;
}

export interface MentorEvaluation {
  passed: boolean;
  score: number;
  verdict: string;
  syntaxFeedback: string;
  logicFeedback: string;
  nextHint?: string;
  improvedApproach?: string;
}

export interface RevisionRecommendation {
  topic: string;
  priority: string;
  database: string;
  reason: string;
  miniDrillPrompt: string;
  recommendedLessonTitle: string;
}
