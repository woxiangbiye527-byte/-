
import React, { useState, useRef, useEffect } from 'react';
import { Play, AlertTriangle, CheckCircle, Terminal, Loader2, Filter } from 'lucide-react';
import { runCalculationEngine } from '../services/calculationEngine';
import { CalculationLog } from '../types';
import { useAppContext } from '../contexts/AppContext';

export const CalculationConsole: React.FC = () => {
  const { schemes, users, transactions, systemConfigs, metrics } = useAppContext();
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<CalculationLog[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Derive legacy console variables from new context
  const rules = schemes[0]?.rules || [];
  const calculationScope = { department: 'Demo', role: 'All Users' };

  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [logs]);

  const handleRun = async () => {
    setIsRunning(true);
    setLogs([]);
    
    try {
      await runCalculationEngine(
        '2023-10', 
        rules, 
        users, // Pass users directly as targetUsers
        { transactions, configs: systemConfigs }, // Removed 'users' from data object to fix type error
        (log) => {
          setLogs(prev => [...prev, log]);
        },
        metrics // PASS DYNAMIC METRICS HERE
      );
    } catch (error) {
      setLogs(prev => [...prev, { timestamp: new Date().toISOString(), level: 'error', stage: '阶段 3 (最终报表)', message: '引擎严重故障。' }]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
      
      {/* Control Panel */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-4">执行控制</h2>
          
          <div className="mb-4 bg-indigo-50 border border-indigo-100 rounded-lg p-3">
             <h4 className="text-xs font-bold text-indigo-900 mb-1 flex items-center gap-1">
               <Filter className="w-3 h-3" /> 当前计算范围
             </h4>
             <p className="text-sm text-indigo-700">{calculationScope.department} / {calculationScope.role}</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">目标周期</label>
              <select className="w-full border-gray-300 border rounded-lg p-2.5 text-sm">
                <option value="2023-10">2023年10月</option>
                <option value="2023-09">2023年09月</option>
              </select>
            </div>
            
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
              <h4 className="text-sm font-bold text-blue-900 mb-2">引擎范围</h4>
              <ul className="text-xs text-blue-700 space-y-1 list-disc pl-4">
                <li>加载 SQL 聚合数据 (销售/毛利)</li>
                <li>验证底价规则 (A类商品)</li>
                <li>计算复杂公式 (超额毛利等)</li>
                <li>生成月度工资条数据</li>
              </ul>
            </div>

            <button 
              onClick={handleRun}
              disabled={isRunning}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg text-white font-medium transition shadow-lg ${
                isRunning 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30'
              }`}
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> 处理中...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" /> 开始计算
                </>
              )}
            </button>
          </div>
        </div>

        {/* Stats Summary (Post-Run) */}
        {!isRunning && logs.length > 0 && (
           <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm animate-fade-in">
             <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4">批处理汇总</h3>
             <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-green-50 rounded-lg">
                 <div className="text-2xl font-bold text-green-700">{logs.filter(l => l.level === 'success').length}</div>
                 <div className="text-xs text-green-600">成功事件</div>
               </div>
               <div className="p-3 bg-red-50 rounded-lg">
                 <div className="text-2xl font-bold text-red-700">{logs.filter(l => l.level === 'warning').length}</div>
                 <div className="text-xs text-red-600">警告/错误</div>
               </div>
             </div>
           </div>
        )}
      </div>

      {/* Terminal Output */}
      <div className="lg:col-span-2 bg-gray-900 rounded-xl shadow-lg flex flex-col overflow-hidden border border-gray-700">
        <div className="bg-gray-800 px-4 py-3 border-b border-gray-700 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-gray-400" />
          <span className="text-xs font-mono text-gray-400">engine_output.log</span>
        </div>
        
        <div className="flex-1 p-4 overflow-y-auto font-mono text-sm space-y-2 custom-scrollbar">
          {logs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-600">
              <Terminal className="w-12 h-12 mb-4 opacity-20" />
              <p>准备执行计算批处理。</p>
            </div>
          ) : (
            logs.map((log, idx) => (
              <div key={idx} className="flex gap-3 animate-slide-in">
                <span className="text-gray-500 shrink-0 select-none">[{log.timestamp.split('T')[1].split('.')[0]}]</span>
                <div className="flex-1 break-words">
                  <span className={`font-bold mr-2 ${
                    log.stage.includes('阶段 1') ? 'text-blue-400' :
                    log.stage.includes('阶段 2') ? 'text-purple-400' : 'text-emerald-400'
                  }`}>
                    [{log.stage}]
                  </span>
                  <span className={`${
                    log.level === 'error' ? 'text-red-400' :
                    log.level === 'warning' ? 'text-amber-300' :
                    log.level === 'success' ? 'text-green-400' : 'text-gray-300'
                  }`}>
                    {log.message}
                  </span>
                </div>
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>
      </div>

    </div>
  );
};
