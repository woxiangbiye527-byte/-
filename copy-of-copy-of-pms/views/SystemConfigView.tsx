
import React, { useState, useMemo, useEffect } from 'react';
import { Target, Star, Calculator, Gift, Plus, Trash2, X, User as UserIcon, Calendar, Briefcase, Link as LinkIcon, CheckCircle2, Loader2, Send, Tag, Box, Settings, Columns, LayoutGrid, Save, FolderPlus, AlertCircle, Wand2, HelpCircle, Search, PackagePlus, FileText, Clock, Hash, Award, Coins, Percent, Variable, Building2, ListFilter } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { ConfigItem, RoleType, MetricSource, ProductType, ActivityDefinition, ActivityColumnDef } from '../types';
import { PRODUCTS } from '../constants'; 

interface SystemConfigViewProps {
  subTab: 'target' | 'score' | 'commission' | 'activity' | 'constant';
}

export const SystemConfigView: React.FC<SystemConfigViewProps> = ({ subTab }) => {
  const { systemConfigs, setSystemConfigs, metrics, users, activityDefs, setActivityDefs } = useAppContext();
  const [isAdding, setIsAdding] = useState(false);
  
  // --- Target Config State ---
  const [targetType, setTargetType] = useState<'USER' | 'ROLE'>('USER');
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedRole, setSelectedRole] = useState<RoleType | ''>('');
  const [selectedTargetDept, setSelectedTargetDept] = useState(''); 
  const [selectedIndicator, setSelectedIndicator] = useState('');
  const [targetValue, setTargetValue] = useState<number>(0);
  const [targetPeriod, setTargetPeriod] = useState('2023-10');

  // --- Score Application State ---
  const [scoreDept, setScoreDept] = useState('');
  const [scoreUser, setScoreUser] = useState('');
  const [scoreName, setScoreName] = useState('');
  const [scoreMax, setScoreMax] = useState<number>(100);
  const [scoreType, setScoreType] = useState<'NUMERIC' | 'GRADE'>('NUMERIC'); 
  const [processingIds, setProcessingIds] = useState<Record<string, boolean>>({});

  // --- Commission Config State ---
  const [commDimension, setCommDimension] = useState<'CATEGORY' | 'SKU'>('CATEGORY');
  const [commCategory, setCommCategory] = useState('');
  const [commSku, setCommSku] = useState('');
  const [commName, setCommName] = useState(''); 
  const [commValue, setCommValue] = useState<number>(0);
  const [commUnitType, setCommUnitType] = useState<'AMOUNT' | 'COEFFICIENT'>('COEFFICIENT');

  // --- Activity Config State ---
  const [selectedActivityId, setSelectedActivityId] = useState<string>('');
  const [isCreatingActivity, setIsCreatingActivity] = useState(false);
  const [editingActivity, setEditingActivity] = useState<boolean>(false);
  const [productSearch, setProductSearch] = useState('');
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [addProductMode, setAddProductMode] = useState<'SELECT' | 'CATEGORY' | 'CUSTOM'>('SELECT');
  const [customProdName, setCustomProdName] = useState('');
  const [customProdSku, setCustomProdSku] = useState('');
  const [selectedCategoryToAdd, setSelectedCategoryToAdd] = useState(''); // For Category Mode
  const [newActName, setNewActName] = useState('');
  const [newActStart, setNewActStart] = useState('');
  const [newActEnd, setNewActEnd] = useState('');
  const [newColLabel, setNewColLabel] = useState('');
  const [newColKey, setNewColKey] = useState('');
  const [newColType, setNewColType] = useState<'number' | 'string' | 'percent'>('number');

  // --- Constant Config State (NEW) ---
  const [constKey, setConstKey] = useState('');
  const [constName, setConstName] = useState('');
  const [constVal, setConstVal] = useState<number>(0);
  const [constDesc, setConstDesc] = useState('');

  const targetableMetrics = metrics.filter(m => m.sourceType === MetricSource.L1_SQL || m.sourceType === MetricSource.L3_DERIVED);
  const departments = useMemo(() => Array.from(new Set(users.map(u => u.departmentId))), [users]);
  const filteredScoreUsers = useMemo(() => users.filter(u => u.departmentId === scoreDept), [users, scoreDept]);

  // --- Derived Activity Data ---
  const activityRows = useMemo<{ type: 'SKU' | 'CATEGORY' | 'CUSTOM', id: string, name: string, sub?: string, realConfigId?: string }[]>(() => {
      const data = systemConfigs.filter(c => c.type === 'activity' && c.metricId === selectedActivityId);
      const rows: { type: 'SKU' | 'CATEGORY' | 'CUSTOM', id: string, name: string, sub?: string, realConfigId?: string }[] = [];
      
      // Categories
      const categories = new Set<string>(data.filter(c => c.productCategory).map(c => c.productCategory!));
      categories.forEach(cat => {
          const config = data.find(c => c.productCategory === cat);
          rows.push({ type: 'CATEGORY', id: cat, name: `${cat} 类产品`, sub: '产品类别', realConfigId: config?.id });
      });

      // SKUs
      const skus = new Set<string>(data.filter(c => c.productId).map(c => c.productId!));
      skus.forEach(sku => {
          const prod = PRODUCTS.find(p => p.sku === sku);
          const config = data.find(c => c.productId === sku);
          if (prod) {
              rows.push({ type: 'SKU', id: sku, name: prod.name, sub: sku, realConfigId: config?.id });
          } else {
              // Custom or not found in PRODUCTS
              const rawCustomName = config?.extraParams?._customName;
              const customName = typeof rawCustomName === 'string' ? rawCustomName : '自定义商品';
              rows.push({ type: 'CUSTOM', id: sku, name: customName, sub: sku, realConfigId: config?.id });
          }
      });
      
      return rows;
  }, [systemConfigs, selectedActivityId]);

  const availableToAdd = useMemo(() => PRODUCTS.filter(p => !activityRows.some(r => r.id === p.sku)), [activityRows]);

  useEffect(() => {
      if (activityDefs.length > 0 && !selectedActivityId) {
          setSelectedActivityId(activityDefs[0].id);
      }
  }, [activityDefs, selectedActivityId]);

  // Set default department when switching to Role type
  useEffect(() => {
      if (targetType === 'ROLE' && !selectedTargetDept && departments.length > 0) {
          setSelectedTargetDept(departments[0]);
      }
  }, [targetType, departments]);

  // --- DELETE HANDLER ---
  const handleDeleteConfig = (e: React.MouseEvent, id: string) => {
      e.preventDefault();
      e.stopPropagation(); 
      
      if(window.confirm('确定删除此配置吗？')) {
          setSystemConfigs(prev => prev.filter(c => c.id !== id));
      }
  };

  const handleDeleteActivity = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!selectedActivityId) return;
      if (window.confirm("确定删除当前选中的整个活动吗？该操作不可逆。")) {
          setActivityDefs(prev => prev.filter(a => a.id !== selectedActivityId));
          setSystemConfigs(prev => prev.filter(c => c.type !== 'activity' || c.metricId !== selectedActivityId));
          setSelectedActivityId('');
      }
  };

  const handleAddTargetConfig = () => {
      if ((targetType === 'USER' && !selectedUser) || (targetType === 'ROLE' && !selectedRole)) { alert("请选择考核对象"); return; }
      if (targetType === 'ROLE' && !selectedTargetDept) { alert("请选择所属部门"); return; }
      if (!selectedIndicator) { alert("请选择关联的指标"); return; }
      
      const targetMetricId = `target_${selectedIndicator}`;
      
      // Construct extraParams to hold department info for Roles
      const extraParams: Record<string, any> = {};
      if (targetType === 'ROLE' && selectedTargetDept) {
          extraParams.departmentId = selectedTargetDept;
      }

      const newItem: ConfigItem = { 
          id: `c_${Date.now()}`, 
          metricId: targetMetricId, 
          userId: targetType === 'USER' ? selectedUser : undefined, 
          role: targetType === 'ROLE' ? (selectedRole as RoleType) : undefined, 
          period: targetPeriod, 
          value: Number(targetValue), 
          type: 'target', 
          status: 'approved',
          extraParams: Object.keys(extraParams).length > 0 ? extraParams : undefined
      };
      
      setSystemConfigs(prev => [...prev, newItem]); 
      setIsAdding(false); 
      resetTargetForm();
  };

  const handleAddScoreConfig = () => {
      if (!scoreUser || !scoreName) { alert("请完善评分信息"); return; }
      const scoreMetricId = `score_def_${Date.now()}`;
      const newItem: ConfigItem = { id: `sc_${Date.now()}`, metricId: scoreMetricId, userId: scoreUser, period: targetPeriod, value: 0, max: scoreType === 'NUMERIC' ? Number(scoreMax) : 100, type: 'score', status: 'pending', extraParams: { configName: scoreName, scoreType: scoreType } };
      setSystemConfigs(prev => [...prev, newItem]); setIsAdding(false); resetScoreForm();
  };

  const handleAddCommissionConfig = () => {
      if ((commDimension === 'CATEGORY' && !commCategory) || (commDimension === 'SKU' && !commSku) || !commName) { alert("请完善配置信息"); return; }
      const metricId = `comm_param_${Date.now()}`; 
      const newItem: ConfigItem = { 
          id: `comm_${Date.now()}`, 
          metricId: metricId, 
          productCategory: commDimension === 'CATEGORY' ? commCategory : undefined, 
          productId: commDimension === 'SKU' ? commSku : undefined, 
          period: targetPeriod, 
          value: Number(commValue), 
          type: 'commission', 
          status: 'approved', 
          extraParams: { 
              configName: commName,
              unitType: commUnitType 
          } 
      };
      setSystemConfigs(prev => [...prev, newItem]); setIsAdding(false); resetCommissionForm();
  };

  const handleCreateActivity = () => {
      if (!newActName) { alert("请输入活动名称"); return; }
      const newId = `act_${Date.now()}`;
      const newActivity: ActivityDefinition = { id: newId, name: newActName, startDate: newActStart, endDate: newActEnd, columns: [], status: 'active' };
      setActivityDefs(prev => [...prev, newActivity]); setSelectedActivityId(newId); setIsCreatingActivity(false); setEditingActivity(true); setNewActName(''); setNewActStart(''); setNewActEnd('');
  };

  const generateRandomKey = () => { setNewColKey(`field_${Math.random().toString(36).substring(2, 6)}`); };

  const handleAddActivityColumn = () => {
      if (!newColLabel.trim() || !newColKey.trim()) return alert("请填写完整的列信息");
      
      setActivityDefs(prev => {
          // Find if key already exists in this activity to prevent duplicates
          const currentActivity = prev.find(a => a.id === selectedActivityId);
          if (currentActivity && currentActivity.columns.some(c => c.key === newColKey.trim())) {
              alert("Key 重复，请使用唯一的 Key");
              return prev; // Return previous state without changes
          }

          return prev.map(act => 
              act.id === selectedActivityId 
              ? { 
                  ...act, 
                  columns: [
                      ...(act.columns || []), 
                      { key: newColKey.trim(), label: newColLabel.trim(), type: newColType }
                  ] 
                } 
              : act
          );
      });
      
      setNewColLabel(''); 
      setNewColKey('');
  };

  const handleDeleteActivityColumn = (e: React.MouseEvent, activityId: string, key: string) => {
      e.preventDefault();
      e.stopPropagation();
      
      if(!window.confirm(`确定删除字段 "${key}" 吗？已录入的数据将保留但不再显示。`)) return;
      
      setActivityDefs(prev => prev.map(act => 
          act.id === activityId 
          ? { ...act, columns: (act.columns || []).filter(c => c.key !== key) }
          : act
      ));
  };

  const handleActivityDataChange = (rowType: 'SKU' | 'CATEGORY', rowId: string, colKey: string, val: string | number) => {
      // Find existing config
      const existingConfig = systemConfigs.find(c => 
          c.type === 'activity' && 
          c.metricId === selectedActivityId && 
          (rowType === 'SKU' ? c.productId === rowId : c.productCategory === rowId)
      );

      if (existingConfig) {
          const updatedParams = { ...existingConfig.extraParams, [colKey]: val };
          setSystemConfigs(prev => prev.map(c => c.id === existingConfig.id ? { ...c, extraParams: updatedParams } : c));
      } else {
          // Implicitly create if not exists (should rarely happen if added via list first)
          const newConfig: ConfigItem = { 
              id: `act_conf_${Date.now()}_${rowId}`, 
              metricId: selectedActivityId, 
              productId: rowType === 'SKU' ? rowId : undefined,
              productCategory: rowType === 'CATEGORY' ? rowId : undefined,
              period: targetPeriod, 
              value: 0, 
              type: 'activity', 
              status: 'approved', 
              extraParams: { [colKey]: val } 
          };
          setSystemConfigs(prev => [...prev, newConfig]);
      }
  };

  const handleAddProduct = (sku: string, isCustom = false, customName = '') => {
      // Check if already exists
      if (systemConfigs.some(c => c.type === 'activity' && c.metricId === selectedActivityId && c.productId === sku)) return;

      const newConfig: ConfigItem = { 
          id: `act_conf_${Date.now()}_${sku}`, 
          metricId: selectedActivityId, 
          productId: sku, 
          period: targetPeriod, 
          value: 0, 
          type: 'activity', 
          status: 'approved', 
          extraParams: isCustom ? { _isCustom: true, _customName: customName } : {} 
      };
      setSystemConfigs(prev => [...prev, newConfig]);
      if(isCustom) { setShowAddProductModal(false); setCustomProdName(''); setCustomProdSku(''); }
  };

  const handleAddCategory = () => {
      if(!selectedCategoryToAdd) return alert("请选择类别");
      // Check if exists
      if (systemConfigs.some(c => c.type === 'activity' && c.metricId === selectedActivityId && c.productCategory === selectedCategoryToAdd)) return;

      const newConfig: ConfigItem = {
          id: `act_conf_cat_${Date.now()}_${selectedCategoryToAdd}`,
          metricId: selectedActivityId,
          productCategory: selectedCategoryToAdd,
          period: targetPeriod,
          value: 0,
          type: 'activity',
          status: 'approved',
          extraParams: {}
      };
      setSystemConfigs(prev => [...prev, newConfig]);
      setShowAddProductModal(false);
      setSelectedCategoryToAdd('');
  };

  const handleCreateCustomProduct = () => { if(!customProdName || !customProdSku) return alert("请填写商品信息"); handleAddProduct(customProdSku, true, customProdName); };

  const handleAddConstantConfig = () => {
      if (!constKey || !constName) { alert("请填写参数Key和显示名称"); return; }
      if (systemConfigs.some(c => c.metricId === constKey)) { alert("参数Key已存在，请使用唯一的标识符"); return; }
      
      const newItem: ConfigItem = {
          id: `gc_${Date.now()}`,
          metricId: constKey,
          type: 'parameter',
          value: Number(constVal),
          period: 'GLOBAL',
          status: 'approved',
          extraParams: {
              configName: constName,
              description: constDesc
          }
      };
      setSystemConfigs(prev => [...prev, newItem]);
      setIsAdding(false);
      resetConstantForm();
  };

  const resetTargetForm = () => { setSelectedUser(''); setSelectedRole(''); setSelectedTargetDept(''); setSelectedIndicator(''); setTargetValue(0); };
  const resetScoreForm = () => { setScoreDept(''); setScoreUser(''); setScoreName(''); setScoreMax(100); setScoreType('NUMERIC'); };
  const resetCommissionForm = () => { setCommCategory(''); setCommSku(''); setCommName(''); setCommValue(0); setCommUnitType('COEFFICIENT'); };
  const resetConstantForm = () => { setConstKey(''); setConstName(''); setConstVal(0); setConstDesc(''); };

  // --- Render Sections ---

  const renderTargetConfig = () => {
    const targetConfigs = systemConfigs.filter(c => c.type === 'target');
    const roles = Object.values(RoleType);
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
            <div><h3 className="text-lg font-bold text-gray-900">考核目标设定</h3><p className="text-xs text-gray-500">配置各岗位或个人的考核指标目标值。</p></div>
            <button onClick={() => setIsAdding(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm"><Plus className="w-4 h-4" /> 添加目标</button>
        </div>
        
        {isAdding && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg text-gray-900">新建目标配置</h3><button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button></div>
                    <div className="p-6 space-y-4">
                        <div><label className="text-xs font-bold text-gray-500 mb-2 block">目标类型</label><div className="flex bg-gray-100 p-1 rounded-lg"><button onClick={() => setTargetType('USER')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${targetType === 'USER' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>个人目标</button><button onClick={() => setTargetType('ROLE')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${targetType === 'ROLE' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>部门岗位目标</button></div></div>
                        
                        {targetType === 'USER' ? (
                            <div>
                                <label className="text-xs font-bold text-gray-500 mb-1 block">选择员工</label>
                                <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                                    <option value="">-- 请选择 --</option>
                                    {users.map(u => <option key={u.id} value={u.id}>{u.name} - {u.role}</option>)}
                                </select>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs font-bold text-gray-500 mb-1 block">所属部门</label>
                                    <select value={selectedTargetDept} onChange={e => setSelectedTargetDept(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50">
                                        {/* REMOVED: All Company Universal option */}
                                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                    <p className="text-[10px] text-gray-400 mt-1">明确该目标适用的部门，部门岗位目标必须指定部门。</p>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-gray-500 mb-1 block">选择岗位</label>
                                    <select value={selectedRole} onChange={e => setSelectedRole(e.target.value as RoleType)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                                        <option value="">-- 请选择 --</option>
                                        {/* Included RoleType.DEPT_ALL implicitly via Object.values */}
                                        {roles.map(r => <option key={r} value={r}>{r === RoleType.DEPT_ALL ? '★ 部门通用 (所有岗位)' : r}</option>)}
                                    </select>
                                </div>
                            </div>
                        )}
                        
                        <div><label className="text-xs font-bold text-gray-500 mb-1 block">关联指标</label><select value={selectedIndicator} onChange={e => setSelectedIndicator(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"><option value="">-- 请选择考核指标 --</option>{targetableMetrics.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                        <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 mb-1 block">目标数值</label><input type="number" value={targetValue} onChange={e => setTargetValue(Number(e.target.value))} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono" /></div><div><label className="text-xs font-bold text-gray-500 mb-1 block">考核周期</label><input value={targetPeriod} onChange={e => setTargetPeriod(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-gray-50 font-mono" /></div></div>
                    </div>
                    <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3"><button onClick={() => setIsAdding(false)} className="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button><button onClick={handleAddTargetConfig} className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">保存配置</button></div>
                </div>
            </div>
        )}

        {targetConfigs.length > 0 ? (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {targetConfigs.map(config => {
                    const user = users.find(u => u.id === config.userId);
                    const sourceMetricId = config.metricId.replace('target_', '');
                    const sourceMetric = metrics.find(m => m.id === sourceMetricId);
                    
                    const isRole = !!config.role;
                    const dept = config.extraParams?.departmentId;
                    const isDeptAll = config.role === RoleType.DEPT_ALL;

                    return (
                        <div key={config.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition group relative flex flex-col justify-between">
                             <div className={`absolute top-0 right-0 px-2 py-1 rounded-bl-lg text-[10px] font-bold pointer-events-none ${isRole ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>{isRole ? '部门岗位目标' : '个人目标'}</div>
                             
                             <div>
                                <div className="flex items-center gap-3 mb-3 mt-1">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${isRole ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'}`}>{isRole ? <Briefcase className="w-5 h-5" /> : (user?.name.charAt(0) || <UserIcon className="w-5 h-5" />)}</div>
                                    <div>
                                        <div className="font-bold text-gray-900 text-sm truncate max-w-[120px]">
                                            {isRole ? (isDeptAll ? '★ 部门通用' : config.role) : (user?.name || config.userId)}
                                        </div>
                                        {dept ? (
                                            <div className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded w-fit flex items-center gap-1 mt-0.5"><Building2 className="w-3 h-3"/>{dept}</div>
                                        ) : (
                                            isRole && <div className="text-[10px] bg-red-50 text-red-500 px-1.5 py-0.5 rounded w-fit flex items-center gap-1 mt-0.5">未指定部门</div>
                                        )}
                                        <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Calendar className="w-3 h-3" /> {config.period}</div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                    <div className="flex justify-between items-center mb-1"><span className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1"><LinkIcon className="w-3 h-3" /> {sourceMetric ? `目标-${sourceMetric.name}` : config.metricId}</span></div>
                                    <div className="flex justify-between items-end mt-2"><span className="text-xs text-gray-400">设定值</span><span className="text-xl font-bold text-gray-900 font-mono">{config.value.toLocaleString()} <span className="text-xs text-gray-500 font-normal ml-1">{sourceMetric?.unit}</span></span></div>
                                </div>
                             </div>

                             <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end">
                                <button 
                                    type="button"
                                    onClick={(e) => handleDeleteConfig(e, config.id)} 
                                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-red-500 bg-red-50 hover:bg-red-100 rounded border border-red-100 transition relative z-10"
                                >
                                    <Trash2 className="w-3 h-3 pointer-events-none" /> 
                                    删除配置
                                </button>
                            </div>
                        </div>
                    );
                })}
             </div>
        ) : (
            <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400"><div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4"><Target className="w-8 h-8 text-gray-300" /></div><p className="text-sm font-medium">暂无目标配置</p></div>
        )}
      </div>
    );
  };

  const renderScoreConfig = () => {
    // ... (Score config renderer logic)
    const scoreConfigs = systemConfigs.filter(c => c.type === 'score');
    return (
        <div className="space-y-6 animate-fade-in">
            {/* ... Header and Modal (Keep existing) ... */}
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div><h3 className="text-lg font-bold text-gray-900">评分申请中心</h3><p className="text-xs text-gray-500">发起主观评分申请，提交后进入“流程审批”由上级打分。</p></div>
                <button onClick={() => setIsAdding(true)} className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white text-sm font-bold rounded-lg hover:bg-amber-700 transition shadow-sm"><Plus className="w-4 h-4" /> 发起申请</button>
            </div>
            {isAdding && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg text-gray-900">发起评分申请</h3><button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button></div>
                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 mb-1 block">筛选部门</label><select value={scoreDept} onChange={e => { setScoreDept(e.target.value); setScoreUser(''); }} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500"><option value="">-- 全公司 --</option>{departments.map(d => <option key={d} value={d}>{d}</option>)}</select></div><div><label className="text-xs font-bold text-gray-500 mb-1 block">申请人</label><select value={scoreUser} onChange={e => setScoreUser(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500" disabled={!scoreDept}><option value="">{scoreDept ? '-- 请选择 --' : '-- 先选部门 --'}</option>{filteredScoreUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div></div>
                            <div><label className="text-xs font-bold text-gray-500 mb-1 block">评分项目名称</label><input value={scoreName} onChange={e => setScoreName(e.target.value)} placeholder="e.g. 10月主管领导力评分" className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500"/></div>
                            <div><label className="text-xs font-bold text-gray-500 mb-2 block">评分制式</label><div className="flex bg-gray-100 p-1 rounded-lg"><button onClick={() => setScoreType('NUMERIC')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-2 ${scoreType === 'NUMERIC' ? 'bg-white text-amber-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Hash className="w-3 h-3" /> 分值制</button><button onClick={() => setScoreType('GRADE')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-2 ${scoreType === 'GRADE' ? 'bg-white text-amber-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Award className="w-3 h-3" /> 等级制</button></div></div>
                            {scoreType === 'NUMERIC' && (<div><label className="text-xs font-bold text-gray-500 mb-1 block">评分满分 (Max)</label><input type="number" value={scoreMax} onChange={e => setScoreMax(Number(e.target.value))} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500 font-mono"/></div>)}
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3"><button onClick={() => setIsAdding(false)} className="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button><button onClick={handleAddScoreConfig} className="px-6 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-amber-700 transition">提交申请</button></div>
                    </div>
                </div>
            )}
            {scoreConfigs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {scoreConfigs.map(config => {
                        const user = users.find(u => u.id === config.userId);
                        const metric = metrics.find(m => m.id === config.metricId);
                        const configType = config.extraParams?.scoreType === 'GRADE' ? '等级制' : '分值制';
                        const displayName = config.extraParams?.configName || metric?.name || 'Unknown Item';
                        const statusColor = { 'pending': 'bg-amber-50 text-amber-600 border-amber-100', 'approved': 'bg-green-50 text-green-600 border-green-100', 'rejected': 'bg-red-50 text-red-600 border-red-100', 'draft': 'bg-gray-50 text-gray-500 border-gray-200' }[config.status] || 'bg-gray-50 text-gray-500';
                        const statusLabel = { 'pending': '待审批', 'approved': '已评分', 'rejected': '已驳回', 'draft': '草稿' }[config.status];

                        return (
                            <div key={config.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-start justify-between group">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 font-bold text-lg">{user?.name.charAt(0)}</div>
                                    <div>
                                        <h4 className="font-bold text-gray-900">{user?.name}</h4>
                                        <div className="text-xs text-gray-500 mb-2">{user?.departmentId}</div>
                                        <div className="bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 inline-block">
                                            <div className="text-xs font-bold text-gray-600 flex items-center gap-1">{displayName} <span className="text-[9px] font-normal text-amber-600 bg-amber-50 border border-amber-100 px-1 rounded">{configType}</span></div>
                                            <div className="text-xs text-gray-400 mt-0.5">{config.status === 'approved' ? ( config.extraParams?.scoreType === 'GRADE' ? (<>评级: <span className="font-bold text-amber-600">{config.extraParams?.grade || 'N/A'}</span> ({config.value})</>) : (<>得分: <span className="font-bold text-amber-600">{config.value}</span> / {config.max}</>) ) : ( config.extraParams?.scoreType === 'GRADE' ? <>等待评级</> : <>满分: {config.max}</>)}</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <button 
                                        type="button"
                                        onClick={(e) => handleDeleteConfig(e, config.id)} 
                                        className="text-gray-400 hover:text-red-500 p-2 rounded transition relative z-10 bg-white border border-gray-100 shadow-sm"
                                    >
                                        <Trash2 className="w-4 h-4 pointer-events-none" />
                                    </button>
                                    <div className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border ${statusColor}`}>{config.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}{config.status === 'pending' && <Clock className="w-3 h-3" />}{config.status === 'rejected' && <X className="w-3 h-3" />}{statusLabel}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400"><Star className="w-12 h-12 text-gray-200 mb-3" /><p className="text-sm font-medium">暂无评分申请</p></div>
            )}
        </div>
    );
  };

  const renderConstantConfig = () => {
      const constants = systemConfigs.filter(c => c.type === 'parameter');
      
      return (
          <div className="space-y-6 animate-fade-in">
              <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                  <div>
                      <h3 className="text-lg font-bold text-gray-900">系数矩阵 (Global Constants)</h3>
                      <p className="text-xs text-gray-500">定义全局通用的常量、系数或比例，实现“逻辑与数值分离”。</p>
                  </div>
                  <button onClick={() => setIsAdding(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm">
                      <Plus className="w-4 h-4" /> 添加常量
                  </button>
              </div>

              {/* Modal */}
              {isAdding && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
                          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                              <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                                  <Variable className="w-5 h-5 text-indigo-600" /> 新建全局常量
                              </h3>
                              <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400">
                                  <X className="w-5 h-5"/>
                              </button>
                          </div>
                          <div className="p-6 space-y-4">
                              <div>
                                  <label className="text-xs font-bold text-gray-500 mb-1 block">参数 Key (变量名)</label>
                                  <input 
                                      value={constKey} 
                                      onChange={e => setConstKey(e.target.value.toUpperCase())} 
                                      placeholder="e.g. EXTRA_PROFIT_RATE" 
                                      className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-indigo-600 font-bold uppercase"
                                  />
                                  <p className="text-[10px] text-gray-400 mt-1">在公式中直接引用此 Key。</p>
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 mb-1 block">显示名称</label>
                                  <input 
                                      value={constName} 
                                      onChange={e => setConstName(e.target.value)} 
                                      placeholder="e.g. 超额毛利提成比例" 
                                      className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                  />
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 mb-1 block">数值 (Value)</label>
                                  <input 
                                      type="number" 
                                      value={constVal} 
                                      onChange={e => setConstVal(Number(e.target.value))} 
                                      className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono font-bold"
                                  />
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 mb-1 block">备注说明</label>
                                  <textarea 
                                      value={constDesc} 
                                      onChange={e => setConstDesc(e.target.value)} 
                                      placeholder="描述该参数的用途..." 
                                      className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 h-20 resize-none"
                                  />
                              </div>
                          </div>
                          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                              <button onClick={() => setIsAdding(false)} className="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button>
                              <button onClick={handleAddConstantConfig} className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">保存参数</button>
                          </div>
                      </div>
                  </div>
              )}

              {/* Constants Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {constants.map(config => (
                      <div key={config.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition group relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                          <div className="flex justify-between items-start mb-2 pl-2">
                              <div>
                                  <h4 className="font-bold text-gray-900 text-sm">{config.extraParams?.configName}</h4>
                                  <div className="text-[10px] font-mono text-indigo-600 font-bold bg-indigo-50 px-1.5 py-0.5 rounded mt-1 w-fit border border-indigo-100">
                                      {config.metricId}
                                  </div>
                              </div>
                              <button 
                                  type="button"
                                  onClick={(e) => handleDeleteConfig(e, config.id)} 
                                  className="text-gray-300 hover:text-red-500 p-1.5 rounded transition relative z-10"
                              >
                                  <Trash2 className="w-4 h-4 pointer-events-none" />
                              </button>
                          </div>
                          
                          <div className="pl-2 mt-4">
                              <div className="text-2xl font-bold text-gray-800 font-mono tracking-tight">
                                  {config.value}
                              </div>
                              {config.extraParams?.description && (
                                  <p className="text-xs text-gray-400 mt-2 line-clamp-2">
                                      {config.extraParams.description}
                                  </p>
                              )}
                          </div>
                      </div>
                  ))}
              </div>
              
              {constants.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400">
                      <Variable className="w-12 h-12 text-gray-200 mb-3" />
                      <p className="text-sm font-medium">暂无全局常量</p>
                  </div>
              )}
          </div>
      );
  };

  const renderCommissionConfig = () => {
    const commissionConfigs = systemConfigs.filter(c => c.type === 'commission');
    const productTypes = Object.values(ProductType);
    return (
        <div className="space-y-6 animate-fade-in">
             <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div><h3 className="text-lg font-bold text-gray-900">提成配置中心</h3><p className="text-xs text-gray-500">按产品或品类配置提成参数。</p></div>
                <button onClick={() => setIsAdding(true)} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 transition shadow-sm"><Plus className="w-4 h-4" /> 新建配置</button>
            </div>
            {/* Modal */}
            {isAdding && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg text-gray-900">新建提成配置</h3><button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button></div>
                        <div className="p-6 space-y-4">
                            <div><label className="text-xs font-bold text-gray-500 mb-2 block">配置维度</label><div className="flex bg-gray-100 p-1 rounded-lg"><button onClick={() => setCommDimension('CATEGORY')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${commDimension === 'CATEGORY' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Tag className="w-3 h-3" /> 按品类</button><button onClick={() => setCommDimension('SKU')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition ${commDimension === 'SKU' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}><Box className="w-3 h-3" /> 按单品</button></div></div>
                            
                            {commDimension === 'CATEGORY' ? (<div><label className="text-xs font-bold text-gray-500 mb-1 block">选择品类</label><select value={commCategory} onChange={e => setCommCategory(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-500"><option value="">-- 请选择 --</option>{productTypes.map(t => <option key={t} value={t}>{t} 类品种</option>)}<option value="SPECIAL">其他专项品种</option></select></div>) : (<div><label className="text-xs font-bold text-gray-500 mb-1 block">选择单品 (SKU)</label><select value={commSku} onChange={e => setCommSku(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-500"><option value="">-- 请选择 --</option>{PRODUCTS.map(p => <option key={p.sku} value={p.sku}>{p.name} ({p.sku})</option>)}</select></div>)}
                            
                            <div><label className="text-xs font-bold text-gray-500 mb-1 block">配置名称</label><input value={commName} onChange={e => setCommName(e.target.value)} placeholder="e.g. 提成点数" className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-500"/></div>
                            
                            <div>
                                <label className="text-xs font-bold text-gray-500 mb-2 block">数值类型</label>
                                <div className="flex bg-gray-100 p-1 rounded-lg">
                                    <button onClick={() => setCommUnitType('AMOUNT')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-2 ${commUnitType === 'AMOUNT' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                                        <Coins className="w-3 h-3" /> 固定金额 (元)
                                    </button>
                                    <button onClick={() => setCommUnitType('COEFFICIENT')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-2 ${commUnitType === 'COEFFICIENT' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                                        <Percent className="w-3 h-3" /> 提成系数 (%)
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 mb-1 block">数值</label><input type="number" value={commValue} onChange={e => setCommValue(Number(e.target.value))} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-green-500 font-mono"/></div><div><label className="text-xs font-bold text-gray-500 mb-1 block">周期</label><input value={targetPeriod} onChange={e => setTargetPeriod(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm bg-gray-50 font-mono"/></div></div>
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3"><button onClick={() => setIsAdding(false)} className="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button><button onClick={handleAddCommissionConfig} className="px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-green-700 transition">保存</button></div>
                    </div>
                </div>
            )}
            {commissionConfigs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {commissionConfigs.map(config => {
                        const isCategory = !!config.productCategory;
                        const label = isCategory ? `${config.productCategory} 类品种` : (PRODUCTS.find(p => p.sku === config.productId)?.name || config.productId);
                        const metric = metrics.find(m => m.id === config.metricId);
                        const displayName = config.extraParams?.configName || metric?.name || 'Unknown Item';
                        const unitType = config.extraParams?.unitType || 'COEFFICIENT';

                        return (
                            <div key={config.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition group relative">
                                <div className={`absolute top-0 right-0 px-2 py-1 rounded-bl-lg text-[10px] font-bold ${isCategory ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{isCategory ? '品类配置' : '单品配置'}</div>
                                <div className="flex justify-between items-start mb-3 mt-1">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${isCategory ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>{isCategory ? <Tag className="w-5 h-5" /> : <Box className="w-5 h-5" />}</div>
                                        <div><div className="font-bold text-gray-900 text-sm truncate max-w-[150px]" title={label}>{label}</div><div className="text-xs text-gray-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> {config.period}</div></div>
                                    </div>
                                    {/* --- DELETE BUTTON: Visible, High Z-Index --- */}
                                    <button 
                                        type="button"
                                        onClick={(e) => handleDeleteConfig(e, config.id)} 
                                        className="text-gray-400 hover:text-red-500 p-2 rounded transition mt-4 relative z-10 bg-white border border-gray-100 shadow-sm"
                                    >
                                        <Trash2 className="w-4 h-4 pointer-events-none" />
                                    </button>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1"><Settings className="w-3 h-3" /> {displayName}</span>
                                        <span className={`text-[10px] px-1.5 rounded border uppercase font-bold ${unitType === 'AMOUNT' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                                            {unitType === 'AMOUNT' ? '固定额' : '系数%'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-end mt-2">
                                        <span className="text-xs text-gray-400">配置值</span>
                                        <span className="text-xl font-bold text-gray-900 font-mono">
                                            {unitType === 'AMOUNT' ? '¥' : ''}
                                            {config.value.toLocaleString()}
                                            {unitType === 'COEFFICIENT' ? '%' : ''}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400"><Calculator className="w-12 h-12 text-gray-200 mb-3" /><p className="text-sm font-medium">暂无提成配置</p></div>
            )}
        </div>
    );
  };

  const renderActivityConfig = () => {
      // Logic for rows and adding was moved to top level
      
      return (
        <div className="flex flex-col h-[calc(100vh-140px)] gap-6">
            <div className="flex-none bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center text-purple-700"><Gift className="w-6 h-6" /></div>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">活动配置工厂</h2>
                        <div className="flex items-center gap-2 mt-1">
                             {activityDefs.length > 0 ? (
                                <select value={selectedActivityId} onChange={e => setSelectedActivityId(e.target.value)} className="text-xs bg-gray-50 border-gray-200 border rounded px-2 py-1 outline-none font-medium text-gray-700">{activityDefs.map(act => <option key={act.id} value={act.id}>{act.name}</option>)}</select>
                             ) : (<span className="text-xs text-amber-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> 暂无活动</span>)}
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => setIsCreatingActivity(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm"><FolderPlus className="w-4 h-4" /> 新建活动</button>
                    {activityDefs.length > 0 && (
                        <button type="button" onClick={handleDeleteActivity} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition relative z-10" title="删除当前活动"><Trash2 className="w-5 h-5 pointer-events-none" /></button>
                    )}
                    {activityDefs.length > 0 && ( <button onClick={() => setEditingActivity(!editingActivity)} className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition ml-2 border ${editingActivity ? 'bg-purple-600 text-white border-purple-600 shadow-md' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}>{editingActivity ? <CheckCircle2 className="w-4 h-4" /> : <Columns className="w-4 h-4" />}{editingActivity ? '完成定义' : '定义模型'}</button>)}
                </div>
            </div>
            {/* ... Modals (omitted) ... */}
            {isCreatingActivity && ( <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in"><div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"><div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg text-gray-900">创建新营销活动</h3><button onClick={() => setIsCreatingActivity(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button></div><div className="p-6 space-y-4"><div><label className="text-xs font-bold text-gray-500 mb-1 block">活动名称</label><input className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g. 2023双十一大促" value={newActName} onChange={e => setNewActName(e.target.value)}/></div><div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 mb-1 block">开始日期</label><input type="date" className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" value={newActStart} onChange={e => setNewActStart(e.target.value)}/></div><div><label className="text-xs font-bold text-gray-500 mb-1 block">结束日期</label><input type="date" className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" value={newActEnd} onChange={e => setNewActEnd(e.target.value)}/></div></div></div><div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3"><button onClick={() => setIsCreatingActivity(false)} className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button><button onClick={handleCreateActivity} className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">创建活动</button></div></div></div>)}
            
            {/* Add Product / Category Modal */}
            {showAddProductModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2"><PackagePlus className="w-5 h-5 text-indigo-600" /> 添加配置对象</h3>
                            <button onClick={() => setShowAddProductModal(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button>
                        </div>
                        <div className="flex border-b border-gray-100">
                            <button onClick={() => setAddProductMode('SELECT')} className={`flex-1 py-3 text-sm font-bold border-b-2 transition ${addProductMode === 'SELECT' ? 'border-indigo-600 text-indigo-600 bg-indigo-50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}>选择单品</button>
                            <button onClick={() => setAddProductMode('CATEGORY')} className={`flex-1 py-3 text-sm font-bold border-b-2 transition ${addProductMode === 'CATEGORY' ? 'border-indigo-600 text-indigo-600 bg-indigo-50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}>按类别添加</button>
                            <button onClick={() => setAddProductMode('CUSTOM')} className={`flex-1 py-3 text-sm font-bold border-b-2 transition ${addProductMode === 'CUSTOM' ? 'border-indigo-600 text-indigo-600 bg-indigo-50' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}>自定义</button>
                        </div>
                        <div className="p-6 flex-1 overflow-y-auto">
                            {addProductMode === 'SELECT' && (
                                <div className="space-y-2">
                                    <p className="text-xs text-gray-400 mb-2">从标准商品库中选择:</p>
                                    {availableToAdd.length > 0 ? (
                                        availableToAdd.map(p => (
                                            <div key={p.sku} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50 group">
                                                <div><div className="font-bold text-gray-800 text-sm">{p.name}</div><div className="text-xs text-gray-400">{p.sku}</div></div>
                                                <button onClick={() => handleAddProduct(p.sku)} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 text-xs font-bold rounded hover:bg-indigo-600 hover:text-white transition">添加</button>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8 text-gray-400 text-xs">所有标准商品已添加。</div>
                                    )}
                                </div>
                            )}
                            {addProductMode === 'CATEGORY' && (
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 block mb-1">选择产品类别</label>
                                        <select value={selectedCategoryToAdd} onChange={e => setSelectedCategoryToAdd(e.target.value)} className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                                            <option value="">-- 请选择 --</option>
                                            {Object.values(ProductType).map(t => (
                                                <option key={t} value={t}>{t} 类产品</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button onClick={handleAddCategory} className="w-full py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm shadow-sm hover:bg-indigo-700 transition">确认添加类别</button>
                                </div>
                            )}
                            {addProductMode === 'CUSTOM' && (
                                <div className="space-y-4">
                                    <div><label className="text-xs font-bold text-gray-500 block mb-1">商品名称</label><input className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g. 赠品-毛巾" value={customProdName} onChange={e => setCustomProdName(e.target.value)}/></div>
                                    <div><label className="text-xs font-bold text-gray-500 block mb-1">自定义 SKU</label><input className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g. CUST-001" value={customProdSku} onChange={e => setCustomProdSku(e.target.value)}/></div>
                                    <button onClick={handleCreateCustomProduct} className="w-full py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm shadow-sm hover:bg-indigo-700 transition">确认创建并添加</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activityDefs.length > 0 ? (
                <div className="flex-1 flex gap-6 overflow-hidden">
                    {/* Left: Included Products/Categories */}
                    <div className="w-72 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                        <div className="p-4 bg-gray-50 border-b border-gray-200"><h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">配置对象列表</h3><div className="flex gap-2"><div className="relative flex-1"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" /><input className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500" placeholder="搜索..." value={productSearch} onChange={e => setProductSearch(e.target.value)}/></div><button onClick={() => { setShowAddProductModal(true); setAddProductMode('SELECT'); }} className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition shadow-sm" title="添加对象"><Plus className="w-5 h-5" /></button></div></div>
                        <div className="flex-1 overflow-y-auto p-2">
                            {activityRows.length > 0 ? (
                                activityRows.filter(r => r.name.includes(productSearch) || (r.sub && r.sub.includes(productSearch))).map(row => (
                                    <div key={row.id} className="p-3 mb-1 bg-white border border-gray-100 rounded-lg hover:border-red-200 transition group flex justify-between items-center relative">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${row.type === 'CATEGORY' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                                {row.type === 'CATEGORY' ? <Tag className="w-4 h-4" /> : <Box className="w-4 h-4" />}
                                            </div>
                                            <div>
                                                <div className="font-bold text-sm text-gray-800">{row.name}</div>
                                                <div className="text-xs text-gray-400 font-mono">{row.sub}</div>
                                            </div>
                                        </div>
                                        
                                        <button 
                                            type="button"
                                            onClick={(e) => {
                                                if (row.realConfigId) {
                                                    handleDeleteConfig(e, row.realConfigId);
                                                } else {
                                                    alert("配置ID丢失");
                                                }
                                            }}
                                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer bg-white border border-gray-100 flex-shrink-0 ml-2 relative z-10"
                                            title="移除"
                                        >
                                            <Trash2 className="w-4 h-4 pointer-events-none" />
                                        </button>
                                    </div>
                                ))
                            ) : (<div className="p-6 text-center"><p className="text-xs text-gray-400 mb-2">列表为空</p><button onClick={() => setShowAddProductModal(true)} className="text-xs text-indigo-600 font-bold hover:underline">+ 添加商品/类别</button></div>)}
                        </div>
                    </div>
                    
                    {/* Right: Activity Data Grid */}
                    <div className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col relative overflow-hidden">
                        
                        {/* Schema Editor - Shown when editingActivity is true */}
                        {editingActivity && (
                            <div className="p-4 bg-purple-50 border-b border-purple-100 animate-slide-in flex-none">
                                <h4 className="text-xs font-bold text-purple-800 uppercase mb-3 flex items-center gap-2"><Columns className="w-4 h-4"/> 定义活动数据模型 (列字段)</h4>
                                <div className="flex gap-2 items-end mb-4">
                                    <div>
                                        <label className="text-[10px] font-bold text-purple-600 block mb-1">列标题 (Label)</label>
                                        <input value={newColLabel} onChange={e => setNewColLabel(e.target.value)} className="border rounded px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-purple-500" placeholder="e.g. 促销底价" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-purple-600 block mb-1">字段Key (英文)</label>
                                        <div className="flex">
                                            <input value={newColKey} onChange={e => setNewColKey(e.target.value)} className="border rounded-l px-2 py-1 text-xs font-mono w-24 outline-none focus:ring-1 focus:ring-purple-500" placeholder="promo_price" />
                                            <button onClick={generateRandomKey} className="bg-white border border-l-0 rounded-r px-2 text-xs text-gray-500 hover:text-purple-600 transition" title="生成随机Key"><Wand2 className="w-3 h-3"/></button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-purple-600 block mb-1">数据类型</label>
                                        <select value={newColType} onChange={(e) => setNewColType(e.target.value as 'number' | 'string' | 'percent')} className="border rounded px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-purple-500 bg-white">
                                            <option value="number">数值 (Number)</option>
                                            <option value="string">文本 (String)</option>
                                            <option value="percent">百分比 (%)</option>
                                        </select>
                                    </div>
                                    <button onClick={handleAddActivityColumn} className="bg-purple-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-purple-700 transition shadow-sm">添加列</button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {activityDefs.find(a => a.id === selectedActivityId)?.columns.map(col => (
                                        <div key={col.key} className="flex items-center gap-1 bg-white border border-purple-200 px-2 py-1 rounded text-xs text-purple-700 shadow-sm">
                                            <span className="font-bold">{col.label}</span>
                                            <span className="font-mono text-[10px] text-purple-400">({col.key})</span>
                                            <button type="button" onClick={(e) => handleDeleteActivityColumn(e, selectedActivityId, col.key)} className="text-purple-300 hover:text-red-500 ml-1 rounded hover:bg-red-50 transition flex items-center justify-center h-4 w-4"><X className="w-3 h-3 pointer-events-none"/></button>
                                        </div>
                                    ))}
                                    {(!activityDefs.find(a => a.id === selectedActivityId)?.columns.length) && (
                                        <span className="text-xs text-purple-400 italic">暂无列定义，请添加。</span>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="flex-1 overflow-auto custom-scrollbar relative">
                            {activityRows.length === 0 ? (<div className="flex flex-col items-center justify-center h-full text-gray-400"><Plus className="w-12 h-12 mb-3 text-gray-200" /><p>活动暂无配置对象。</p><button onClick={() => setShowAddProductModal(true)} className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">添加配置对象</button></div>) : (
                                <table className="w-full text-sm text-left border-collapse">
                                    <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                                        <tr>
                                            <th className="px-4 py-3 border-b border-r border-gray-200 w-48 bg-gray-50 sticky left-0 z-20">
                                                对象名称 <span className="font-normal text-xs text-gray-400 block">SKU / Category</span>
                                            </th>
                                            {activityDefs.find(a=>a.id===selectedActivityId)?.columns?.map(col => (<th key={col.key} className="px-4 py-3 border-b border-gray-200 min-w-[120px]"><div className="flex items-center gap-1">{col.label}<span className="text-[10px] text-gray-400 font-normal">({col.type})</span></div></th>))}
                                            <th className="px-2 py-3 border-b border-gray-200 w-10 text-center"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activityRows.map(row => {
                                            // Find Config for this Row
                                            const rowConfig = systemConfigs.find(c => 
                                                c.type === 'activity' && 
                                                c.metricId === selectedActivityId && 
                                                (row.type === 'SKU' || row.type === 'CUSTOM' ? c.productId === row.id : c.productCategory === row.id)
                                            );
                                            // Fix: cast params to any to allow dynamic access and avoid 'unknown' errors
                                            const params = (rowConfig?.extraParams || {}) as Record<string, any>;
                                            const activeActivity = activityDefs.find(a => a.id === selectedActivityId);

                                            return (
                                                <tr key={`${row.type}_${row.id}`} className="hover:bg-gray-50 group">
                                                    <td className="px-4 py-2 border-b border-r border-gray-100 bg-white sticky left-0 group-hover:bg-gray-50 z-10">
                                                        <div className="flex items-center gap-2">
                                                            {row.type === 'CATEGORY' && <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-700 text-[10px] font-bold">类</span>}
                                                            <div>
                                                                <div className="font-medium text-gray-900">{row.name}</div>
                                                                <div className="text-xs text-gray-400 font-mono">{row.sub}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    {activeActivity?.columns?.map(col => (
                                                        <td key={col.key} className="px-4 py-2 border-b border-gray-100">
                                                            <input 
                                                                className="w-full bg-transparent border-b border-transparent focus:border-indigo-500 focus:bg-indigo-50 outline-none text-right font-mono text-gray-700 px-2 py-1 rounded transition-colors" 
                                                                placeholder="-" 
                                                                value={String(params[col.key] ?? '')} 
                                                                onChange={(e) => handleActivityDataChange(row.type === 'CATEGORY' ? 'CATEGORY' : 'SKU', row.id, col.key, e.target.value)}
                                                            />
                                                        </td>
                                                    ))}
                                                    <td className="px-2 py-2 border-b border-gray-100 text-center"></td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-50/50 rounded-xl border border-dashed border-gray-200"><Gift className="w-16 h-16 mb-4 text-gray-200" /><p className="text-sm font-medium">暂无活动配置</p><p className="text-xs mt-1">请点击右上角新建活动</p></div>
            )}
        </div>
      );
  };

  return subTab === 'target' ? renderTargetConfig() : subTab === 'score' ? renderScoreConfig() : subTab === 'commission' ? renderCommissionConfig() : subTab === 'constant' ? renderConstantConfig() : renderActivityConfig();
};
