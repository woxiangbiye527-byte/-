
export enum RoleType {
  DEPT_HEAD = '部门负责人',
  INNER_ADMIN = '内勤主管',
  BILLER = '开票员',
  UNIT_HEAD = '单元负责人',
  DEPT_ALL = 'DEPT_ALL'
}

export enum ProductType {
  A = 'A',
  B = 'B'
}

export enum MetricSource {
  L1_SQL = 'L1_SQL',
  L2_CONFIG = 'L2_CONFIG',
  L3_DERIVED = 'L3_DERIVED'
}

export interface User {
  id: string;
  name: string;
  role: RoleType;
  departmentId: string;
  avatarUrl?: string;
  salaryBase?: number;
}

export interface Product {
  sku: string;
  name: string;
  type: ProductType;
  minPrice: number;
  packSize: number;
  commissionRate: number;
}

export interface Transaction {
  id: string;
  date: string;
  billerId: string;
  sku: string;
  productName: string;
  productType: ProductType;
  price: number;
  minPrice: number;
  quantity: number;
  isValid: boolean;
}

export interface Metric {
  id: string;
  name: string;
  unit: string;
  sourceType: MetricSource;
  sql?: string;
}

export interface ConfigItem {
  id: string;
  metricId: string;
  userId?: string;
  role?: RoleType;
  period: string;
  value: number;
  type: 'target' | 'score' | 'commission' | 'parameter' | 'activity' | 'assessment_rule';
  status: 'approved' | 'pending' | 'rejected' | 'draft';
  extraParams?: Record<string, any>;
  productCategory?: string;
  productId?: string;
  max?: number;
}

export interface LogicNode {
  id: string;
  name: string;
  type: string;
  config: any;
}

export interface Rule {
  id: string;
  name: string;
  weight?: number;
  script?: string;
  nodes: LogicNode[];
}

export interface Scheme {
  id: string;
  name: string;
  rules: Rule[];
}

export interface AssessmentGroup {
  id: string;
  name: string;
  schemeId: string;
  memberIds: string[];
}

export interface DatabaseConnectionConfig {
  host: string;
  port: string;
  username: string;
  password: string;
  database: string;
  type: 'mysql' | 'postgresql' | 'oracle';
  isConnected: boolean;
}

export interface ActivityColumnDef {
  key: string;
  label: string;
  type: 'number' | 'string' | 'percent';
}

export interface ActivityDefinition {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  columns: ActivityColumnDef[];
  status: 'active' | 'inactive';
}

export interface CalculationLog {
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  stage: string;
  message: string;
}

export interface CalculationTraceStep {
  nodeId: string;
  nodeName: string;
  nodeType: string;
  inputValue: any;
  outputValue: any;
  logicDescription: string;
  isError?: boolean;
}

export interface CalculationTrace {
  ruleId: string;
  ruleName: string;
  steps: CalculationTraceStep[];
}

export interface PayslipItem {
  category: string;
  label: string;
  value: number;
  isDeduction: boolean;
  details?: string;
  trace?: CalculationTrace;
}

export interface MonthlyReport {
  period: string;
  userId: string;
  userName: string;
  role: RoleType;
  totalCommission: number;
  salesAchievementRate: number;
  items: PayslipItem[];
  status: 'FINAL' | 'PRELIMINARY';
}

// --- Process Workflow Definitions ---

export type ProcessStepType = 'TARGET_SETTING' | 'APPROVAL' | 'EVALUATION' | 'MULTI_EVALUATION' | 'RESULT_REVIEW' | 'CONFIRM' | 'HR_REVIEW';

export interface ProcessStepCondition {
  metricId: string;
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=';
  value: string | number;
}

export interface ProcessStep {
  id: string;
  name: string;
  type: ProcessStepType;
  executor: string;
  description?: string;
  condition?: ProcessStepCondition;
}

export interface ProcessDefinition {
  id: string;
  name: string;
  steps: ProcessStep[];
  description?: string;
  targetConfig?: {
    type: 'GLOBAL' | 'ROLE' | 'DEPT' | 'USER';
    targetIds?: string[];
    targetName?: string;
  };
}

// --- NEW: Performance Template Definition ---
export interface PerformanceTemplate {
  id: string;
  name: string;
  description: string;
  status: 'ACTIVE' | 'DRAFT';
  updatedAt: string;
  // Who does this template apply to?
  targetConfig: {
    type: 'GLOBAL' | 'ROLE' | 'DEPT' | 'USER';
    targetIds: string[]; // Role names, Dept names, or User IDs
    targetName?: string; // Display name summary
  };
  // The workflow for this template
  processSteps: ProcessStep[];
}
