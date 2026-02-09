import React, { useState } from 'react';
import { MOCK_TARGETS, USERS } from '../constants';
import { Download, Upload, Search } from 'lucide-react';

export const TargetEntryView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Combine Users with their mock targets for display
  const gridData = USERS.map(user => {
    const userTargets = MOCK_TARGETS.filter(t => t.userId === user.id);
    const salesTarget = userTargets.find(t => t.metricId === 'sales_amt')?.targetValue || 0;
    const gpTarget = userTargets.find(t => t.metricId === 'gross_profit')?.targetValue || 0;
    
    return {
      ...user,
      salesTarget,
      gpTarget
    };
  }).filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="搜索员工或部门..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex gap-3">
             {/* Note: File Input mimics Excel Import without using prohibited react-dropzone */}
            <label className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 cursor-pointer transition">
              <Upload className="w-4 h-4" /> 导入 Excel
              <input type="file" className="hidden" accept=".xlsx,.csv" />
            </label>
            <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition">
              <Download className="w-4 h-4" /> 下载模板
            </button>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 font-medium text-gray-500 uppercase tracking-wider text-xs w-64">员工</th>
                <th className="px-6 py-3 font-medium text-gray-500 uppercase tracking-wider text-xs">角色</th>
                <th className="px-6 py-3 font-medium text-gray-500 uppercase tracking-wider text-xs w-48">销售目标 (元)</th>
                <th className="px-6 py-3 font-medium text-gray-500 uppercase tracking-wider text-xs w-48">毛利目标 (元)</th>
                <th className="px-6 py-3 font-medium text-gray-500 uppercase tracking-wider text-xs">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {gridData.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <img src={row.avatarUrl} alt="" className="w-8 h-8 rounded-full bg-gray-200" />
                      <div>
                        <div className="font-medium text-gray-900">{row.name}</div>
                        <div className="text-xs text-gray-500">{row.departmentId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{row.role}</td>
                  <td className="px-6 py-4">
                    <input 
                      type="number" 
                      defaultValue={row.salesTarget}
                      className="w-full px-3 py-1.5 border border-gray-200 rounded text-right focus:ring-2 focus:ring-indigo-500 outline-none" 
                    />
                  </td>
                  <td className="px-6 py-4">
                    <input 
                      type="number" 
                      defaultValue={row.gpTarget}
                      className="w-full px-3 py-1.5 border border-gray-200 rounded text-right focus:ring-2 focus:ring-indigo-500 outline-none" 
                    />
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      已确认
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};