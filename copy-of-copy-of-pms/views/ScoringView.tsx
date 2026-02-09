
import React from 'react';
import { Star, Check } from 'lucide-react';
import { RoleType } from '../types';

const EMPLOYEES_TO_SCORE = [
  { id: 1, name: "李四", role: RoleType.INNER_ADMIN, department: "商业一部", metric: "主管能力评分", maxScore: 10, currentScore: null },
  { id: 2, name: "王五", role: RoleType.BILLER, department: "商业一部", metric: "服务质量", maxScore: 100, currentScore: 92 },
  { id: 3, name: "陈六", role: RoleType.UNIT_HEAD, department: "区域A", metric: "团队领导力", maxScore: 10, currentScore: null }
];

export const ScoringView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-indigo-600 rounded-xl p-8 text-white shadow-lg">
         <h2 className="text-2xl font-bold mb-2">评分中心</h2>
         <p className="text-indigo-100 opacity-90">请完成2023年10月的待办人工评分。这些分数将直接影响“第二阶段”的计算逻辑。</p>
         
         <div className="flex gap-6 mt-6">
            <div className="text-center">
               <span className="block text-3xl font-bold">3</span>
               <span className="text-xs uppercase tracking-wide opacity-80">待处理</span>
            </div>
            <div className="text-center">
               <span className="block text-3xl font-bold">12</span>
               <span className="text-xs uppercase tracking-wide opacity-80">已完成</span>
            </div>
         </div>
      </div>

      <div className="space-y-4">
        {EMPLOYEES_TO_SCORE.map((emp) => (
          <div key={emp.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between group hover:border-indigo-300 transition-all">
             <div className="flex items-center gap-4">
               <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${emp.currentScore ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                 {emp.name.charAt(0)}
               </div>
               <div>
                 <h4 className="font-bold text-gray-900">{emp.name}</h4>
                 <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>{emp.role}</span>
                    <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                    <span>{emp.metric}</span>
                 </div>
               </div>
             </div>

             <div className="flex items-center gap-6">
               <div className="text-right">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">评分 (满分 {emp.maxScore})</label>
                  {emp.currentScore ? (
                    <div className="text-xl font-bold text-green-600 flex items-center justify-end gap-2">
                       {emp.currentScore} <Check className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-right font-medium focus:ring-2 focus:ring-indigo-500 outline-none" 
                        placeholder="0"
                        max={emp.maxScore}
                      />
                    </div>
                  )}
               </div>
               
               {!emp.currentScore && (
                 <button className="p-3 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-600 hover:text-white transition">
                    <Star className="w-5 h-5" />
                 </button>
               )}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};
