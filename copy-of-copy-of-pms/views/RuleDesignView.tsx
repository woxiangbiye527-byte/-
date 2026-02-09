
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Save, Plus, PlayCircle, Terminal, Database, Code, Braces, FileCode, Type, Box, Info, ArrowLeft, Link, Search, Filter, ChevronDown } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { Rule, LogicNode, ConfigItem, MetricSource } from '../types';
import { transpilePythonToJs } from '../services/calculationEngine';
import { ViewState } from '../components/Layout';

interface RuleDesignViewProps {
    onNavigate?: (view: ViewState) => void;
}

export const RuleDesignView: React.FC<RuleDesignViewProps> = ({ onNavigate }) => {
  const { schemes, setSchemes, metrics, systemConfigs, editingRuleId, setEditingRuleId, activityDefs } = useAppContext();
  
  // Directly grab the first scheme. Do not use local state for activeSchemeId to avoid stale closures.
  const activeScheme = schemes[0];
  const displayRules = activeScheme?.rules || [];

  // --- Editor State ---
  const [ruleName, setRuleName] = useState('');
  const [scriptContent, setScriptContent] = useState('');
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [selectedTargetItem, setSelectedTargetItem] = useState('');
  
  // Ref for textarea to manage cursor position
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // --- Dictionary State ---
  const [varSearch, setVarSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'METRIC' | 'CONFIG' | 'COMMISSION' | 'SCORE' | 'ACTIVITY'>('ALL');

  // Get unique Assessment Item names (Targets) for binding
  const assessmentItemOptions = useMemo(() => {
    const items = systemConfigs
        .filter(c => c.type === 'assessment_rule' && c.extraParams?.itemName)
        .map(c => c.extraParams!.itemName);
    return Array.from(new Set(items));
  }, [systemConfigs]);

  // Initialize
  useEffect(() => {
      if (editingRuleId) {
          const rule = displayRules.find(r => r.id === editingRuleId);
          if (rule) {
              setRuleName(rule.name);
              // Check if rule name matches an assessment item
              if (assessmentItemOptions.includes(rule.name)) {
                  setSelectedTargetItem(rule.name);
              } else {
                  setSelectedTargetItem('CUSTOM');
              }

              setScriptContent(rule.script || '# 请编写计算逻辑\n# 变量字典请查看左侧\n\nresult = 0\nreturn result');
          }
      } else {
          resetEditor();
      }
  }, [editingRuleId, displayRules, assessmentItemOptions]);

  const resetEditor = () => {
      setRuleName('');
      setSelectedTargetItem('');
      // Pure Python Syntax Default
      setScriptContent('# 示例：销售提成计算\n# 输入变量: sales_amt (销售额)\n\nif sales_amt > 100000:\n    return sales_amt * 0.05\nelse:\n    return 0');
      setTestOutput(null);
  };

  const handleTargetChange = (val: string) => {
      setSelectedTargetItem(val);
      if (val !== 'CUSTOM') {
          setRuleName(val); // Auto-bind name
      }
  };

  // --- Helper Data ---
  const variableOptions = useMemo(() => {
      // 1. Standard Metrics (Strictly Filter out L2_CONFIG types)
      const metricVars = metrics
          .filter(m => m.sourceType !== MetricSource.L2_CONFIG) 
          .map(m => ({ 
              id: m.id, 
              name: m.name, 
              type: 'METRIC', 
              desc: m.sourceType 
          }));

      // 2. System Configs (L2 Layer) - Split into CONFIG, COMMISSION, SCORE
      const configVars = systemConfigs
          .filter(c => ['parameter', 'target', 'score', 'commission'].includes(c.type))
          .map(c => {
              let typeLabel = 'CONFIG';
              let descLabel = '配置值';
              let name = c.metricId;
              
              if (c.type === 'parameter') {
                  descLabel = '全局参数';
                  name = c.extraParams?.configName || c.metricId;
                  typeLabel = 'CONFIG';
              } else if (c.type === 'target') {
                  descLabel = '目标设定';
                  const linkedMetric = metrics.find(m => m.id === c.metricId.replace('target_', ''));
                  name = linkedMetric ? `目标-${linkedMetric.name}` : c.metricId;
                  typeLabel = 'CONFIG';
              } else if (c.type === 'commission') {
                  descLabel = '提成配置';
                  name = c.extraParams?.configName || c.metricId;
                  typeLabel = 'COMMISSION';
              } else if (c.type === 'score') {
                  descLabel = '评分结果';
                  name = c.extraParams?.configName || c.metricId;
                  typeLabel = 'SCORE';
              }

              return { 
                  id: c.metricId, 
                  name: name, 
                  type: typeLabel, 
                  desc: descLabel 
              };
          });

      // 3. Activity Fields (Dynamic Columns)
      const activityVars = activityDefs.flatMap(act => 
          (act.columns || []).map(col => ({
              id: col.key,
              name: col.label,
              type: 'ACTIVITY',
              desc: `活动: ${act.name}`
          }))
      );

      const allVars = [...metricVars, ...configVars, ...activityVars];

      // Deduplicate by ID
      const unique = new Map();
      allVars.forEach(v => {
          if (!unique.has(v.id)) {
              unique.set(v.id, v);
          }
      });
      return Array.from(unique.values());
  }, [metrics, systemConfigs, activityDefs]);

  // Filter Variables
  const filteredVariables = useMemo(() => {
      let result = variableOptions;

      // Filter by Type
      if (activeFilter !== 'ALL') {
          result = result.filter(v => v.type === activeFilter);
      }

      // Filter by Search
      if (varSearch) {
          const lowerSearch = varSearch.toLowerCase();
          result = result.filter(v => 
              v.id.toLowerCase().includes(lowerSearch) || 
              v.name.toLowerCase().includes(lowerSearch)
          );
      }
      return result.sort((a, b) => a.type.localeCompare(b.type)); 
  }, [variableOptions, varSearch, activeFilter]);

  const mathTemplates = [
      {
          name: "线性计算 (y = ax + b)",
          desc: "基础乘法与加法",
          code: `# 线性计算公式\n# result = 基数 * 系数 + 调整值\nreturn sales_amt * 0.05 + 500`
      },
      {
          name: "阶梯跳点 (Tiered)",
          desc: "不同区间不同系数",
          code: `# 阶梯逻辑\nif sales_amt > 200000:\n    return sales_amt * 0.10\nelif sales_amt > 100000:\n    return sales_amt * 0.05\nelse:\n    return 0`
      },
      {
          name: "达成率封顶 (Cap)",
          desc: "限制最高输出值",
          code: `# 达成率计算 (含封顶)\nratio = sales_amt / target_sales\n# 限制最高 1.2 倍\nfinal_ratio = min(ratio, 1.2)\nreturn final_ratio * 100`
      },
      {
          name: "保底逻辑 (Floor)",
          desc: "最低输出为0",
          code: `# 保底计算 (防止负数扣款)\nbonus = (profit - 5000) * 0.2\nreturn max(0, bonus)`
      },
      {
          name: "复杂提成 (Complex Commission)",
          desc: "含达成率、扣罚、阶梯判断",
          code: `# 1. 基础计算\nif price_tax >= price_low:\n    base_commission = num * field_xvft\nelse:\n    base_commission = 0\n\n# 2. 达成指标计算\ntask_achieved = num / field_gpig\n# 加上除以0保护\ntask_rate = task_achieved / goods_num if goods_num != 0 else 0\n\n# 3. 扣罚标准与前置提成\ndeduction = goods_num * field_gpig * field_xvft * 0.5\nA_commission = base_commission - (deduction * 0.87)\n\n# 4. 阶梯逻辑判定\nfinal_commission = 0\n\nif task_rate >= 0.6:\n    effective_rate = min(task_rate, 1.0)\n    final_commission = A_commission * effective_rate\nelif 0.5 <= task_rate < 0.6:\n    # 执行扣罚\n    final_commission = -abs(deduction)\nelse:\n    # 达成率 < 50%\n    if sales_group == "省外1-3组":\n        final_commission = 0\n    else:\n        # 标准/商业组：执行扣罚\n        penalty_amount = A_commission * (1 - task_rate) * 0.5\n        final_commission = -abs(penalty_amount)\n\nreturn final_commission`
      }
  ];

  // --- Handlers ---

  const insertAtCursor = (text: string) => {
      const textarea = document.getElementById('code-editor') as HTMLTextAreaElement;
      if (textarea) {
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          const newText = scriptContent.substring(0, start) + text + scriptContent.substring(end);
          setScriptContent(newText);
          setTimeout(() => {
              textarea.focus();
              textarea.setSelectionRange(start + text.length, start + text.length);
          }, 0);
      }
  };

  /**
   * Enhanced Key Handler for Python Indentation
   * 1. Tab -> 4 Spaces
   * 2. Enter -> Maintain indentation + Add 4 spaces if line ends with ':'
   */
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget;
    const { selectionStart, selectionEnd, value } = textarea;

    if (e.key === 'Tab') {
      e.preventDefault();
      const spaces = '    ';
      const newValue = value.substring(0, selectionStart) + spaces + value.substring(selectionEnd);
      setScriptContent(newValue);
      // Move cursor after inserted spaces
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = selectionStart + 4;
      }, 0);
    } 
    
    else if (e.key === 'Enter') {
      e.preventDefault();
      
      const beforeCursor = value.substring(0, selectionStart);
      const afterCursor = value.substring(selectionEnd);
      
      // Find the start of the current line
      const lastLineStart = beforeCursor.lastIndexOf('\n') + 1;
      const currentLine = beforeCursor.substring(lastLineStart);
      
      // Calculate current indentation (leading spaces)
      const match = currentLine.match(/^(\s*)/);
      let indent = match ? match[1] : '';
      
      // Check for colon at end of stripped line (ignoring trailing whitespace)
      const trimmed = currentLine.trimEnd();
      if (trimmed.endsWith(':')) {
        indent += '    '; // Add extra level of indentation
      }
      
      const newValue = beforeCursor + '\n' + indent + afterCursor;
      setScriptContent(newValue);
      
      // Move cursor to end of new indentation
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = selectionStart + 1 + indent.length;
      }, 0);
    }
  };

  const handleTestRun = () => {
      try {
          const mockContext: any = {};
          variableOptions.forEach(v => mockContext[v.id] = 1000); 
          const safeCtx = { ...mockContext, Math: Math, console: { log: (msg:any) => setTestOutput(prev => (prev||'') + '\n> ' + msg) } };

          // Use the new Robust Transpiler
          const jsCode = transpilePythonToJs(scriptContent);
          
          setTestOutput(`> Transpiled JS (Internal Debug):\n${jsCode}\n----------------\n`);
          
          const func = new Function('ctx', `
              with(ctx) {
                  return (function() {
                      // Auto-injected helpers
                      const min = Math.min;
                      const max = Math.max;
                      const abs = Math.abs;
                      
                      ${jsCode}
                  })();
              }
          `);
          
          const result = func(safeCtx);
          setTestOutput(prev => (prev || '') + `✅ 单元测试执行成功\n(注意：这是使用模拟数据1000的测试结果)\nResult: ${result}`);
      } catch (e: any) {
          setTestOutput(prev => (prev || '') + `❌ 语法或逻辑错误: ${e.message}`);
      }
  };

  const handleSave = () => {
      if (!ruleName) return alert("请输入规则名称");
      
      const ruleId = editingRuleId || `r_script_${Date.now()}`;
      
      const scriptNode: LogicNode = {
          id: 'n_script',
          type: 'SCRIPT',
          name: 'Main Script',
          config: {}
      };

      const newRule: Rule = {
          id: ruleId,
          name: ruleName,
          weight: 100,
          script: scriptContent,
          nodes: [scriptNode] 
      };

      // ROBUST SAVE LOGIC
      setSchemes(prev => {
          // If no schemes exist, create a default one
          if (prev.length === 0) {
              return [{ id: 'default_scheme', name: 'Default Scheme', rules: [newRule] }];
          }

          return prev.map((s, index) => {
              // Always update the first scheme for this prototype
              if (index === 0) {
                  if (editingRuleId) {
                      // Edit existing
                      return { ...s, rules: s.rules.map(r => r.id === ruleId ? newRule : r) };
                  } else {
                      // Create new
                      return { ...s, rules: [...s.rules, newRule] };
                  }
              }
              return s;
          });
      });

      alert("规则已保存！");
      if (onNavigate) {
          onNavigate('rule_list');
      }
  };

  const getVarTypeStyle = (type: string) => {
      switch (type) {
          case 'METRIC': return 'bg-blue-100 text-blue-600';
          case 'CONFIG': return 'bg-gray-100 text-gray-600';
          case 'COMMISSION': return 'bg-green-100 text-green-600';
          case 'SCORE': return 'bg-amber-100 text-amber-600';
          case 'ACTIVITY': return 'bg-purple-100 text-purple-600';
          default: return 'bg-gray-100 text-gray-600';
      }
  };

  return (
      <div className="h-[calc(100vh-140px)] flex flex-col gap-6 animate-fade-in">
          
          {/* Header */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center flex-none">
              <div className="flex items-center gap-4">
                  {onNavigate && (
                      <button onClick={() => onNavigate('rule_list')} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition">
                          <ArrowLeft className="w-5 h-5" />
                      </button>
                  )}
                  <div className="bg-indigo-100 p-2 rounded-lg text-indigo-700">
                     <Terminal className="w-6 h-6" /> 
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                        规则脚本编辑器 (Python Mode)
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        为考核项编写计算逻辑。此处的 "Run" 仅为代码测试。请点击 "保存" 将规则应用到系统。
                    </p>
                  </div>
              </div>
              <div className="flex items-center gap-4">
                  <div className="flex flex-col items-end min-w-[240px]">
                      <label className="text-[10px] font-bold text-indigo-500 uppercase flex items-center gap-1 mb-1">
                          <Link className="w-3 h-3" /> 绑定考核项 (Binding)
                      </label>
                      <select 
                        value={selectedTargetItem} 
                        onChange={e => handleTargetChange(e.target.value)}
                        className="w-full text-sm font-bold border-b border-indigo-200 focus:border-indigo-600 outline-none py-1 bg-transparent text-right"
                      >
                          <option value="">-- 请选择关联考核项 --</option>
                          {assessmentItemOptions.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                          ))}
                          <option value="CUSTOM">-- 自定义 / 不绑定 --</option>
                      </select>
                  </div>

                  {selectedTargetItem === 'CUSTOM' && (
                      <input 
                        value={ruleName} 
                        onChange={e => setRuleName(e.target.value)} 
                        placeholder="输入规则名称"
                        className="border rounded px-3 py-1.5 text-sm w-40"
                      />
                  )}

                  <div className="h-8 w-px bg-gray-200 mx-2"></div>

                  <button 
                      onClick={handleSave}
                      className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition"
                  >
                      <Save className="w-4 h-4" /> 保存脚本
                  </button>
              </div>
          </div>

          <div className="flex-1 flex gap-6 overflow-hidden">
              
              {/* Left: Data Dictionary */}
              <div className="w-64 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden">
                  <div className="p-3 bg-gray-50 border-b border-gray-200 space-y-3">
                      <div className="flex justify-between items-center">
                          <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                              <Database className="w-3 h-3" /> 变量字典
                          </h3>
                          <span className="text-[10px] text-gray-400">{filteredVariables.length} items</span>
                      </div>
                      
                      {/* Search Input */}
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input 
                            value={varSearch}
                            onChange={(e) => setVarSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-indigo-500 transition"
                            placeholder="搜索变量..."
                        />
                      </div>

                      {/* Filter Dropdown - REPLACED TABS */}
                      <div className="relative">
                          <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                          <select
                              value={activeFilter}
                              onChange={(e) => setActiveFilter(e.target.value as any)}
                              className="w-full pl-8 pr-8 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-600 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition appearance-none cursor-pointer"
                          >
                              <option value="ALL">全部类型 (All Types)</option>
                              <option value="METRIC">基础指标 (Metrics)</option>
                              <option value="CONFIG">系统配置 (Configs)</option>
                              <option value="COMMISSION">提成配置 (Commissions)</option>
                              <option value="SCORE">评分结果 (Scores)</option>
                              <option value="ACTIVITY">活动数据 (Activities)</option>
                          </select>
                          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                          </div>
                      </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2 space-y-1">
                      {filteredVariables.length > 0 ? (
                        filteredVariables.map(v => (
                          <button 
                              key={v.id}
                              onClick={() => insertAtCursor(v.id)}
                              className="w-full text-left p-2 rounded hover:bg-indigo-50 group border border-transparent hover:border-indigo-100 transition"
                          >
                              <div className="flex justify-between items-center">
                                  <span className="font-mono text-xs font-bold text-indigo-700 truncate mr-2" title={v.id}>{v.id}</span>
                                  <span className={`text-[9px] px-1 rounded flex-shrink-0 ${getVarTypeStyle(v.type)}`}>{v.type}</span>
                              </div>
                              <div className="text-[10px] text-gray-500 truncate mt-0.5" title={v.name}>{v.name} ({v.desc})</div>
                          </button>
                      ))
                    ) : (
                        <div className="p-4 text-center text-xs text-gray-400 italic">
                            无匹配变量
                        </div>
                    )}
                  </div>
              </div>

              {/* Center: Code Editor */}
              <div className="flex-1 bg-[#1e1e1e] rounded-xl shadow-lg flex flex-col overflow-hidden border border-gray-700 relative">
                  <div className="bg-[#252526] p-2 flex items-center justify-between border-b border-gray-700">
                      <div className="flex items-center gap-4 px-2">
                          <span className="text-xs text-blue-400 font-mono flex items-center gap-1"><FileCode className="w-3 h-3"/> script.py</span>
                          <span className="text-[10px] text-gray-500">Python-like Syntax (Indentation Enabled)</span>
                      </div>
                      <button onClick={handleTestRun} className="flex items-center gap-1 px-3 py-1 bg-green-700 hover:bg-green-600 text-white text-xs font-bold rounded transition">
                          <PlayCircle className="w-3 h-3" /> Test Run
                      </button>
                  </div>
                  <div className="flex-1 relative">
                      <textarea
                          id="code-editor"
                          ref={textareaRef}
                          value={scriptContent}
                          onChange={e => setScriptContent(e.target.value)}
                          onKeyDown={handleEditorKeyDown}
                          className="absolute inset-0 w-full h-full bg-transparent text-[#d4d4d4] font-mono text-sm p-4 outline-none resize-none leading-relaxed selection:bg-blue-800"
                          spellCheck="false"
                      />
                  </div>
                  {testOutput && (
                      <div className="h-40 bg-black/60 border-t border-gray-700 p-3 font-mono text-xs text-green-300 overflow-y-auto whitespace-pre-wrap">
                          {testOutput}
                      </div>
                  )}
              </div>

              {/* Right: Math Templates */}
              <div className="w-72 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden">
                  <div className="p-3 bg-gray-50 border-b border-gray-200">
                      <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                          <Braces className="w-3 h-3" /> 数学逻辑模版
                      </h3>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                      {mathTemplates.map((tpl, idx) => (
                          <div 
                            key={idx} 
                            onClick={() => insertAtCursor(tpl.code)}
                            className="border border-gray-200 rounded-lg p-3 hover:border-indigo-400 hover:bg-indigo-50 transition cursor-pointer group"
                          >
                              <div className="flex justify-between items-center mb-1">
                                  <span className="text-sm font-bold text-gray-800 group-hover:text-indigo-700">{tpl.name}</span>
                                  <Plus className="w-4 h-4 text-indigo-400 opacity-0 group-hover:opacity-100 transition" />
                              </div>
                              <p className="text-xs text-gray-500 mb-2">{tpl.desc}</p>
                              <div className="bg-gray-100 p-2 rounded text-[10px] font-mono text-gray-600 overflow-hidden text-ellipsis whitespace-nowrap group-hover:bg-white group-hover:text-indigo-600">
                                  {tpl.code.split('\n')[0]}...
                              </div>
                          </div>
                      ))}
                  </div>

                  <div className="p-3 bg-blue-50 text-[10px] text-blue-600 border-t border-blue-100 flex gap-2 leading-tight">
                      <Info className="w-4 h-4 shrink-0" />
                      <div>
                        提示：支持缩进 (2或4空格)。<br/>
                        支持 100% 语法 (自动转为 1)。
                      </div>
                  </div>
              </div>

          </div>
      </div>
  );
};
