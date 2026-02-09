
import React, { useState, useMemo } from 'react';
import { Play, Download, Loader2, Filter, ArrowLeft, Settings2, Edit3, CheckSquare, Target as TargetIcon, Plus, Trash2, RefreshCw, User as UserIcon, X, Zap, ArrowRight, LayoutList, CheckCircle2, AlertCircle, Briefcase, Users, Link } from 'lucide-react';
import { runCalculationEngine } from '../services/calculationEngine';
import { MonthlyReport, CalculationTrace, ConfigItem, RoleType } from '../types';
import { useAppContext } from '../contexts/AppContext';

export const CalculationResultView: React.FC = () => {
  const { schemes, users, transactions, systemConfigs, metrics } = useAppContext();
  
  // --- Configuration State ---
  const [scopeType, setScopeType] = useState<'ALL' | 'DEPT' | 'ROLE'>('ALL');
  const [scopeValue, setScopeValue] = useState<string>(''); // Department Name or Role Name
  
  // --- Execution State ---
  const [step, setStep] = useState<'config' | 'results'>('config');
  const [calculating, setCalculating] = useState(false);
  const [results, setResults] = useState<MonthlyReport[]>([]);
  const [viewingTrace, setViewingTrace] = useState<CalculationTrace | null>(null);

  // --- Derived Data ---
  const departments = useMemo(() => Array.from(new Set(users.map(u => u.departmentId))), [users]);
  const roles = Object.values(RoleType);

  // Filter users based on selection
  const targetUsers = useMemo(() => {
      if (scopeType === 'ALL') return users;
      if (scopeType === 'DEPT') return users.filter(u => u.departmentId === scopeValue);
      if (scopeType === 'ROLE') return users.filter(u => u.role === scopeValue);
      return [];
  }, [users, scopeType, scopeValue]);

  // Derived: Find unique Assessment Items linked to these users
  const uniqueLinkedItems = useMemo(() => {
      const allItemNames = new Set<string>();
      targetUsers.forEach(u => {
          const items = systemConfigs.filter(c => 
              c.type === 'assessment_rule' && 
              c.status === 'approved' &&
              (c.userId === u.id || c.role === u.role)
          );
          items.forEach(i => allItemNames.add(i.extraParams?.itemName || 'Unknown'));
      });
      return Array.from(allItemNames);
  }, [targetUsers, systemConfigs]);

  // --- Handlers ---

  const handleBatchCalculation = async () => {
    if(targetUsers.length === 0) {
        alert("当前范围内没有员工，无法计算");
        return;
    }

    setCalculating(true);
    try {
      // Collect ALL rules from ALL schemes to create a "Rule Pool"
      const allRulesPool = schemes.flatMap(s => s.rules);

      // Use the '2023-10' period as standard for this prototype
      const reports = await runCalculationEngine(
        '2023-10', 
        allRulesPool, // Pass ALL rules
        targetUsers, 
        { transactions, configs: systemConfigs }, 
        (log) => console.log(log.message),
        metrics 
      ); 
      setResults(reports);
      setStep('results');
    } catch (e) {
      console.error(e);
      alert("计算引擎发生错误，请检查控制台");
    } finally {
      setCalculating(false);
    }
  };

  const renderConfigStep = () => (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
       
       <div className="text-center mb-8">
           <h2 className="text-2xl font-bold text-gray-900">执行绩效计算 (L5)</h2>
           <p className="text-gray-500 mt-2">计算引擎将根据人员关联的“考核项”自动匹配计算规则。</p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           
           {/* 1. Select Scope */}
           <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col">
               <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                   <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                       <Users className="w-6 h-6" />
                   </div>
                   <div>
                       <h3 className="font-bold text-gray-900">1. 圈定人员范围</h3>
                       <p className="text-xs text-gray-500">来源: L1 基础数据</p>
                   </div>
               </div>

               <div className="flex-1 space-y-4">
                   <div>
                       <label className="text-sm font-bold text-gray-700 mb-2 block">筛选维度</label>
                       <div className="flex bg-gray-100 p-1 rounded-lg">
                           <button onClick={() => { setScopeType('ALL'); setScopeValue(''); }} className={`flex-1 py-2 text-xs font-bold rounded-md transition ${scopeType === 'ALL' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}>全员</button>
                           <button onClick={() => { setScopeType('DEPT'); setScopeValue(departments[0] || ''); }} className={`flex-1 py-2 text-xs font-bold rounded-md transition ${scopeType === 'DEPT' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}>按部门</button>
                           <button onClick={() => { setScopeType('ROLE'); setScopeValue(roles[0] || ''); }} className={`flex-1 py-2 text-xs font-bold rounded-md transition ${scopeType === 'ROLE' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}>按岗位</button>
                       </div>
                   </div>

                   {scopeType === 'DEPT' && (
                       <div>
                           <label className="text-xs font-bold text-gray-500 mb-1 block">选择部门</label>
                           <select value={scopeValue} onChange={(e) => setScopeValue(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm">
                               {departments.map(d => <option key={d} value={d}>{d}</option>)}
                           </select>
                       </div>
                   )}

                   {scopeType === 'ROLE' && (
                       <div>
                           <label className="text-xs font-bold text-gray-500 mb-1 block">选择岗位</label>
                           <select value={scopeValue} onChange={(e) => setScopeValue(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm">
                               {roles.map(r => <option key={r} value={r}>{r}</option>)}
                           </select>
                       </div>
                   )}

                   <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 flex justify-between items-center">
                       <span className="text-xs text-blue-800 font-bold">预计计算人数</span>
                       <span className="text-lg font-bold text-blue-600">{targetUsers.length} 人</span>
                   </div>
               </div>
           </div>

           {/* 2. Configuration Insight (Auto-Detected) */}
           <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col">
               <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                   <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                       <Link className="w-6 h-6" />
                   </div>
                   <div>
                       <h3 className="font-bold text-gray-900">2. 关联考核项检测</h3>
                       <p className="text-xs text-gray-500">来源: L2 考核配置</p>
                   </div>
               </div>
               
               <div className="flex-1 overflow-y-auto max-h-[200px] custom-scrollbar">
                   {uniqueLinkedItems.length > 0 ? (
                       <div className="space-y-2">
                           <div className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">范围内员工包含的考核项:</div>
                           {uniqueLinkedItems.map(item => (
                               <div key={item} className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-lg text-sm text-indigo-700 font-medium">
                                   <Zap className="w-3 h-3 fill-current" /> {item}
                               </div>
                           ))}
                       </div>
                   ) : (
                       <div className="h-full flex flex-col items-center justify-center text-gray-400">
                           <AlertCircle className="w-8 h-8 mb-2 text-gray-300" />
                           <p className="text-xs text-center">当前选定范围内的人员<br/>暂无已配置的考核项。</p>
                       </div>
                   )}
               </div>
           </div>
       </div>

       {/* Action Area */}
       <div className="flex justify-center pt-6">
            <button 
                onClick={handleBatchCalculation}
                disabled={calculating || targetUsers.length === 0}
                className={`w-full md:w-1/3 py-4 rounded-xl text-white font-bold shadow-xl transition flex items-center justify-center gap-2 text-lg ${
                    calculating || targetUsers.length === 0 
                    ? 'bg-gray-300 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 transform hover:scale-105'
                }`}
            >
                {calculating ? <Loader2 className="w-6 h-6 animate-spin" /> : <Play className="w-6 h-6 fill-current" />}
                {calculating ? '引擎计算中...' : '开始计算任务'}
            </button>
       </div>
    </div>
  );

  const renderResultsStep = () => {
    const finalCount = results.filter(r => r.status === 'FINAL').length;
    const preliminaryCount = results.filter(r => r.status === 'PRELIMINARY').length;

    // Get unique column headers (Rules executed across all reports)
    const uniqueRuleNames = Array.from(new Set(results.flatMap(r => r.items.filter(i => i.trace).map(i => i.label))));

    return (
    <div className="space-y-6 animate-fade-in pb-20">
       {/* Header Card */}
       <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
             <button onClick={() => setStep('config')} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition" title="返回配置">
               <ArrowLeft className="w-5 h-5" />
             </button>
             <div>
                <h2 className="text-lg font-bold text-gray-900">计算结果报表</h2>
                <p className="text-xs text-gray-500">周期: 2023-10 | 人数: {results.length}</p>
             </div>
          </div>
          <div className="flex gap-4">
             <div className="flex gap-3">
                 <div className="px-3 py-1 bg-green-50 text-green-700 rounded-lg text-xs font-bold flex items-center gap-2 border border-green-100">
                    <CheckCircle2 className="w-4 h-4" /> 最终定稿: {finalCount}人
                 </div>
                 <div className="px-3 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold flex items-center gap-2 border border-amber-100">
                    <AlertCircle className="w-4 h-4" /> 待审批/初步: {preliminaryCount}人
                 </div>
             </div>
             <button className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 text-sm font-medium rounded-lg hover:bg-indigo-100 transition">
                <Download className="w-4 h-4" /> 导出数据
             </button>
          </div>
       </div>

       <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500">
                <tr>
                  <th className="px-6 py-3">姓名</th>
                  <th className="px-6 py-3">角色</th>
                  <th className="px-6 py-3">底薪</th>
                  {uniqueRuleNames.map(rName => (
                    <th key={rName} className="px-6 py-3 text-indigo-600 font-bold bg-indigo-50/30 whitespace-nowrap">{rName}</th>
                  ))}
                  <th className="px-6 py-3 text-right bg-gray-50 font-bold">总计</th>
                  <th className="px-6 py-3 text-center">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {results.map((r, i) => {
                  const baseSalary = r.items.find(it => it.label === '基本工资')?.value || 0;
                  const total = r.items.reduce((sum, it) => it.isDeduction ? sum - it.value : sum + it.value, 0);
                  const isPreliminary = r.status === 'PRELIMINARY';
                  
                  return (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{r.userName}</td>
                      <td className="px-6 py-4 text-xs text-gray-500">{r.role}</td>
                      <td className="px-6 py-4 font-mono text-gray-600">¥{baseSalary.toLocaleString()}</td>
                      {uniqueRuleNames.map(ruleName => {
                        const item = r.items.find(it => it.label === ruleName);
                        return (
                          <td key={ruleName} className="px-6 py-4">
                            {item ? (
                              <button onClick={() => item.trace && setViewingTrace(item.trace)} className="flex items-center gap-1 hover:bg-indigo-50 px-2 py-1 rounded transition text-indigo-600 font-medium group">
                                 ¥{item.value.toLocaleString(undefined, {maximumFractionDigits: 2})}
                                 <Zap className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                              </button>
                            ) : <span className="text-gray-300">-</span>}
                          </td>
                        );
                      })}
                      <td className="px-6 py-4 text-right font-bold bg-gray-50/50">
                         ¥{total.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                          {isPreliminary ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200 whitespace-nowrap">
                                  <AlertCircle className="w-3 h-3" /> 初步结果
                              </span>
                          ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200 whitespace-nowrap">
                                  <CheckCircle2 className="w-3 h-3" /> 最终结果
                              </span>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
       </div>
    </div>
    );
  };

  return (
    <div>
      {/* Traceability Modal (Node Chain Visualization) */}
      {viewingTrace && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <div className="flex items-center gap-3">
                 <div className="bg-indigo-100 p-2 rounded-lg">
                    <LayoutList className="w-5 h-5 text-indigo-600" />
                 </div>
                 <div>
                   <h3 className="font-bold text-gray-900">全链路计算溯源 (Traceability)</h3>
                   <p className="text-xs text-gray-500">规则: {viewingTrace.ruleName} | ID: {viewingTrace.ruleId}</p>
                 </div>
              </div>
              <button onClick={() => setViewingTrace(null)} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
            </div>
            
            <div className="p-8 overflow-x-auto bg-slate-50 flex-1">
               <div className="flex items-start gap-4 min-w-max">
                   {viewingTrace.steps.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 group">
                          <div className={`w-72 bg-white rounded-xl border-2 ${step.isError ? 'border-red-200' : 'border-gray-200 group-hover:border-indigo-300'} shadow-sm p-4 relative transition-all`}>
                             <div className="absolute top-0 left-0 w-full h-1.5 bg-gray-100 rounded-t-xl overflow-hidden">
                                <div className={`h-full ${step.nodeType === 'INPUT' ? 'bg-blue-500' : step.nodeType === 'OUTPUT' ? 'bg-green-500' : 'bg-indigo-500'}`}></div>
                             </div>
                             
                             {/* Node Header */}
                             <div className="flex justify-between items-start mb-3">
                                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${step.nodeType === 'INPUT' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>{step.nodeType}</span>
                                <span className="text-[10px] font-mono text-gray-400">Step {idx + 1}</span>
                             </div>
                             
                             <h4 className="font-bold text-sm text-gray-900 mb-2 truncate" title={step.nodeName}>{step.nodeName}</h4>
                             
                             {/* Logic Box */}
                             <div className="bg-gray-50 rounded-lg p-2.5 text-xs text-gray-600 mb-3 border border-gray-100 min-h-[50px] break-words">
                                {step.logicDescription}
                             </div>

                             {/* IO Footer */}
                             <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                                <div className="text-left">
                                    <span className="text-[9px] text-gray-400 block uppercase">In</span>
                                    <span className="font-mono text-xs text-gray-600">{typeof step.inputValue === 'number' ? step.inputValue.toLocaleString() : '-'}</span>
                                </div>
                                <ArrowRight className="w-3 h-3 text-gray-300" />
                                <div className="text-right">
                                    <span className="text-[9px] text-gray-400 block uppercase">Out</span>
                                    <span className="font-mono text-sm font-bold text-indigo-600">
                                        {typeof step.outputValue === 'number' ? step.outputValue.toLocaleString(undefined, {maximumFractionDigits: 2}) : step.outputValue}
                                    </span>
                                </div>
                             </div>
                          </div>
                          
                          {idx < viewingTrace.steps.length - 1 && (
                             <div className="mt-20 text-gray-300">
                                <ArrowRight className="w-6 h-6" />
                             </div>
                          )}
                      </div>
                   ))}
               </div>
            </div>
          </div>
        </div>
      )}

      {step === 'config' ? renderConfigStep() : renderResultsStep()}
    </div>
  );
};
