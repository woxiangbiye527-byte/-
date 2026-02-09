
import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Scheme, AssessmentGroup, User, Transaction, ConfigItem, RoleType, Metric, DatabaseConnectionConfig, ActivityDefinition, ProcessDefinition, PerformanceTemplate } from '../types';
import { USERS as INITIAL_USERS, MOCK_TRANSACTIONS as INITIAL_TRANSACTIONS, SYSTEM_CONFIGS as INITIAL_CONFIGS, INITIAL_SCHEMES, METRICS as INITIAL_METRICS, INITIAL_PROCESS } from '../constants';

export interface CalculationScope {
  department: string;
  role: string;
}

interface AppContextType {
  schemes: Scheme[];
  setSchemes: React.Dispatch<React.SetStateAction<Scheme[]>>;
  assessmentGroups: AssessmentGroup[];
  setAssessmentGroups: React.Dispatch<React.SetStateAction<AssessmentGroup[]>>;
  
  // Data Source State
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  
  // DB Config
  dbConfig: DatabaseConnectionConfig;
  setDbConfig: React.Dispatch<React.SetStateAction<DatabaseConnectionConfig>>;
  
  // L2 System Configs (Targets, Params)
  systemConfigs: ConfigItem[];
  setSystemConfigs: React.Dispatch<React.SetStateAction<ConfigItem[]>>;

  // L2 Activity Definitions (Schema)
  activityDefs: ActivityDefinition[];
  setActivityDefs: React.Dispatch<React.SetStateAction<ActivityDefinition[]>>;

  // L3 Metrics (Dynamic)
  metrics: Metric[];
  setMetrics: React.Dispatch<React.SetStateAction<Metric[]>>;
  addMetric: (metric: Metric) => void;
  updateMetric: (metric: Metric, originalId?: string) => void; 
  removeMetric: (id: string) => void;

  // View State
  calculationScope: CalculationScope;
  setCalculationScope: React.Dispatch<React.SetStateAction<CalculationScope>>;

  // Rule Editor State
  editingRuleId: string | null;
  setEditingRuleId: React.Dispatch<React.SetStateAction<string | null>>;

  // Process Workflow (Legacy Global)
  processDef: ProcessDefinition;
  setProcessDef: React.Dispatch<React.SetStateAction<ProcessDefinition>>;

  // NEW: Templates
  templates: PerformanceTemplate[];
  setTemplates: React.Dispatch<React.SetStateAction<PerformanceTemplate[]>>;
}

const GROUPS: AssessmentGroup[] = [
  {
    id: 'g_biz_1_all',
    name: '商业一部-全员考核组',
    schemeId: 'scheme_sales_v2',
    memberIds: ['u1', 'u3']
  },
  {
    id: 'g_special',
    name: '对赌考核组',
    schemeId: 'scheme_complex',
    memberIds: ['u1', 'u4']
  }
];

const INITIAL_DB_CONFIG: DatabaseConnectionConfig = {
    host: '192.168.1.100',
    port: '3306',
    username: 'admin',
    password: 'password',
    database: 'apex_pms_prod',
    type: 'mysql',
    isConnected: true
};

// Initial Mock Templates
const INITIAL_TEMPLATES: PerformanceTemplate[] = [
  {
    id: 'tpl_001',
    name: '部门负责人月度考核模板',
    description: '适用于所有部门负责人的标准月度绩效考核流程，包含自评与上级评分。',
    status: 'ACTIVE',
    updatedAt: '2023-10-25',
    targetConfig: {
      type: 'ROLE',
      targetIds: [RoleType.DEPT_HEAD],
      targetName: '部门负责人'
    },
    processSteps: [
      { id: 's1', name: '目标制定', type: 'TARGET_SETTING', executor: 'SELF' },
      { id: 's2', name: '部门主管审批', type: 'APPROVAL', executor: 'MANAGER' },
      { id: 's3', name: '绩效结果确认', type: 'CONFIRM', executor: 'SELF' }
    ]
  },
  {
    id: 'tpl_002',
    name: '通用员工考核模板',
    description: '适用于内勤、开票员等基础岗位的简化流程。',
    status: 'ACTIVE',
    updatedAt: '2023-10-20',
    targetConfig: {
      type: 'GLOBAL',
      targetIds: [],
      targetName: '全员通用 (低优先级)'
    },
    processSteps: [
      { id: 's1', name: '直接上级评分', type: 'EVALUATION', executor: 'MANAGER' },
      { id: 's2', name: '结果公示', type: 'CONFIRM', executor: 'SELF' }
    ]
  }
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [schemes, setSchemes] = useState<Scheme[]>(INITIAL_SCHEMES);
  const [assessmentGroups, setAssessmentGroups] = useState<AssessmentGroup[]>(GROUPS);
  
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [systemConfigs, setSystemConfigs] = useState<ConfigItem[]>(INITIAL_CONFIGS);
  
  const [activityDefs, setActivityDefs] = useState<ActivityDefinition[]>([]);
  
  const [metrics, setMetrics] = useState<Metric[]>(INITIAL_METRICS);
  const [dbConfig, setDbConfig] = useState<DatabaseConnectionConfig>(INITIAL_DB_CONFIG);

  const [calculationScope, setCalculationScope] = useState<CalculationScope>({
    department: '商业一部',
    role: RoleType.DEPT_HEAD
  });

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  const [processDef, setProcessDef] = useState<ProcessDefinition>(INITIAL_PROCESS);
  const [templates, setTemplates] = useState<PerformanceTemplate[]>(INITIAL_TEMPLATES);

  const addMetric = (metric: Metric) => {
    setMetrics(prev => [...prev, metric]);
  };

  const updateMetric = (metric: Metric, originalId?: string) => {
    setMetrics(prev => prev.map(m => m.id === (originalId || metric.id) ? metric : m));
  };

  const removeMetric = (id: string) => {
    setMetrics(prev => prev.filter(m => m.id !== id));
  };

  return (
    <AppContext.Provider value={{ 
      schemes, setSchemes,
      assessmentGroups, setAssessmentGroups,
      users, setUsers,
      transactions, setTransactions,
      systemConfigs, setSystemConfigs,
      activityDefs, setActivityDefs,
      metrics, setMetrics, addMetric, updateMetric, removeMetric,
      dbConfig, setDbConfig,
      calculationScope, setCalculationScope,
      editingRuleId, setEditingRuleId,
      processDef, setProcessDef,
      templates, setTemplates
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
