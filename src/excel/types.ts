export type CellNumberFormat = 'general' | 'number' | 'currency' | 'percentage' | 'date' | 'text';

export interface CellBorders {
  top?: boolean;
  bottom?: boolean;
  left?: boolean;
  right?: boolean;
}

export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  fontSize?: number;
  fontColor?: string;
  bgColor?: string;
  align?: 'left' | 'center' | 'right';
  numberFormat?: CellNumberFormat;
  borders?: CellBorders;
}

export interface CellData {
  raw: string | number | boolean | null;
  style?: CellStyle;
}

export interface MergeRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export type ConditionalRuleType =
  | 'greaterThan'
  | 'lessThan'
  | 'between'
  | 'equalTo'
  | 'textContains'
  | 'duplicates'
  | 'top10';

export interface ConditionalFormatRule {
  id: string;
  range: string; // e.g. "D2:D20"
  type: ConditionalRuleType;
  value1?: string | number;
  value2?: string | number;
  bgColor: string;
  fontColor: string;
}

export type ValidationRuleType = 'list' | 'numberBetween' | 'wholeNumber' | 'date';

export interface DataValidationRule {
  id: string;
  range: string; // e.g. "C2:C15"
  type: ValidationRuleType;
  options?: string[]; // for dropdown list
  min?: number;
  max?: number;
  prompt?: string;
}

export interface AutoFilterState {
  range: string; // e.g. "A1:F25"
  columnFilters: Record<number, string[]>; // colIndex -> allowed formatted values
  sortCol?: number;
  sortDir?: 'asc' | 'desc';
}

export interface WorksheetData {
  id: string;
  name: string;
  cells: Record<string, CellData>; // key: "A1"
  colWidths: Record<number, number>;
  rowHeights: Record<number, number>;
  hiddenCols: number[];
  hiddenRows: number[];
  merges: MergeRange[];
  freezeRow: number;
  freezeCol: number;
  conditionalFormats: ConditionalFormatRule[];
  validations: DataValidationRule[];
  autoFilter?: AutoFilterState;
  rowCount?: number;
  colCount?: number;
}

export interface ExcelTableDef {
  id: string;
  name: string;
  sheetName: string;
  range: string; // e.g. "A1:E12"
  headers: string[];
  hasTotalRow?: boolean;
}

export type ChartType = 'column' | 'bar' | 'line' | 'pie' | 'doughnut' | 'scatter' | 'combo' | 'waterfall' | 'histogram';

export interface ExcelChartDef {
  id: string;
  title: string;
  type: ChartType;
  sheetName: string;
  labelRange: string; // e.g. "A2:A7"
  seriesRanges: Array<{
    name: string;
    range: string;
    color?: string;
    asLine?: boolean; // for combo chart
  }>;
  showLegend?: boolean;
  showDataLabels?: boolean;
}

export type PivotAggregation = 'SUM' | 'COUNT' | 'AVERAGE' | 'MIN' | 'MAX';
export type DateGrouping = 'none' | 'month' | 'quarter' | 'year';

export interface PivotCalculatedField {
  name: string;
  formulaExpr: string; // e.g. "Revenue - Cost" or "Revenue / Orders"
}

export interface PivotTableDef {
  id: string;
  name: string;
  sourceSheet: string;
  sourceRange: string;
  rowField: string;
  colField?: string;
  valueField: string;
  aggregation: PivotAggregation;
  filterField?: string;
  filterValues?: string[];
  dateGrouping?: DateGrouping;
  calculatedField?: PivotCalculatedField;
  slicerField?: string;
  slicerSelected?: string[];
}

export interface WorkbookData {
  id: string;
  name: string;
  description: string;
  isSample: boolean;
  activeSheetId: string;
  sheets: WorksheetData[];
  tables: ExcelTableDef[];
  charts: ExcelChartDef[];
  pivots: PivotTableDef[];
  createdAt: string;
  updatedAt: string;
}

export interface EvaluatedCell {
  raw: string | number | boolean | null;
  value: string | number | boolean | null;
  display: string;
  isFormula: boolean;
  isError: boolean;
  errorCode?: string;
  errorExplanation?: string;
  style?: CellStyle;
}

export type SkillDomain =
  | 'Excel Fundamentals'
  | 'Essential Formulas'
  | 'Data Cleaning'
  | 'Lookup Functions'
  | 'PivotTables'
  | 'Data Visualization'
  | 'Power Query'
  | 'VBA Automation'
  | 'Data Analysis';

export interface ExerciseAttempt {
  id: string;
  taskId: string;
  workbookId: string;
  formulaSummary: string;
  passed: boolean;
  scores: {
    resultCorrectness: number;
    formulaLogic: number;
    functionMastery: number;
    structure: number;
    overall: number;
  };
  feedback: string[];
  attemptedAt: string;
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

export interface WorkspaceSettings {
  theme: 'dark' | 'light';
  gridFontSize: number;
  showFormulaBar: boolean;
  showGridlines: boolean;
  educationalMode: boolean;
  learnerName: string;
  targetRole: string;
}

export interface LearningProgressState {
  completedLessonIds: string[];
  completedTaskIds: string[];
  reviewedLessonIds: string[];
  completedChallengeIds: string[];
  completedProjectIds: string[];
  completedProjectSteps: Record<string, string[]>;
  completedPqTaskIds: string[];
  completedVbaTaskIds: string[];
  attempts: ExerciseAttempt[];
  timeSpentMinutes: number;
  streakDays: number;
  lastActiveDate: string;
  activityDates: string[];
  interviewScores: Array<{ id: string; title: string; score: number; date: string }>;
}

export interface DailyAssignment {
  title: string;
  difficulty: string;
  workbookId: string;
  curriculumTopic: string;
  businessScenario: string;
  taskPrompt: string;
  targetCells: string[];
  hints: string[];
  pitfallWarning: string;
}

export interface InterviewQuestion {
  title: string;
  roleLevel: string;
  difficulty: string;
  workbookId: string;
  companyContext: string;
  questionPrompt: string;
  expectedOutputShape: string;
  hints: string[];
  followUpQuestion: string;
}

export interface RevisionRecommendation {
  topic: string;
  priority: string;
  workbookId: string;
  reason: string;
  miniDrillPrompt: string;
  recommendedLessonTitle: string;
}

export interface MentorEvaluation {
  passed: boolean;
  score: number;
  verdict: string;
  formulaFeedback: string;
  logicFeedback: string;
  nextHint: string;
  improvedApproach: string;
}
