
import { CalculationLog, MonthlyReport, User, Transaction, ProductType, RoleType, Rule, PayslipItem, ConfigItem, LogicNode, CalculationTraceStep, CalculationTrace, Metric, MetricSource } from '../types';
import { PRODUCTS, METRICS as STATIC_METRICS } from '../constants';

// Simulation of a delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- Lightweight SQL Mock Engine for Browser ---
const executeMockSql = (sql: string, userId: string, transactions: Transaction[]): number => {
    try {
        if (!sql) return 0;
        const executableSql = sql.replace(/{userId}/g, userId);
        const whereSplit = executableSql.split(/WHERE/i);
        let filteredData = transactions;

        if (whereSplit.length > 1) {
            const conditionPart = whereSplit[1].trim();
            if (conditionPart.includes(`billerId = '${userId}'`)) {
                filteredData = transactions.filter(t => t.billerId === userId);
            }
            if (conditionPart.includes("productType = 'A'")) {
                filteredData = filteredData.filter(t => t.productType === 'A');
            }
            if (conditionPart.includes("price >= minPrice")) {
                filteredData = filteredData.filter(t => t.price >= t.minPrice);
            }
        }

        const selectPart = whereSplit[0].replace(/SELECT/i, '').replace(/FROM transactions/i, '').trim();

        if (selectPart.toUpperCase().includes('COUNT(*)')) {
            return filteredData.length;
        }

        if (selectPart.toUpperCase().includes('SUM')) {
             const match = selectPart.match(/SUM\((.*?)\)/i);
             if (match && match[1]) {
                 const expr = match[1];
                 return filteredData.reduce((acc, row) => {
                     let val = 0;
                     try {
                        const keys = Object.keys(row);
                        const values = Object.values(row);
                        const func = new Function(...keys, `return ${expr};`);
                        val = func(...values);
                     } catch(e) { val = 0; }
                     return acc + (val || 0);
                 }, 0);
             }
        }
        return 0;
    } catch (e) {
        console.error("SQL Execution Error: ", e);
        return 0;
    }
};

/**
 * Advanced Python-like to JavaScript Transpiler
 * Handles indentation -> braces, keyword mapping, and basic syntax normalization.
 */
export const transpilePythonToJs = (code: string): string => {
    const lines = code.split('\n');
    const result: string[] = [];
    const stack: number[] = [0]; // Indentation stack
    let expectingBlockIndent = false;

    for (let i = 0; i < lines.length; i++) {
        let rawLine = lines[i];
        
        // 1. Handle Empty lines (preserve them for readability in debug)
        if (!rawLine.trim()) {
            result.push('');
            continue;
        }
        
        // 2. Handle Comments
        const isComment = rawLine.trim().startsWith('#');
        if (isComment) {
            result.push(rawLine.replace(/#/g, '//'));
            continue; 
        }

        // 3. Measure Indentation
        const indentMatch = rawLine.match(/^(\s*)/);
        const indentStr = indentMatch ? indentMatch[1] : '';
        const indent = indentStr.length;
        
        // 4. Handle Block Start (Check if we entered a new block from previous line)
        if (expectingBlockIndent) {
            if (indent > stack[stack.length - 1]) {
                // Found deeper indentation, push to stack
                stack.push(indent);
                expectingBlockIndent = false;
            } else {
                // Expected indent but didn't get it (empty block or comment issue), close previous
                result.push(' '.repeat(stack[stack.length - 1]) + '}');
                expectingBlockIndent = false;
            }
        }

        // 5. Handle Dedent (Close Braces)
        while (indent < stack[stack.length - 1]) {
            stack.pop();
            result.push(' '.repeat(stack[stack.length - 1]) + '}');
        }

        // 6. Basic Syntax Replacement
        let jsLine = rawLine.trim(); // Work on trimmed line, add indent back later
        
        jsLine = jsLine.replace(/#/g, '//');
        jsLine = jsLine.replace(/\bNone\b/g, 'null');
        jsLine = jsLine.replace(/\bTrue\b/g, 'true');
        jsLine = jsLine.replace(/\bFalse\b/g, 'false');
        jsLine = jsLine.replace(/\band\b/g, '&&');
        jsLine = jsLine.replace(/\bor\b/g, '||');
        // Percentage literals 100% -> 1
        jsLine = jsLine.replace(/(\d+(\.\d+)?)%/g, '($1/100)');

        // 7. Handle Chained Comparisons (Python style: 0.5 <= x < 0.6)
        // Regex: (Var/Num) (Op) (Var/Num) (Op) (Var/Num)
        const chainRegex = /([a-zA-Z0-9_.]+)\s*([<>]=?)\s*([a-zA-Z0-9_.]+)\s*([<>]=?)\s*([a-zA-Z0-9_.]+)/;
        const match = chainRegex.exec(jsLine);
        if (match) {
             const [full, v1, op1, v2, op2, v3] = match;
             // Don't replace if it looks like keywords (e.g. "if a < b")
             if (v1 !== 'if' && v1 !== 'elif' && v1 !== 'while') {
                const replacement = `(${v1} ${op1} ${v2} && ${v2} ${op2} ${v3})`;
                jsLine = jsLine.replace(full, replacement);
             }
        }

        // 8. Handle Blocks (lines ending with :)
        if (jsLine.endsWith(':')) {
            // Remove colon
            let base = jsLine.substring(0, jsLine.length - 1).trim();
            
            // Normalize 'elif' -> 'else if'
            if (base.startsWith('elif ')) {
                base = 'else if ' + base.substring(5);
            } 
            // Fix user error: "else (if ...)" -> "else if ..."
            else if (base.startsWith('else') && base.includes('if') && !base.startsWith('else if')) {
                 base = base.replace('else', 'else if');
            }

            // Construct JS Block
            let finalLine = '';
            
            if (base.startsWith('if ')) {
                const cond = base.substring(3).trim();
                finalLine = `if ${wrapCondition(cond)} {`;
            } 
            else if (base.startsWith('else if ')) {
                const cond = base.substring(8).trim();
                finalLine = `else if ${wrapCondition(cond)} {`;
            } 
            else if (base === 'else') {
                finalLine = `else {`;
            } 
            else if (base.startsWith('while ')) {
                const cond = base.substring(6).trim();
                finalLine = `while ${wrapCondition(cond)} {`;
            } 
            else {
                // Default func/class defs simplified
                finalLine = `${base} {`;
            }

            result.push(indentStr + finalLine);
            expectingBlockIndent = true;
        } else {
            // Regular line
            result.push(indentStr + jsLine);
        }
    }

    // Close remaining blocks
    while (stack.length > 1) {
        stack.pop();
        result.push(' '.repeat(stack[stack.length - 1]) + '}');
    }

    return result.join('\n');
};

// Helper: Ensure condition is wrapped in parens (but not double wrapped)
function wrapCondition(cond: string): string {
    cond = cond.trim();
    // Remove potential 'if' prefix if user typed "else if if..." error
    if (cond.startsWith('if ')) cond = cond.substring(3).trim();
    
    if (cond.startsWith('(') && cond.endsWith(')')) return cond;
    return `(${cond})`;
}

export const runCalculationEngine = async (
  period: string, 
  availableRulesPool: Rule[], // Now represents a pool of ALL rules
  targetUsers: User[], 
  data: { transactions: Transaction[]; configs: ConfigItem[] },
  onLog: (log: CalculationLog) => void,
  dynamicMetrics?: Metric[]
): Promise<MonthlyReport[]> => {
  const { transactions, configs } = data;
  const metrics = dynamicMetrics || STATIC_METRICS;
  
  onLog({ timestamp: new Date().toISOString(), level: 'info', stage: 'L1: 数据查询', message: `开始执行 SQL 指标查询，目标人数: ${targetUsers.length}...` });
  await delay(200);

  const reports: MonthlyReport[] = [];

  // --- Context Helpers ---
  
  const safeEval = (formula: string, context: Record<string, any>): number => {
    try {
      const keys = Object.keys(context);
      const values = Object.values(context);
      const fSecure = new Function(...keys, `return ${formula};`);
      const result = fSecure(...values);
      return isNaN(result) ? 0 : result;
    } catch (e) {
      console.error("Formula Eval Error", e);
      return 0;
    }
  };

  const checkConditions = (conditions: any[], context: Record<string, any>, user: User): { passed: boolean, reason?: string } => {
      if (!conditions || conditions.length === 0) return { passed: true };

      for (const cond of conditions) {
          const { target, operator, value } = cond;
          let leftVal: any;

          if (target === 'USER_ROLE') leftVal = user.role;
          else if (target === 'USER_DEPT') leftVal = user.departmentId;
          else leftVal = context[target]; 

          let rightVal: any = value;
          if (!isNaN(Number(value)) && target !== 'USER_ROLE' && target !== 'USER_DEPT') {
              rightVal = Number(value);
          }

          let match = false;
          switch (operator) {
              case '==': match = leftVal == rightVal; break;
              case '!=': match = leftVal != rightVal; break;
              case '>': match = Number(leftVal) > Number(rightVal); break;
              case '<': match = Number(leftVal) < Number(rightVal); break;
              case '>=': match = Number(leftVal) >= Number(rightVal); break;
              case '<=': match = Number(leftVal) <= Number(rightVal); break;
              default: match = false;
          }

          if (!match) return { passed: false, reason: `${target} (${leftVal}) ${operator} ${rightVal} Failed` };
      }
      return { passed: true };
  };

  let globalHasPendingScores = false;

  const getMetricValue = (metricId: string, user: User): number => {
      let val = 0;
      const metricDef = metrics.find(m => m.id === metricId);

      // Strategy for finding value from configs
      const findConfigValue = () => {
          // 1. Check User-specific config
          const userConfig = configs.find(c => c.metricId === metricId && c.period === period && c.userId === user.id);
          if (userConfig) {
             if (userConfig.type === 'score' && userConfig.status !== 'approved') {
                 globalHasPendingScores = true;
                 return 0;
             }
             return userConfig.value;
          }

          // 2. Check Role + Department specific config (e.g. Sales Manager in Dept A)
          const roleDeptConfig = configs.find(c => 
              c.metricId === metricId && 
              c.period === period && 
              c.role === user.role && 
              c.extraParams?.departmentId === user.departmentId
          );
          if (roleDeptConfig) {
              return roleDeptConfig.value;
          }

          // 3. Check Department Universal config (e.g. Universal Target for Dept A)
          const deptAllConfig = configs.find(c => 
              c.metricId === metricId && 
              c.period === period && 
              c.role === RoleType.DEPT_ALL && // Special "Department Universal" Role
              c.extraParams?.departmentId === user.departmentId
          );
          if (deptAllConfig) {
              return deptAllConfig.value;
          }

          // 4. Check Role generic config (Global for role - Fallback)
          const roleConfig = configs.find(c => 
              c.metricId === metricId && 
              c.period === period && 
              c.role === user.role &&
              !c.extraParams?.departmentId
          );
          if (roleConfig) {
              return roleConfig.value;
          }

          // 5. Global Parameters OR Commission Configs (Global context)
          // UPDATED: Allow commission items to be found as global values
          const globalConfig = configs.find(c => 
              c.metricId === metricId && 
              (c.type === 'parameter' || c.type === 'commission')
          );
          if (globalConfig) return globalConfig.value;

          return 0; // Default not found
      };

      if (metricDef) {
          if (metricDef.sourceType === MetricSource.L1_SQL && metricDef.sql) {
              val = executeMockSql(metricDef.sql, user.id, transactions);
          } else if (metricDef.sourceType === MetricSource.L2_CONFIG) {
              val = findConfigValue();
          } else if (metricDef.sourceType === MetricSource.L3_DERIVED) {
              // Placeholder for derived logic if not handled by L4 rules
              if (metricId === 'sku_commission_pool') val = 0; 
          }
      } else {
          // Fallback if metric definition is missing but config exists (e.g. ad-hoc targets)
          val = findConfigValue();
      }
      return val;
  };

  // --- EXECUTE RULE (HYBRID: SCRIPT OR NODE GRAPH) ---
  const executeRule = (rule: Rule, user: User, depth: number = 0): { result: number, steps: CalculationTraceStep[] } => {
      if (depth > 5) {
          console.warn(`Recursion limit reached for rule ${rule.name}`);
          return { result: 0, steps: [] };
      }

      // --- NEW: SCRIPT EXECUTION MODE ---
      if (rule.script && rule.script.trim().length > 0) {
          const steps: CalculationTraceStep[] = [];
          let finalResult = 0;
          
          try {
              // 1. Build Context (All Metrics + Configs available as variables)
              const context: Record<string, number> = {};
              
              // Load commonly used metrics (Optimization: In a real app, only load what's parsed/needed)
              metrics.forEach(m => {
                  context[m.id] = getMetricValue(m.id, user);
              });
              
              // Load System Configs (Targets/Params) into context if their IDs don't conflict
              configs.forEach(c => {
                  if (!context[c.metricId]) {
                      context[c.metricId] = getMetricValue(c.metricId, user);
                  }
              });

              // Add Helper Functions to context mock
              const safeContext = {
                  ...context,
                  // Helper functions for "Python-like" feel
                  min: Math.min,
                  max: Math.max,
                  abs: Math.abs,
                  round: Math.round,
                  floor: Math.floor,
                  ceil: Math.ceil,
                  // Custom wrappers
                  if: (cond: boolean, a: any, b: any) => cond ? a : b
              };

              // 2. Transpile/Sanitize Script (Simulate Python syntax mapping to JS)
              const jsScript = transpilePythonToJs(rule.script);

              // 3. Execute
              const executableFn = new Function('ctx', `
                  with(ctx) {
                      return (function() {
                          ${jsScript}
                      })();
                  }
              `);

              finalResult = Number(executableFn(safeContext));
              if (isNaN(finalResult)) finalResult = 0;

              steps.push({
                  nodeId: 'script_exec',
                  nodeName: 'Python Script',
                  nodeType: 'SCRIPT',
                  inputValue: 'Context Loaded',
                  outputValue: finalResult,
                  logicDescription: 'Custom Script Execution'
              });

          } catch (e: any) {
              steps.push({
                  nodeId: 'script_error',
                  nodeName: 'Script Error',
                  nodeType: 'SCRIPT',
                  inputValue: 'Error',
                  outputValue: 0,
                  logicDescription: e.message,
                  isError: true
              });
              console.error("Script Execution Error:", e);
          }

          return { result: finalResult, steps };
      }

      // --- LEGACY: NODE GRAPH EXECUTION ---
      let currentValue = 0;
      const steps: CalculationTraceStep[] = [];
      const nodeResults: Record<string, number> = {};
      let isAborted = false;

      for (const node of rule.nodes) {
        if (isAborted) break;

        const stepLog: CalculationTraceStep = {
          nodeId: node.id,
          nodeName: node.name,
          nodeType: node.type,
          inputValue: 0, 
          outputValue: 0,
          logicDescription: ''
        };

        try {
          switch (node.type) {
            case 'INPUT':
              currentValue = getMetricValue(node.config.metricId, user);
              stepLog.inputValue = currentValue;
              stepLog.outputValue = currentValue;
              stepLog.logicDescription = `读取指标: ${metrics.find(m=>m.id===node.config.metricId)?.name || node.config.metricId}`;
              break;
            
            case 'CALC_FORMULA':
              // Resolve Inputs first
              const context: Record<string, any> = {}; 
              let hasNestedRuleExecution = false;

              if (node.config.variables) {
                for (const v of node.config.variables) {
                    if (v.type === 'NODE') {
                        context[v.name] = nodeResults[v.metricId] || 0; 
                    } else if (v.type === 'RULE') {
                        // ** NESTED RULE EXECUTION **
                        const nestedRule = availableRulesPool.find(r => r.id === v.metricId);
                        if (nestedRule) {
                            hasNestedRuleExecution = true;
                            // Execute recursively
                            const nestedRes = executeRule(nestedRule, user, depth + 1);
                            context[v.name] = nestedRes.result;
                            // Optionally merge steps if we want full trace, but might be too verbose.
                            // For now, just logging the result.
                        } else {
                            context[v.name] = 0;
                        }
                    } else {
                        context[v.name] = getMetricValue(v.metricId, user);
                    }
                }
              }

              // Check Conditions
              const condResult = checkConditions(node.config.conditions, context, user);
              if (!condResult.passed) {
                  stepLog.inputValue = JSON.stringify(context);
                  stepLog.outputValue = 0;
                  stepLog.logicDescription = `Guard Failed: ${condResult.reason}`;
                  currentValue = 0;
              } else {
                  stepLog.inputValue = JSON.stringify(context);
                  const formulaRes = safeEval(node.config.formula, context);
                  currentValue = formulaRes;
                  stepLog.outputValue = currentValue;
                  stepLog.logicDescription = hasNestedRuleExecution 
                      ? `Nested Logic: ${node.config.formula}` 
                      : `Formula: ${node.config.formula}`;
              }
              break;
            
            case 'MATH_CLAMP': {
              const sourceVar = node.config.source;
              let inputVal = nodeResults[sourceVar] !== undefined ? nodeResults[sourceVar] : getMetricValue(sourceVar, user);
              stepLog.inputValue = inputVal;
              let clampedVal = inputVal;
              let descParts = [];

              if (node.config.isMinEnabled && node.config.min !== undefined && node.config.min !== null) {
                  clampedVal = Math.max(clampedVal, Number(node.config.min));
                  descParts.push(`Min(${node.config.min})`);
              }
              if (node.config.isMaxEnabled && node.config.max !== undefined && node.config.max !== null) {
                  clampedVal = Math.min(clampedVal, Number(node.config.max));
                  descParts.push(`Max(${node.config.max})`);
              }

              currentValue = clampedVal;
              stepLog.outputValue = currentValue;
              stepLog.logicDescription = descParts.join(' & ') || 'No Clamp';
              break;
            }

            case 'MATH_TIER': {
               const sourceVar = node.config.source;
               let inputVal = nodeResults[sourceVar] !== undefined ? nodeResults[sourceVar] : getMetricValue(sourceVar, user);
               stepLog.inputValue = inputVal;

               const tiers = node.config.tiers || [];
               let result = 0;
               for (const tier of tiers) {
                   const max = (tier.max === null || tier.max === '') ? Infinity : Number(tier.max);
                   const min = Number(tier.min);
                   if (inputVal >= min && inputVal < max) {
                       result = Number(tier.value);
                       break;
                   }
               }
               currentValue = result;
               stepLog.outputValue = currentValue;
               stepLog.logicDescription = `Tier Match Result: ${result}`;
               break;
            }

            case 'OUTPUT':
              stepLog.inputValue = currentValue;
              stepLog.outputValue = currentValue;
              stepLog.logicDescription = 'Output';
              break;
              
            default:
              stepLog.inputValue = currentValue;
              stepLog.outputValue = currentValue;
          }
        } catch (err) {
          stepLog.isError = true;
          stepLog.logicDescription = 'Error';
          isAborted = true;
        }

        nodeResults[node.id] = stepLog.outputValue;
        steps.push(stepLog);
      }

      return { result: currentValue, steps };
  };

  // --- Main Execution Loop ---

  for (const user of targetUsers) {
    onLog({ timestamp: new Date().toISOString(), level: 'info', stage: 'L3: 指标解析', message: `正在计算员工: ${user.name}...` });
    globalHasPendingScores = false;

    const payItems: PayslipItem[] = [];
    payItems.push({ category: '基础', label: '基本工资', value: user.salaryBase || 8000, isDeduction: false });

    // Find L2 Assessment Items for this user
    // Now including DEPT_ALL items for this user's department
    const userAssessmentConfigs = configs.filter(c => 
        c.type === 'assessment_rule' && 
        c.status === 'approved' && 
        c.period === period && 
        (
            c.userId === user.id || 
            c.role === user.role || 
            (c.role === RoleType.DEPT_ALL && c.extraParams?.departmentId === user.departmentId)
        )
    );

    if (userAssessmentConfigs.length === 0) {
        onLog({ timestamp: new Date().toISOString(), level: 'warning', stage: 'L4: 规则匹配', message: `员工 ${user.name} 未配置任何考核项。` });
    }

    for (const configItem of userAssessmentConfigs) {
      const itemName = configItem.extraParams?.itemName;
      
      // Linkage: L2 Item Name == L4 Rule Scope ID
      // Matches both Script Rules and Graph Rules
      const rule = availableRulesPool.find(r => 
          (r.script && r.name === itemName) || // Match Script Rule by Name (simplified linkage)
          r.nodes.some(n => n.type === 'CALC_FORMULA' && n.config.scopeId === itemName) // Match Graph Rule
      );

      if (!rule) {
          // If no exact match, try fuzzy match on name for Script rules
          const fallbackRule = availableRulesPool.find(r => r.name === itemName);
          if (fallbackRule) {
              const { result, steps } = executeRule(fallbackRule, user);
              // ... process result ...
              const weight = configItem.value || 0;
              const calcType = configItem.extraParams?.calcType || 'WEIGHT';
              let finalValue = 0;
              if (calcType === 'WEIGHT') finalValue = result * (weight / 100); 
              else finalValue = result * weight;

              if (finalValue !== 0) {
                payItems.push({
                  category: finalValue > 0 ? '绩效' : '扣款',
                  label: itemName || fallbackRule.name, 
                  value: Math.abs(finalValue),
                  isDeduction: finalValue < 0,
                  trace: { ruleId: fallbackRule.id, ruleName: fallbackRule.name, steps: steps }
                });
              }
              continue;
          }

          onLog({ timestamp: new Date().toISOString(), level: 'warning', stage: 'L4: 规则匹配', message: `未找到考核项 "${itemName}" 对应的计算规则。` });
          continue; 
      }

      // ** EXECUTE RULE **
      const { result, steps } = executeRule(rule, user);

      // Apply Weight/Coefficient from L2 Config
      const weight = configItem.value || 0;
      const calcType = configItem.extraParams?.calcType || 'WEIGHT';
      
      let finalValue = 0;
      if (calcType === 'WEIGHT') {
          finalValue = result * (weight / 100); 
      } else {
          finalValue = result * weight;
      }

      if (finalValue !== 0) {
        payItems.push({
          category: finalValue > 0 ? '绩效' : '扣款',
          label: itemName || rule.name, 
          value: Math.abs(finalValue),
          isDeduction: finalValue < 0,
          trace: {
            ruleId: rule.id,
            ruleName: rule.name,
            steps: steps
          }
        });
      }
    }

    const total = payItems.reduce((acc, item) => item.isDeduction ? acc - item.value : acc + item.value, 0);
    const totalComm = total - (user.salaryBase || 0);
    const status = globalHasPendingScores ? 'PRELIMINARY' : 'FINAL';

    reports.push({
      period,
      userId: user.id,
      userName: user.name,
      role: user.role,
      totalCommission: totalComm,
      salesAchievementRate: 0, 
      items: payItems,
      status: status 
    });
  }

  onLog({ timestamp: new Date().toISOString(), level: 'success', stage: 'L5: 报表生成', message: `计算完成，生成 ${reports.length} 条记录。` });
  return reports;
};
