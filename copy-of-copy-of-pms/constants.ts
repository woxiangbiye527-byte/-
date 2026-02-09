
import { Metric, MetricSource, Product, ProductType, RoleType, Scheme, User, Transaction, ConfigItem, Rule, ProcessDefinition } from './types';

export const CURRENT_PERIOD = '2023-10';

export const USERS: User[] = [
  { id: 'u1', name: '张三', role: RoleType.DEPT_HEAD, departmentId: '商业业务部', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=u1', salaryBase: 12000 },
  { id: 'u2', name: '李四', role: RoleType.INNER_ADMIN, departmentId: '商业业务部', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=u2', salaryBase: 6000 },
  { id: 'u3', name: '王五', role: RoleType.BILLER, departmentId: '商业业务部', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=u3', salaryBase: 5000 },
  { id: 'u4', name: '赵六', role: RoleType.DEPT_HEAD, departmentId: '省外事业部', avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=u4', salaryBase: 15000 }
];

export const PRODUCTS: Product[] = [
  { sku: 'SKU-001', name: '超级维生素C (盒)', type: ProductType.A, minPrice: 120, packSize: 10, commissionRate: 5 },
  { sku: 'SKU-002', name: '通用抗生素', type: ProductType.B, minPrice: 15, packSize: 50, commissionRate: 1 },
  { sku: 'SKU-003', name: '感冒灵', type: ProductType.B, minPrice: 10, packSize: 100, commissionRate: 1.5 },
  { sku: 'SKU-004', name: '阿莫西林', type: ProductType.A, minPrice: 25, packSize: 20, commissionRate: 3 },
  { sku: 'SKU-005', name: '医用口罩 (包)', type: ProductType.B, minPrice: 5, packSize: 500, commissionRate: 0.5 }
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 't1', date: '2023-10-01', billerId: 'u1', sku: 'SKU-001', productName: '超级维生素C (盒)', productType: ProductType.A, price: 125, minPrice: 120, quantity: 100, isValid: true },
  { id: 't2', date: '2023-10-02', billerId: 'u1', sku: 'SKU-001', productName: '超级维生素C (盒)', productType: ProductType.A, price: 118, minPrice: 120, quantity: 20, isValid: true }, 
  { id: 't3', date: '2023-10-05', billerId: 'u1', sku: 'SKU-002', productName: '通用抗生素', productType: ProductType.B, price: 20, minPrice: 15, quantity: 500, isValid: true },
  { id: 't4', date: '2023-10-10', billerId: 'u3', sku: 'SKU-001', productName: '超级维生素C (盒)', productType: ProductType.A, price: 130, minPrice: 120, quantity: 50, isValid: true },
  { id: 't5', date: '2023-10-12', billerId: 'u1', sku: 'SKU-003', productName: '感冒灵', productType: ProductType.B, price: 12, minPrice: 10, quantity: 200, isValid: true },
  { id: 't6', date: '2023-10-15', billerId: 'u4', sku: 'SKU-004', productName: '阿莫西林', productType: ProductType.A, price: 30, minPrice: 25, quantity: 300, isValid: true },
];

export const METRICS: Metric[] = [
  { id: 'sales_amt', name: '销售额', unit: '元', sourceType: MetricSource.L1_SQL, sql: "SELECT SUM(price * quantity) FROM transactions WHERE billerId = '{userId}'" },
  { id: 'gross_profit', name: '毛利额', unit: '元', sourceType: MetricSource.L1_SQL, sql: "SELECT SUM((price - minPrice) * quantity) FROM transactions WHERE billerId = '{userId}'" },
  { id: 'score_leadership', name: '主管能力评分', unit: '分', sourceType: MetricSource.L2_CONFIG },
  { id: 'target_sales_amt', name: '销售目标', unit: '元', sourceType: MetricSource.L2_CONFIG },
  { id: 'target_gross_profit', name: '毛利目标', unit: '元', sourceType: MetricSource.L2_CONFIG }
];

export const SYSTEM_CONFIGS: ConfigItem[] = [
  // Targets
  { id: 'c1', metricId: 'target_sales_amt', userId: 'u1', period: '2023-10', value: 1000000, type: 'target', status: 'approved' },
  { id: 'c2', metricId: 'target_gross_profit', userId: 'u1', period: '2023-10', value: 200000, type: 'target', status: 'approved' },
  { id: 'c3', metricId: 'target_sales_amt', userId: 'u4', period: '2023-10', value: 1500000, type: 'target', status: 'approved' },
  
  // Scores
  { id: 's1', metricId: 'score_leadership', userId: 'u1', period: '2023-10', value: 85, max: 100, type: 'score', status: 'approved', extraParams: { configName: '10月主管考评' } },

  // Commissions
  { id: 'cp1', metricId: 'comm_rate_a', period: '2023-10', value: 0.05, type: 'commission', productCategory: 'A', status: 'approved', extraParams: { configName: 'A类提成点' } },

  // --- Assessment Items (Initial State Empty as requested) ---
];

export const INITIAL_SCHEMES: Scheme[] = [
  {
    id: 'scheme_dept_head',
    name: '商业业务部负责人方案',
    rules: [] // CLEARED: Rules are now empty by default, waiting for user creation.
  }
];

export const INITIAL_PROCESS: ProcessDefinition = {
  id: 'proc_default',
  name: '默认绩效考核流程',
  description: '适用于大部分员工的标准月度考核流程。',
  steps: [], // EMPTY: No initial steps
  targetConfig: { type: 'GLOBAL', targetName: '全员通用' }
};

// Legacy Exports for compatibility
export const SCHEME_RULES: any[] = [];
export const MOCK_TARGETS: any[] = [];
