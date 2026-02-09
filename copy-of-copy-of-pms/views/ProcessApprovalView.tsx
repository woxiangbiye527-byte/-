
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CheckSquare, CheckCircle2, XCircle, User as UserIcon, Calendar, Star, Clock, Hash, Award, GitMerge, Settings2, Plus, Trash2, Shield, User, FileText, CheckCircle, ChevronDown, ArrowRight, AlertCircle, Save, Briefcase, Building2, Users as UsersIcon, Globe, Search, Square, CheckSquare as CheckSquareIcon, Split, GitBranch, LayoutGrid, List as ListIcon, Maximize, ArrowLeft, ArrowRight as ArrowRightIcon, BarChart3, TrendingUp, MoreHorizontal, Zap, Target, Check, ChevronUp } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { ConfigItem, ProcessStep, ProcessStepType, RoleType, ProcessDefinition, ProcessStepCondition } from '../types';

interface ProcessApprovalViewProps {
    mode: 'TASKS' | 'DESIGN';
}

type ViewMode = 'LIST' | 'BATCH';

export const ProcessApprovalView: React.FC<ProcessApprovalViewProps> = ({ mode }) => {
  const { systemConfigs, setSystemConfigs, users, metrics, processDef, setProcessDef } = useAppContext();
  
  // --- DESIGNER STATE ---
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  
  // Executor Dropdown State
  const [isExecutorDropdownOpen, setIsExecutorDropdownOpen] = useState(false);
  const [executorSearch, setExecutorSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // --- TASK STATE ---
  const [viewMode, setViewMode] = useState<ViewMode>('LIST');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null); // For HUD
  const [scoreInputs, setScoreInputs] = useState<Record<string, number>>({});
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});

  // Close dropdown when clicking outside
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
              setIsExecutorDropdownOpen(false);
          }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter for pending score items
  const pendingScores = useMemo(() => systemConfigs.filter(c => c.type === 'score' && c.status === 'pending'), [systemConfigs]);
  const approvedScores = useMemo(() => systemConfigs.filter(c => c.type === 'score' && (c.status === 'approved' || c.status === 'rejected')), [systemConfigs]);
  
  // Derived lists for Process Config
  const departments = useMemo(() => Array.from(new Set(users.map(u => u.departmentId))), [users]);
  const roles = useMemo(() => Object.values(RoleType), []);

  // Filter users for batch selection
  const filteredUsers = useMemo(() => {
      return users.filter(u => 
          u.name.toLowerCase().includes(userSearchTerm.toLowerCase()) || 
          u.departmentId.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
          u.role.toLowerCase().includes(userSearchTerm.toLowerCase())
      );
  }, [users, userSearchTerm]);

  // --- EXECUTOR DATA PREPARATION ---
  
  // 1. Relative Roles
  const relativeOptions = [
      { id: 'MANAGER', name: '直属上级', desc: '申请人的直接汇报对象' },
      { id: 'SELF', name: '员工本人', desc: '自评环节使用' }
  ];

  // 2. Management Roles (Filtered - Exclude Base Staff)
  const managementRoleOptions = useMemo(() => {
      // Exclude BILLER and DEPT_ALL by default for "Approver" roles
      return Object.values(RoleType)
          .filter(r => r !== RoleType.BILLER && r !== RoleType.DEPT_ALL)
          .map(r => ({ id: r, name: r, desc: '特定管理岗位' }));
  }, []);

  // 3. User Options (Dynamic Filter)
  const userOptions = useMemo(() => {
      const search = executorSearch.toLowerCase().trim();
      
      return users.filter(u => {
          // If searching, show all matches
          if (search) {
              return u.name.toLowerCase().includes(search) || 
                     u.departmentId.toLowerCase().includes(search) ||
                     u.role.toLowerCase().includes(search);
          }
          // If NOT searching, ONLY show Managers (Superiors)
          // Hide BILLER, allow others
          return u.role !== RoleType.BILLER;
      });
  }, [users, executorSearch]);

  // Get Display Name for current selection
  const getExecutorDisplayName = (executorId: string) => {
      if (executorId === 'MANAGER') return '直属上级';
      if (executorId === 'SELF') return '员工本人';
      if (Object.values(RoleType).includes(executorId as RoleType)) return `${executorId} (岗位)`;
      const user = users.find(u => u.id === executorId);
      return user ? `${user.name} (${user.role})` : executorId;
  };

  // --- MOCK DATA FOR TARGET VS ACTUAL ---
  // In a real app, this would query the 'metrics' or 'reports' based on the user
  const getPerformanceContext = (userId: string) => {
      // Simulate different performance for demo
      const isHighPerformer = userId.charCodeAt(userId.length - 1) % 2 !== 0; 
      
      return [
          { 
              label: '月度销售额', 
              target: 1000000, 
              actual: isHighPerformer ? 1250000 : 850000, 
              unit: '元',
              desc: '核心KPI'
          },
          { 
              label: '毛利额', 
              target: 200000, 
              actual: isHighPerformer ? 210000 : 195000, 
              unit: '元',
              desc: '盈利指标'
          },
          {
              label: '有效拜访数',
              target: 40,
              actual: 38,
              unit: '次',
              desc: '过程指标'
          }
      ];
  };

  // --- TASK HANDLERS ---
  const handleScoreChange = (id: string, val: string) => {
      setScoreInputs(prev => ({ ...prev, [id]: Number(val) }));
  };

  const handleGradeChange = (id: string, grade: string) => {
      const mapping: Record<string, number> = { 'S': 100, 'A': 90, 'B': 80, 'C': 70, 'D': 60 };
      setScoreInputs(prev => ({ ...prev, [id]: mapping[grade] }));
      setGradeInputs(prev => ({ ...prev, [id]: grade }));
  };

  const handleApprove = (item: ConfigItem, silent = false) => {
      let score = scoreInputs[item.id];
      const isGrade = item.extraParams?.scoreType === 'GRADE';

      // 修复：数值型评分若未输入，默认为 0 (Keeping this fix)
      if (score === undefined && !isGrade) {
          score = 0;
      }

      if (score === undefined) {
          if(!silent) alert(isGrade ? "请选择评级等级" : "请输入有效的评分");
          return;
      }
      
      if (!isGrade && item.max && score > item.max) {
          if(!silent) alert(`评分不能超过满分 ${item.max}`);
          return;
      }

      const msg = isGrade ? `确认评级 ${gradeInputs[item.id] || 'S'} (分值:${score}) 并通过?` : `确认打分 ${score} 并通过审批?`;

      if(silent || window.confirm(msg)) {
          setSystemConfigs(prev => prev.map(c => 
              c.id === item.id ? { 
                  ...c, 
                  value: score, 
                  status: 'approved',
                  extraParams: { ...c.extraParams, grade: gradeInputs[item.id] } 
              } : c
          ));
          setScoreInputs(prev => { const next = {...prev}; delete next[item.id]; return next; });
          setGradeInputs(prev => { const next = {...prev}; delete next[item.id]; return next; });
          
          if (selectedTaskId === item.id) {
              setSelectedTaskId(null); // Close HUD
          }
      }
  };

  const handleBatchApprove = () => {
      const modifiedIds = Object.keys(scoreInputs);
      if (modifiedIds.length === 0) return alert("未检测到任何输入更改");
      
      if (window.confirm(`确认批量提交 ${modifiedIds.length} 条评分结果？`)) {
          pendingScores.forEach(item => {
              if (scoreInputs[item.id] !== undefined) {
                  handleApprove(item, true);
              }
          });
          alert("批量审批完成");
      }
  };

  const handleQuickFill = (grade: string) => {
      const mapping: Record<string, number> = { 'S': 100, 'A': 90, 'B': 80, 'C': 70, 'D': 60 };
      const score = mapping[grade];
      
      const newScores = { ...scoreInputs };
      const newGrades = { ...gradeInputs };
      
      pendingScores.forEach(item => {
          if (item.extraParams?.scoreType === 'GRADE') {
              newScores[item.id] = score;
              newGrades[item.id] = grade;
          }
      });
      
      setScoreInputs(newScores);
      setGradeInputs(newGrades);
  };

  const handleReject = (id: string) => {
      if(window.confirm("确定驳回此申请吗?")) {
          setSystemConfigs(prev => prev.map(c => 
              c.id === id ? { ...c, status: 'rejected' } : c
          ));
          if (selectedTaskId === id) setSelectedTaskId(null);
      }
  };

  // --- RENDERER: HUD SIDEBAR ---
  const renderHUD = () => {
      if (!selectedTaskId) return null;
      const item = pendingScores.find(i => i.id === selectedTaskId);
      if (!item) return null;

      const user = users.find(u => u.id === item.userId);
      const metric = metrics.find(m => m.id === item.metricId);
      const displayName = item.extraParams?.configName || metric?.name || '未知项目';
      const isGrade = item.extraParams?.scoreType === 'GRADE';
      
      const performanceData = getPerformanceContext(item.userId || '');

      return (
          <div className="fixed inset-y-0 right-0 w-[480px] bg-white shadow-2xl border-l border-gray-200 z-50 flex flex-col animate-slide-in-right">
              {/* Header */}
              <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
                  <div className="flex gap-4">
                      <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xl shadow-inner">
                          {user?.name.charAt(0)}
                      </div>
                      <div>
                          <h3 className="text-xl font-bold text-gray-900">{user?.name}</h3>
                          <p className="text-sm text-gray-500">{user?.departmentId} · {user?.role}</p>
                          <div className="mt-2 flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded">{displayName}</span>
                              <span className="text-xs text-gray-400">{item.period}</span>
                          </div>
                      </div>
                  </div>
                  <button onClick={() => setSelectedTaskId(null)} className="p-2 text-gray-400 hover:bg-gray-200 rounded-full transition"><XCircle className="w-6 h-6" /></button>
              </div>

              {/* Body: Action & Data */}
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                  
                  {/* 1. Action Area */}
                  <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100 shadow-sm">
                      <label className="text-sm font-bold text-gray-700 mb-3 block flex items-center gap-2">
                          <Star className="w-4 h-4 text-amber-500 fill-current" /> 
                          请打分 / 评级
                      </label>
                      
                      {isGrade ? (
                          <div className="flex gap-2">
                              {['S','A','B','C','D'].map(grade => (
                                  <button
                                      key={grade}
                                      onClick={() => handleGradeChange(item.id, grade)}
                                      className={`flex-1 py-3 rounded-lg font-bold text-sm border-2 transition-all ${gradeInputs[item.id] === grade ? 'bg-indigo-600 border-indigo-600 text-white shadow-md scale-105' : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300'}`}
                                  >
                                      {grade}
                                  </button>
                              ))}
                          </div>
                      ) : (
                          <div className="flex items-center gap-3">
                              <input 
                                  type="range" min="0" max={item.max || 100} 
                                  value={scoreInputs[item.id] || 0} 
                                  onChange={(e) => handleScoreChange(item.id, e.target.value)}
                                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                              />
                              <div className="w-20 relative">
                                  <input 
                                      type="number" 
                                      value={scoreInputs[item.id] !== undefined ? scoreInputs[item.id] : 0}
                                      onChange={(e) => handleScoreChange(item.id, e.target.value)}
                                      className="w-full pl-3 pr-8 py-2 border-2 border-indigo-100 rounded-lg text-lg font-bold text-indigo-700 outline-none focus:border-indigo-500"
                                  />
                                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">分</span>
                              </div>
                          </div>
                      )}
                  </div>

                  {/* 2. Target vs Actual (Simplified as requested) */}
                  <div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-4 flex items-center gap-2">
                          <Target className="w-4 h-4" /> 目标 vs 实际 (Performance Context)
                      </h4>
                      <div className="space-y-4">
                          {performanceData.map((data, idx) => {
                              const percentage = Math.min((data.actual / data.target) * 100, 100);
                              const isAchieved = data.actual >= data.target;
                              const barColor = isAchieved ? 'bg-green-500' : 'bg-amber-500';
                              const textColor = isAchieved ? 'text-green-700' : 'text-amber-700';

                              return (
                                  <div key={idx} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                                      <div className="flex justify-between items-start mb-2">
                                          <div>
                                              <div className="text-sm font-bold text-gray-800">{data.label}</div>
                                              <div className="text-[10px] text-gray-400">{data.desc}</div>
                                          </div>
                                          <div className={`text-right ${textColor}`}>
                                              <div className="text-lg font-bold font-mono">
                                                  {data.actual.toLocaleString()} <span className="text-xs font-normal text-gray-400">/ {data.target.toLocaleString()} {data.unit}</span>
                                              </div>
                                          </div>
                                      </div>
                                      
                                      {/* Progress Bar */}
                                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden mb-2">
                                          <div 
                                              className={`h-full rounded-full transition-all duration-1000 ease-out ${barColor}`} 
                                              style={{ width: `${percentage}%` }}
                                          ></div>
                                      </div>
                                      
                                      <div className="flex justify-between items-center text-xs">
                                          <span className="text-gray-400">达成率</span>
                                          <span className={`font-bold ${(data.actual / data.target) >= 1 ? 'text-green-600' : 'text-gray-600'}`}>
                                              {((data.actual / data.target) * 100).toFixed(1)}%
                                          </span>
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                  </div>

                  {/* 3. Helper Tip */}
                  <div className="bg-blue-50 p-4 rounded-lg flex gap-3 items-start">
                      <div className="mt-0.5"><AlertCircle className="w-4 h-4 text-blue-500" /></div>
                      <div>
                          <h5 className="text-xs font-bold text-blue-700 mb-1">评分参考</h5>
                          <p className="text-[10px] text-blue-600 leading-relaxed">
                              请依据上方客观数据进行打分。对于“S级”评分，建议达成率需超过120%。若业绩未达标，原则上评分不应超过 B 级。
                          </p>
                      </div>
                  </div>

              </div>

              {/* Footer Actions */}
              <div className="p-6 border-t border-gray-100 bg-white flex gap-3">
                  <button onClick={() => handleReject(item.id)} className="flex-1 py-3 text-red-600 bg-red-50 hover:bg-red-100 rounded-xl font-bold text-sm transition">
                      驳回
                  </button>
                  <button onClick={() => handleApprove(item)} className="flex-[2] py-3 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 transition flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-5 h-5" /> 确认提交
                  </button>
              </div>
          </div>
      );
  };

  // --- RENDERER: TASK VIEWS ---
  const renderTaskView = () => {
      // 1. Empty State
      if (pendingScores.length === 0) {
          return (
              <div className="bg-white p-12 rounded-xl border border-dashed border-gray-200 text-center text-gray-400 flex flex-col items-center">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                      <CheckSquare className="w-10 h-10 text-gray-300" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">太棒了！</h3>
                  <p className="mt-2">当前没有待处理的评分任务。</p>
              </div>
          );
      }

      // 3. Batch Mode
      if (viewMode === 'BATCH') {
          return (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
                  <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                          <h3 className="font-bold text-gray-700">批量评分表</h3>
                          <div className="text-xs bg-white px-2 py-1 rounded border text-gray-500">共 {pendingScores.length} 人</div>
                      </div>
                      <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">快速填充:</span>
                          {['S', 'A', 'B'].map(g => (
                              <button key={g} onClick={() => handleQuickFill(g)} className="px-2 py-1 bg-white border hover:border-indigo-300 text-xs font-bold rounded text-gray-600 transition">{g}</button>
                          ))}
                      </div>
                  </div>
                  <table className="w-full text-sm text-left">
                      <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                          <tr>
                              <th className="px-6 py-3 w-48">员工姓名</th>
                              <th className="px-6 py-3">评分项目</th>
                              <th className="px-6 py-3 w-64">评分 / 评级</th>
                              <th className="px-6 py-3 text-right">操作</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                          {pendingScores.map(item => {
                              const user = users.find(u => u.id === item.userId);
                              const isGrade = item.extraParams?.scoreType === 'GRADE';
                              return (
                                  <tr key={item.id} className="hover:bg-gray-50 group">
                                      <td className="px-6 py-3 font-medium text-gray-900">
                                          {user?.name}
                                          <div className="text-xs text-gray-400 font-normal">{user?.departmentId}</div>
                                      </td>
                                      <td className="px-6 py-3 text-gray-600">
                                          {item.extraParams?.configName || item.metricId}
                                      </td>
                                      <td className="px-6 py-3">
                                          {isGrade ? (
                                              <div className="flex gap-1">
                                                  {['S','A','B','C'].map(g => (
                                                      <button 
                                                          key={g} 
                                                          onClick={() => handleGradeChange(item.id, g)}
                                                          className={`w-8 h-8 rounded border text-xs font-bold transition ${gradeInputs[item.id] === g ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-200 text-gray-500 hover:border-indigo-300'}`}
                                                      >
                                                          {g}
                                                      </button>
                                                  ))}
                                              </div>
                                          ) : (
                                              <input 
                                                  type="number" 
                                                  // Default from '' to 0
                                                  value={scoreInputs[item.id] !== undefined ? scoreInputs[item.id] : ''}
                                                  onChange={e => handleScoreChange(item.id, e.target.value)}
                                                  className="w-24 border border-gray-300 rounded px-2 py-1.5 text-sm outline-none focus:border-indigo-500 font-mono"
                                                  placeholder={`Max ${item.max}`}
                                              />
                                          )}
                                      </td>
                                      <td className="px-6 py-3 text-right opacity-0 group-hover:opacity-100 transition">
                                          <button onClick={() => handleApprove(item, true)} className="text-indigo-600 hover:underline text-xs font-bold mr-3">提交</button>
                                          <button onClick={() => handleReject(item.id)} className="text-red-500 hover:underline text-xs">驳回</button>
                                      </td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
                  <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
                      <button onClick={handleBatchApprove} className="px-6 py-2 bg-indigo-600 text-white font-bold text-sm rounded-lg shadow-sm hover:bg-indigo-700 transition">
                          批量提交所有更改
                      </button>
                  </div>
              </div>
          );
      }

      // 4. List View (Default)
      return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
              {pendingScores.map(item => {
                  const user = users.find(u => u.id === item.userId);
                  const metric = metrics.find(m => m.id === item.metricId);
                  const displayName = item.extraParams?.configName || metric?.name || '未知项目';
                  const isGrade = item.extraParams?.scoreType === 'GRADE';
                  
                  return (
                      <div key={item.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden group hover:shadow-md transition">
                          <div className="absolute top-0 left-0 w-1 h-full bg-amber-400"></div>
                          <div className="flex justify-between items-start mb-4">
                              <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600">
                                      {user?.name.charAt(0)}
                                  </div>
                                  <div>
                                      <div className="font-bold text-gray-900">{user?.name}</div>
                                      <div className="text-xs text-gray-500">{user?.departmentId}</div>
                                  </div>
                              </div>
                              <div className="text-right">
                                  <div className="text-xs text-gray-400 flex items-center justify-end gap-1 mb-1">
                                      <Calendar className="w-3 h-3" /> {item.period}
                                  </div>
                                  <span className="bg-amber-50 text-amber-600 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-100">待评分</span>
                              </div>
                          </div>
                          
                          <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 mb-4 flex justify-between items-center">
                              <div>
                                  <div className="text-xs text-gray-500 mb-0.5">评分项目</div>
                                  <div className="font-bold text-gray-800 text-sm">{displayName}</div>
                              </div>
                              {isGrade ? (
                                  <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-bold"><Award className="w-3 h-3 inline mr-1"/>等级制</span>
                              ) : (
                                  <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold"><Hash className="w-3 h-3 inline mr-1"/>分值制</span>
                              )}
                          </div>

                          <div className="flex items-center gap-3">
                              {/* HUD Trigger Button */}
                              <button 
                                  onClick={() => setSelectedTaskId(item.id)}
                                  className="flex-1 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition flex items-center justify-center gap-2"
                              >
                                  <Settings2 className="w-4 h-4" /> 开始评分 (HUD)
                              </button>
                              
                              <button 
                                  onClick={() => handleReject(item.id)}
                                  className="px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg text-sm font-bold transition border border-transparent hover:border-red-100"
                              >
                                  驳回
                              </button>
                          </div>
                      </div>
                  );
              })}
          </div>
      );
  };

  // --- DESIGNER HANDLERS (UNCHANGED) ---
  const handleAddStep = () => {
      const newStep: ProcessStep = {
          id: `step_${Date.now()}`,
          name: '新节点',
          type: 'APPROVAL',
          executor: 'MANAGER',
          description: ''
      };
      setProcessDef(prev => ({
          ...prev,
          steps: [...prev.steps, newStep]
      }));
      setSelectedStepId(newStep.id);
  };

  const handleDeleteStep = (e: React.MouseEvent, stepId: string) => {
      e.preventDefault();
      e.stopPropagation(); 
      if (!window.confirm("确定删除此节点吗？")) return;
      setProcessDef(prev => ({
          ...prev,
          steps: prev.steps.filter(s => s.id !== stepId)
      }));
      if (selectedStepId === stepId) setSelectedStepId(null);
  };

  const handleUpdateStep = (stepId: string, field: keyof ProcessStep, value: any) => {
      setProcessDef(prev => ({
          ...prev,
          steps: prev.steps.map(s => s.id === stepId ? { ...s, [field]: value } : s)
      }));
      // Close dropdown if executor is selected
      if(field === 'executor') setIsExecutorDropdownOpen(false);
  };

  const handleUpdateStepCondition = (stepId: string, field: keyof ProcessStepCondition, value: any) => {
      setProcessDef(prev => ({
          ...prev,
          steps: prev.steps.map(s => {
              if (s.id !== stepId) return s;
              const newCondition = { ...s.condition, [field]: value } as ProcessStepCondition;
              if (!s.condition) {
                  return { ...s, condition: { metricId: '', operator: '<', value: 0, ...{ [field]: value } } };
              }
              return { ...s, condition: newCondition };
          })
      }));
  };

  const handleToggleCondition = (stepId: string, enable: boolean) => {
      setProcessDef(prev => ({
          ...prev,
          steps: prev.steps.map(s => {
              if (s.id !== stepId) return s;
              if (enable) {
                  return { ...s, condition: { metricId: 'score_leadership', operator: '<', value: 60 } };
              } else {
                  const { condition, ...rest } = s;
                  return rest;
              }
          })
      }));
  };
  
  const handleUpdateProcess = (field: keyof ProcessDefinition, value: any) => {
      setProcessDef(prev => ({ ...prev, [field]: value }));
  };

  const handleUpdateTargetConfig = (type: 'GLOBAL' | 'ROLE' | 'DEPT' | 'USER', ids?: string[], name?: string) => {
      setProcessDef(prev => ({
          ...prev,
          targetConfig: { type, targetIds: ids, targetName: name }
      }));
  };

  const handleToggleTargetUser = (userId: string) => {
      const currentIds = (processDef.targetConfig?.targetIds || []) as string[];
      let newIds: string[];
      if (currentIds.includes(userId)) {
          newIds = currentIds.filter(id => id !== userId);
      } else {
          newIds = [...currentIds, userId];
      }
      const names = newIds.map(id => users.find(u => u.id === id)?.name).filter((n): n is string => !!n);
      let newName = '未指定';
      if (names.length > 0) {
          newName = names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} 等 ${names.length} 人`;
      }
      handleUpdateTargetConfig('USER', newIds, newName);
  };

  const handleSelectAllFilteredUsers = () => {
      const currentIds = (processDef.targetConfig?.targetIds || []) as string[];
      const newIds = new Set(currentIds);
      filteredUsers.forEach(u => newIds.add(u.id));
      const idsArray = Array.from(newIds);
      const names = idsArray.map(id => users.find(u => u.id === id)?.name).filter((n): n is string => !!n);
      const newName = names.length <= 3 ? names.join(', ') : `${names.slice(0, 3).join(', ')} 等 ${names.length} 人`;
      handleUpdateTargetConfig('USER', idsArray, newName);
  };

  const handleClearTargetUsers = () => {
      handleUpdateTargetConfig('USER', [], '未指定');
  };
  
  const handleSaveProcess = () => {
      window.alert("流程配置已保存成功！");
  };

  const getStepIcon = (type: ProcessStepType) => {
      switch(type) {
          case 'TARGET_SETTING': return <FileText className="w-4 h-4" />;
          case 'APPROVAL': return <Shield className="w-4 h-4" />;
          case 'EVALUATION': return <Star className="w-4 h-4" />;
          case 'MULTI_EVALUATION': return <UsersIcon className="w-4 h-4" />;
          case 'RESULT_REVIEW': return <CheckSquareIcon className="w-4 h-4" />;
          case 'CONFIRM': return <CheckCircle className="w-4 h-4" />;
          case 'HR_REVIEW': return <Briefcase className="w-4 h-4" />;
          default: return <Settings2 className="w-4 h-4" />;
      }
  };

  const getStepLabel = (type: ProcessStepType) => {
      const map: Record<string, string> = {
          'TARGET_SETTING': '指标制定',
          'APPROVAL': '审批',
          'EVALUATION': '评估',
          'MULTI_EVALUATION': '多人评估',
          'RESULT_REVIEW': '结果审核',
          'CONFIRM': '结果确认',
          'HR_REVIEW': 'HR审核' 
      };
      return map[type] || type;
  };

  // --- RENDER DESIGNER (Split View) ---
  const renderDesigner = () => {
      const selectedStep = processDef.steps.find(s => s.id === selectedStepId);
      
      return (
      <div className="flex gap-6 h-[calc(100vh-180px)] animate-fade-in">
          
          {/* LEFT: Steps List */}
          <div className="w-96 flex flex-col bg-gray-50/50 rounded-xl border border-gray-200">
              <div className="p-4 border-b border-gray-200 bg-white rounded-t-xl" onClick={() => setSelectedStepId(null)}>
                  <h3 className="font-bold text-gray-800 flex items-center gap-2 cursor-pointer hover:text-indigo-600 transition">
                      <GitMerge className="w-5 h-5 text-indigo-600" />
                      流程编排
                  </h3>
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded border border-gray-100 cursor-pointer hover:border-indigo-200 transition">
                      <span className="font-bold">适用对象:</span>
                      <span className="text-indigo-600 font-bold truncate">
                          {processDef.targetConfig?.targetName || (processDef.targetConfig?.type === 'GLOBAL' ? '全员通用' : '未配置')}
                      </span>
                  </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar relative" onClick={() => setSelectedStepId(null)}>
                  <div className="absolute left-[27px] top-4 bottom-4 w-0.5 bg-gray-200 z-0"></div>
                  <div className="space-y-4 relative z-10">
                      {processDef.steps.length > 0 ? processDef.steps.map((step, index) => {
                          const isSelected = selectedStepId === step.id;
                          const hasCondition = !!step.condition;
                          return (
                              <div key={step.id} className="relative pl-8">
                                  <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white z-20 transition-all duration-300 
                                      ${isSelected ? 'border-indigo-500 shadow-[0_0_0_4px_rgba(99,102,241,0.2)] scale-110' : hasCondition ? 'border-amber-400' : 'border-gray-300'}`}>
                                      {hasCondition ? (
                                          <Split className={`w-3 h-3 ${isSelected ? 'text-indigo-500' : 'text-amber-500'}`} />
                                      ) : (
                                          <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-indigo-500' : 'bg-gray-300'}`}></div>
                                      )}
                                  </div>
                                  <div 
                                    onClick={(e) => { e.stopPropagation(); setSelectedStepId(step.id); }}
                                    className={`
                                        p-3 rounded-xl border transition-all duration-200 cursor-pointer flex justify-between items-center group relative
                                        ${isSelected 
                                            ? 'bg-white border-indigo-500 shadow-md translate-x-1' 
                                            : hasCondition
                                                ? 'bg-amber-50/30 border-amber-200 border-dashed hover:border-amber-300 hover:shadow-sm'
                                                : 'bg-white border-gray-200 hover:border-indigo-300 hover:shadow-sm'
                                        }
                                    `}
                                  >
                                      {hasCondition && (
                                          <div className="absolute -top-2 -right-2 bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0.5 rounded border border-amber-200 font-bold flex items-center gap-1 shadow-sm">
                                              <GitBranch className="w-3 h-3" /> 分支
                                          </div>
                                      )}
                                      <div>
                                          <div className={`text-sm font-bold ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>{step.name}</div>
                                          <div className="flex items-center gap-2 mt-1.5">
                                               <span className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border ${isSelected ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-gray-50 text-gray-500 border-gray-100'}`}>
                                                   {getStepIcon(step.type)} {getStepLabel(step.type)}
                                               </span>
                                               {hasCondition && (
                                                   <span className="text-[10px] text-amber-600 font-mono truncate max-w-[80px]">
                                                       {step.condition?.metricId} {step.condition?.operator} {step.condition?.value}
                                                   </span>
                                               )}
                                          </div>
                                      </div>
                                      <div 
                                          onClick={(e) => handleDeleteStep(e, step.id)}
                                          className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition border border-transparent hover:border-red-100 z-50 cursor-pointer"
                                      >
                                          <Trash2 className="w-4 h-4 pointer-events-none" />
                                      </div>
                                  </div>
                                  {index < processDef.steps.length - 1 && (
                                      <div className="absolute left-[3px] -bottom-5 flex justify-center w-6"><div className="w-0.5 h-2 bg-gray-200"></div></div>
                                  )}
                              </div>
                          );
                      }) : (
                          <div className="text-center py-8 text-gray-400 text-sm italic pl-8"><p>流程尚未编排</p></div>
                      )}
                      <div className="pl-8 pt-2">
                          <button onClick={(e) => { e.stopPropagation(); handleAddStep(); }} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-xs font-bold text-gray-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition flex items-center justify-center gap-2">
                              <Plus className="w-4 h-4" /> 新增步骤
                          </button>
                      </div>
                  </div>
              </div>
          </div>

          {/* RIGHT: Detail Configuration */}
          <div className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden">
              {selectedStep ? (
                  <>
                      <div className="px-8 py-5 border-b border-gray-100 bg-gray-50/30 flex justify-between items-center">
                          <div><h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">{selectedStep.name}</h2><p className="text-sm text-gray-500 mt-1">配置该节点的名称、类型、执行人及具体描述。</p></div>
                          <button onClick={() => setSelectedStepId(null)} className="text-xs text-indigo-600 hover:underline">返回全局设置</button>
                      </div>
                      <div className="p-8 space-y-8 flex-1 overflow-y-auto">
                          <section className="space-y-5">
                              <h4 className="text-sm font-bold text-gray-900 border-l-4 border-indigo-500 pl-3">节点属性</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">节点名称</label><input value={selectedStep.name} onChange={e => handleUpdateStep(selectedStep.id, 'name', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-gray-700"/></div>
                                  <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">业务类型</label><div className="relative"><select value={selectedStep.type} onChange={e => handleUpdateStep(selectedStep.id, 'type', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none bg-white font-medium text-gray-700"><option value="TARGET_SETTING">指标制定</option><option value="APPROVAL">审批</option><option value="EVALUATION">评估</option><option value="MULTI_EVALUATION">多人评估</option><option value="RESULT_REVIEW">结果审核</option><option value="CONFIRM">结果确认</option><option value="HR_REVIEW">HR审核</option></select></div></div>
                              </div>
                              <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">描述 / 指引</label><textarea value={selectedStep.description || ''} onChange={e => handleUpdateStep(selectedStep.id, 'description', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-24"/></div>
                          </section>
                          <hr className="border-gray-100" />
                          <section className="space-y-5">
                              <h4 className="text-sm font-bold text-gray-900 border-l-4 border-indigo-500 pl-3">执行人设置 (高级选择)</h4>
                              
                              <div className="relative" ref={dropdownRef}>
                                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">角色指定</label>
                                  
                                  {/* Custom Trigger */}
                                  <div 
                                      onClick={() => setIsExecutorDropdownOpen(!isExecutorDropdownOpen)}
                                      className="w-full border border-gray-300 rounded-lg p-2.5 pl-10 text-sm bg-white font-medium text-gray-700 cursor-pointer flex justify-between items-center hover:border-indigo-400 transition"
                                  >
                                      <span>{getExecutorDisplayName(selectedStep.executor)}</span>
                                      {isExecutorDropdownOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none mt-3" />
                                  </div>

                                  {/* Custom Searchable Dropdown Panel */}
                                  {isExecutorDropdownOpen && (
                                      <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden animate-fade-in-down max-h-80 flex flex-col">
                                          {/* Search Header */}
                                          <div className="p-3 border-b border-gray-100 bg-gray-50 sticky top-0 z-10">
                                              <div className="relative">
                                                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                                  <input 
                                                      autoFocus
                                                      value={executorSearch}
                                                      onChange={(e) => setExecutorSearch(e.target.value)}
                                                      placeholder="搜索人员、部门或岗位..."
                                                      className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-indigo-500 focus:bg-white transition"
                                                  />
                                              </div>
                                          </div>

                                          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                                              
                                              {/* 1. Relative Roles (Only show if no search or matches search) */}
                                              {!executorSearch && (
                                                  <>
                                                      <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">相对角色</div>
                                                      {relativeOptions.map(opt => (
                                                          <div 
                                                              key={opt.id}
                                                              onClick={() => handleUpdateStep(selectedStep.id, 'executor', opt.id)}
                                                              className={`flex justify-between items-center p-2 rounded cursor-pointer ${selectedStep.executor === opt.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50 text-gray-700'}`}
                                                          >
                                                              <div>
                                                                  <div className="text-sm font-bold">{opt.name}</div>
                                                                  <div className="text-[10px] text-gray-400">{opt.desc}</div>
                                                              </div>
                                                              {selectedStep.executor === opt.id && <Check className="w-4 h-4 text-indigo-600" />}
                                                          </div>
                                                      ))}
                                                      <div className="my-2 border-t border-gray-100"></div>
                                                  </>
                                              )}

                                              {/* 2. Management Roles */}
                                              {!executorSearch && (
                                                  <>
                                                      <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">管理岗位 (通用)</div>
                                                      {managementRoleOptions.map(opt => (
                                                          <div 
                                                              key={opt.id}
                                                              onClick={() => handleUpdateStep(selectedStep.id, 'executor', opt.id)}
                                                              className={`flex justify-between items-center p-2 rounded cursor-pointer ${selectedStep.executor === opt.id ? 'bg-purple-50 text-purple-700' : 'hover:bg-gray-50 text-gray-700'}`}
                                                          >
                                                              <div>
                                                                  <div className="text-sm font-bold">{opt.name}</div>
                                                                  <div className="text-[10px] text-gray-400">{opt.desc}</div>
                                                              </div>
                                                              {selectedStep.executor === opt.id && <Check className="w-4 h-4 text-purple-600" />}
                                                          </div>
                                                      ))}
                                                      <div className="my-2 border-t border-gray-100"></div>
                                                  </>
                                              )}

                                              {/* 3. Specific Users */}
                                              <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex justify-between items-center">
                                                  <span>具体人员</span>
                                                  {executorSearch && <span className="text-indigo-500">{userOptions.length} 匹配</span>}
                                              </div>
                                              
                                              {userOptions.length > 0 ? (
                                                  userOptions.map(u => (
                                                      <div 
                                                          key={u.id}
                                                          onClick={() => handleUpdateStep(selectedStep.id, 'executor', u.id)}
                                                          className={`flex justify-between items-center p-2 rounded cursor-pointer ${selectedStep.executor === u.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-700'}`}
                                                      >
                                                          <div className="flex items-center gap-3">
                                                              <div className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold ${selectedStep.executor === u.id ? 'bg-blue-200 text-blue-800' : 'bg-gray-100 text-gray-500'}`}>
                                                                  {u.name.charAt(0)}
                                                              </div>
                                                              <div>
                                                                  <div className="text-sm font-bold">{u.name}</div>
                                                                  <div className="text-[10px] text-gray-400">{u.departmentId} · {u.role}</div>
                                                              </div>
                                                          </div>
                                                          {selectedStep.executor === u.id && <Check className="w-4 h-4 text-blue-600" />}
                                                      </div>
                                                  ))
                                              ) : (
                                                  <div className="p-4 text-center text-xs text-gray-400 italic">
                                                      {executorSearch ? '未找到匹配人员' : '无管理人员'}
                                                  </div>
                                              )}
                                          </div>
                                      </div>
                                  )}
                              </div>
                              <p className="text-[10px] text-gray-400 pl-1 mt-1">注：人员列表默认仅展示管理岗。如需指定基层员工，请在上方的搜索框中输入姓名查找。</p>
                          </section>
                          <hr className="border-gray-100" />
                          <section className="space-y-5">
                              <div className="flex justify-between items-center"><h4 className="text-sm font-bold text-gray-900 border-l-4 border-amber-500 pl-3">执行条件</h4><div className="flex items-center gap-2"><label className="text-xs font-bold text-gray-500">启用条件判断</label><div onClick={() => handleToggleCondition(selectedStep.id, !selectedStep.condition)} className={`w-10 h-5 rounded-full p-1 cursor-pointer transition-colors ${selectedStep.condition ? 'bg-amber-500' : 'bg-gray-300'}`}><div className={`w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform ${selectedStep.condition ? 'translate-x-5' : 'translate-x-0'}`}></div></div></div></div>
                              {selectedStep.condition ? (
                                  <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100 space-y-3">
                                      <p className="text-xs text-amber-700 flex items-center gap-1 mb-2"><Split className="w-3 h-3" /> 当满足以下条件时，流程才会进入此节点：</p>
                                      <div className="grid grid-cols-12 gap-2">
                                          <div className="col-span-5"><label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">变量 Key</label><input value={selectedStep.condition.metricId} onChange={e => handleUpdateStepCondition(selectedStep.id, 'metricId', e.target.value)} className="w-full border border-amber-200 rounded p-2 text-sm bg-white outline-none font-mono text-gray-700"/></div>
                                          <div className="col-span-3"><label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">比较符</label><select value={selectedStep.condition.operator} onChange={e => handleUpdateStepCondition(selectedStep.id, 'operator', e.target.value)} className="w-full border border-amber-200 rounded p-2 text-sm bg-white outline-none"><option value="<">&lt;</option><option value="<=">&le;</option><option value=">">&gt;</option><option value=">=">&ge;</option><option value="==">=</option><option value="!=">&ne;</option></select></div>
                                          <div className="col-span-4"><label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">阈值</label><input type="number" value={selectedStep.condition.value} onChange={e => handleUpdateStepCondition(selectedStep.id, 'value', e.target.value)} className="w-full border border-amber-200 rounded p-2 text-sm bg-white outline-none font-bold text-amber-700"/></div>
                                      </div>
                                  </div>
                              ) : (<div className="p-4 rounded-xl border border-dashed border-gray-200 text-center"><p className="text-xs text-gray-400">当前为必经节点 (无条件限制)</p></div>)}
                          </section>
                      </div>
                  </>
              ) : (
                  <>
                    <div className="px-8 py-5 border-b border-gray-100 bg-gray-50/30 flex justify-between items-center">
                          <div><h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">流程基础设置 (Global)</h2><p className="text-sm text-gray-500 mt-1">设置流程名称、描述及适用的目标对象。</p></div>
                          <div className="px-3 py-1 bg-white border border-gray-200 rounded text-xs font-mono text-gray-400">Global Config</div>
                      </div>
                      <div className="p-8 space-y-8 flex-1 overflow-y-auto">
                           <section className="space-y-5">
                              <h4 className="text-sm font-bold text-gray-900 border-l-4 border-indigo-500 pl-3">基础信息</h4>
                              <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">流程名称</label><input value={processDef.name} onChange={e => handleUpdateProcess('name', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-gray-700"/></div>
                              <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">流程说明</label><textarea value={processDef.description || ''} onChange={e => handleUpdateProcess('description', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none"/></div>
                           </section>
                           <hr className="border-gray-100" />
                           <section className="space-y-5">
                              <h4 className="text-sm font-bold text-gray-900 border-l-4 border-indigo-500 pl-3">适用对象设置</h4>
                              <div className="space-y-4">
                                  <label className="block text-xs font-bold text-gray-500 uppercase">选择适用范围</label>
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                      {['GLOBAL', 'DEPT', 'ROLE', 'USER'].map(t => (
                                          <button key={t} onClick={() => handleUpdateTargetConfig(t as any, (processDef.targetConfig?.targetIds || []) as string[])} className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-2 ${processDef.targetConfig?.type === t ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                                              {t === 'GLOBAL' && <Globe className="w-5 h-5" />}
                                              {t === 'DEPT' && <Building2 className="w-5 h-5" />}
                                              {t === 'ROLE' && <Briefcase className="w-5 h-5" />}
                                              {t === 'USER' && <UsersIcon className="w-5 h-5" />}
                                              <span className="text-xs font-bold">{{'GLOBAL':'全员通用','DEPT':'指定部门','ROLE':'指定岗位','USER':'指定人员'}[t]}</span>
                                          </button>
                                      ))}
                                  </div>
                              </div>
                              {processDef.targetConfig?.type === 'DEPT' && (<div className="animate-fade-in"><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">选择部门</label><select value={processDef.targetConfig.targetIds?.[0] || ''} onChange={e => handleUpdateTargetConfig('DEPT', [e.target.value], e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none bg-white"><option value="">-- 请选择 --</option>{departments.map(d => <option key={d} value={d}>{d}</option>)}</select></div>)}
                              {processDef.targetConfig?.type === 'ROLE' && (<div className="animate-fade-in"><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">选择岗位</label><select value={processDef.targetConfig.targetIds?.[0] || ''} onChange={e => handleUpdateTargetConfig('ROLE', [e.target.value], e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none bg-white"><option value="">-- 请选择 --</option>{roles.map(r => <option key={r} value={r}>{r}</option>)}</select></div>)}
                              {processDef.targetConfig?.type === 'USER' && (
                                  <div className="animate-fade-in space-y-3">
                                      <div className="flex items-center gap-2"><div className="relative flex-1"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" /><input value={userSearchTerm} onChange={e => setUserSearchTerm(e.target.value)} placeholder="搜索姓名..." className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm outline-none"/></div><button onClick={handleSelectAllFilteredUsers} className="px-3 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 rounded-lg">全选</button><button onClick={handleClearTargetUsers} className="px-3 py-2 text-xs font-bold text-gray-500 bg-gray-100 rounded-lg">清空</button></div>
                                      <div className="border border-gray-200 rounded-xl overflow-hidden h-60 flex flex-col">
                                          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                                              {filteredUsers.map(u => { const isSelected = processDef.targetConfig?.targetIds?.includes(u.id); return (<div key={u.id} onClick={() => handleToggleTargetUser(u.id)} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition select-none ${isSelected ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-gray-50 border border-transparent'}`}><div className={`text-indigo-600 ${isSelected ? 'opacity-100' : 'opacity-30'}`}>{isSelected ? <CheckSquareIcon className="w-5 h-5" /> : <Square className="w-5 h-5" />}</div><div><div className={`text-sm font-bold ${isSelected ? 'text-indigo-900' : 'text-gray-700'}`}>{u.name}</div><div className="text-xs text-gray-400">{u.departmentId} · {u.role}</div></div></div>); })}
                                          </div>
                                          <div className="p-3 bg-gray-50 border-t border-gray-200 flex justify-between items-center text-xs"><span className="text-gray-500">已选择: <strong className="text-indigo-600">{processDef.targetConfig?.targetIds?.length || 0}</strong> 人</span></div>
                                      </div>
                                  </div>
                              )}
                           </section>
                      </div>
                  </>
              )}
              <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end"><button onClick={handleSaveProcess} className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition flex items-center gap-2"><Save className="w-4 h-4" /> 保存所有配置</button></div>
          </div>
      </div>
      );
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
        {mode === 'TASKS' ? (
            <div className="space-y-6 relative">
                {/* --- HUD SIDEBAR --- */}
                {renderHUD()}

                {/* --- TASK HEADER (View Switcher) --- */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="bg-amber-100 p-2 rounded-lg text-amber-700">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">待办审批 (评分)</h2>
                            <p className="text-xs text-gray-500">待处理任务: <span className="font-bold text-amber-600">{pendingScores.length}</span></p>
                        </div>
                    </div>
                    
                    {/* View Switcher Controls */}
                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        <button 
                            onClick={() => setViewMode('LIST')}
                            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-md transition ${viewMode === 'LIST' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <LayoutGrid className="w-3 h-3" /> 列表视图
                        </button>
                        <button 
                            onClick={() => setViewMode('BATCH')}
                            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-md transition ${viewMode === 'BATCH' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <ListIcon className="w-3 h-3" /> 批量表格
                        </button>
                    </div>
                </div>

                {/* --- MAIN TASK CONTENT --- */}
                {renderTaskView()}

                {/* History Section (Only visible in List/Batch modes) */}
                <section className="mt-8">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="bg-gray-100 p-2 rounded-lg text-gray-600">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <h2 className="text-lg font-bold text-gray-900">审批历史</h2>
                    </div>
                    
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500">
                                <tr>
                                    <th className="px-6 py-3">申请人</th>
                                    <th className="px-6 py-3">项目名称</th>
                                    <th className="px-6 py-3">周期</th>
                                    <th className="px-6 py-3">得分/评级</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {approvedScores.map(item => {
                                        const user = users.find(u => u.id === item.userId);
                                        const metric = metrics.find(m => m.id === item.metricId);
                                        const displayName = item.extraParams?.configName || metric?.name || '未知';
                                        const isGrade = item.extraParams?.scoreType === 'GRADE';
                                        
                                        return (
                                        <tr key={item.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 font-medium text-gray-900">{user?.name}</td>
                                            <td className="px-6 py-4 text-gray-600">{displayName}</td>
                                            <td className="px-6 py-4 font-mono text-gray-500 text-xs">{item.period}</td>
                                            <td className="px-6 py-4">
                                                {item.status === 'approved' ? (
                                                    <span className="flex items-center gap-1 text-green-600 font-bold">
                                                        {isGrade ? (
                                                            <>
                                                                <span className="bg-purple-100 text-purple-700 px-1.5 rounded mr-1">
                                                                    {item.extraParams?.grade || 'N/A'}
                                                                </span> 
                                                                <span className="text-gray-400 font-normal text-xs">({item.value})</span>
                                                            </>
                                                        ) : (
                                                            <>{item.value} <span className="text-gray-400 font-normal">/ {item.max}</span></>
                                                        )}
                                                        <CheckCircle2 className="w-4 h-4 ml-1" />
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-red-500 font-bold">
                                                        已驳回 <XCircle className="w-4 h-4" />
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                        );
                                })}
                                {approvedScores.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-8 text-center text-gray-400">暂无历史记录</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        ) : (
            renderDesigner()
        )}
    </div>
  );
};
