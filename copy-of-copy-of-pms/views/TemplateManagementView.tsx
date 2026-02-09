
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { LayoutTemplate, Plus, Edit, Trash2, Save, ArrowLeft, Users, GitMerge, FileText, Check, Search, ChevronDown, ChevronUp, User as UserIcon, Split, GitBranch, Shield, Star, CheckCircle, Briefcase, Settings2, CheckSquare as CheckSquareIcon, Globe, Building2 } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { PerformanceTemplate, RoleType, ProcessStep, ProcessStepCondition, ProcessStepType } from '../types';

// --- Reusing Icon/Label Helpers ---
const getStepIcon = (type: ProcessStepType) => {
    switch(type) {
        case 'TARGET_SETTING': return <FileText className="w-4 h-4" />;
        case 'APPROVAL': return <Shield className="w-4 h-4" />;
        case 'EVALUATION': return <Star className="w-4 h-4" />;
        case 'MULTI_EVALUATION': return <Users className="w-4 h-4" />;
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

export const TemplateManagementView: React.FC = () => {
    const { templates, setTemplates, users } = useAppContext();
    const [viewMode, setViewMode] = useState<'LIST' | 'EDIT'>('LIST');
    
    // --- EDITOR STATE ---
    const [activeTemplate, setActiveTemplate] = useState<PerformanceTemplate | null>(null);
    const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
    const [editTab, setEditTab] = useState<'BASIC' | 'PROCESS'>('BASIC');

    // --- Search & Filter State ---
    const [executorSearch, setExecutorSearch] = useState('');
    const [isExecutorDropdownOpen, setIsExecutorDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Derived Data for Dropdown
    const departments = useMemo(() => Array.from(new Set(users.map(u => u.departmentId))), [users]);
    const roles = useMemo(() => Object.values(RoleType), []);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsExecutorDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // --- HANDLERS (List) ---
    const handleCreateTemplate = () => {
        const newTemplate: PerformanceTemplate = {
            id: `tpl_${Date.now()}`,
            name: '新绩效模板',
            description: '',
            status: 'DRAFT',
            updatedAt: new Date().toISOString().split('T')[0],
            targetConfig: { type: 'GLOBAL', targetIds: [], targetName: '未配置' },
            processSteps: []
        };
        setActiveTemplate(newTemplate);
        setViewMode('EDIT');
        setEditTab('BASIC');
    };

    const handleEditTemplate = (tpl: PerformanceTemplate) => {
        // Deep copy to avoid mutating state directly before save
        setActiveTemplate(JSON.parse(JSON.stringify(tpl)));
        setViewMode('EDIT');
        setEditTab('BASIC');
    };

    const handleDeleteTemplate = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if(window.confirm('确定删除此模板吗？')) {
            setTemplates(prev => prev.filter(t => t.id !== id));
        }
    };

    // --- HANDLERS (Editor - Basic) ---
    const updateTemplateField = (field: keyof PerformanceTemplate, value: any) => {
        if (!activeTemplate) return;
        setActiveTemplate(prev => prev ? { ...prev, [field]: value } : null);
    };

    const updateTargetConfig = (type: 'GLOBAL' | 'ROLE' | 'DEPT' | 'USER', ids: string[]) => {
        if (!activeTemplate) return;
        let name = '未配置';
        if (type === 'GLOBAL') name = '全员通用';
        else if (type === 'ROLE') name = `指定岗位 (${ids.length})`;
        else if (type === 'DEPT') name = `指定部门 (${ids.length})`;
        else if (type === 'USER') name = `指定人员 (${ids.length})`;

        setActiveTemplate(prev => prev ? {
            ...prev,
            targetConfig: { type, targetIds: ids, targetName: name }
        } : null);
    };

    // --- HANDLERS (Editor - Process) ---
    const handleAddStep = () => {
        if (!activeTemplate) return;
        const newStep: ProcessStep = {
            id: `step_${Date.now()}`,
            name: '新流程节点',
            type: 'APPROVAL',
            executor: 'MANAGER',
            description: ''
        };
        setActiveTemplate(prev => prev ? { ...prev, processSteps: [...prev.processSteps, newStep] } : null);
        setSelectedStepId(newStep.id);
    };

    const handleUpdateStep = (stepId: string, field: keyof ProcessStep, value: any) => {
        if (!activeTemplate) return;
        setActiveTemplate(prev => prev ? {
            ...prev,
            processSteps: prev.processSteps.map(s => s.id === stepId ? { ...s, [field]: value } : s)
        } : null);
        if (field === 'executor') setIsExecutorDropdownOpen(false);
    };

    const handleDeleteStep = (e: React.MouseEvent, stepId: string) => {
        e.stopPropagation();
        if (!activeTemplate) return;
        if (!window.confirm("确定删除此节点吗？")) return;
        setActiveTemplate(prev => prev ? {
            ...prev,
            processSteps: prev.processSteps.filter(s => s.id !== stepId)
        } : null);
        if (selectedStepId === stepId) setSelectedStepId(null);
    };

    const handleSave = () => {
        if (!activeTemplate) return;
        if (!activeTemplate.name) return alert("请输入模板名称");

        setTemplates(prev => {
            const exists = prev.find(t => t.id === activeTemplate.id);
            if (exists) {
                return prev.map(t => t.id === activeTemplate.id ? activeTemplate : t);
            } else {
                return [...prev, activeTemplate];
            }
        });
        setViewMode('LIST');
    };

    // --- EXECUTOR LOGIC (Reused) ---
    const getExecutorDisplayName = (executorId: string) => {
        if (executorId === 'MANAGER') return '直属上级';
        if (executorId === 'SELF') return '员工本人';
        if (Object.values(RoleType).includes(executorId as RoleType)) return `${executorId} (岗位)`;
        const user = users.find(u => u.id === executorId);
        return user ? `${user.name} (${user.role})` : executorId;
    };

    const relativeOptions = [
        { id: 'MANAGER', name: '直属上级', desc: '申请人的直接汇报对象' },
        { id: 'SELF', name: '员工本人', desc: '自评环节使用' }
    ];

    const managementRoleOptions = useMemo(() => {
        return Object.values(RoleType)
            .filter(r => r !== RoleType.BILLER && r !== RoleType.DEPT_ALL)
            .map(r => ({ id: r, name: r, desc: '特定管理岗位' }));
    }, []);

    const userOptions = useMemo(() => {
        const search = executorSearch.toLowerCase().trim();
        return users.filter(u => {
            if (search) {
                return u.name.toLowerCase().includes(search) || 
                       u.departmentId.toLowerCase().includes(search) ||
                       u.role.toLowerCase().includes(search);
            }
            return u.role !== RoleType.BILLER;
        });
    }, [users, executorSearch]);

    // --- RENDERERS ---

    const renderList = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <LayoutTemplate className="w-6 h-6 text-indigo-600" /> 绩效模板管理
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        创建和管理不同的考核方案模板，定义其适用人员及专属审批流程。
                    </p>
                </div>
                <button 
                    onClick={handleCreateTemplate}
                    className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm"
                >
                    <Plus className="w-4 h-4" /> 新建模板
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {templates.map(tpl => (
                    <div key={tpl.id} onClick={() => handleEditTemplate(tpl)} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition cursor-pointer group flex flex-col justify-between h-48 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-lg text-gray-900 line-clamp-1">{tpl.name}</h3>
                                <button onClick={(e) => handleDeleteTemplate(tpl.id, e)} className="text-gray-300 hover:text-red-500 p-1 rounded z-10"><Trash2 className="w-4 h-4" /></button>
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-2 mb-4">{tpl.description || '无描述'}</p>
                            
                            <div className="flex flex-wrap gap-2 mb-2">
                                <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
                                    <Users className="w-3 h-3" /> {tpl.targetConfig.targetName}
                                </span>
                                <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
                                    <GitMerge className="w-3 h-3" /> {tpl.processSteps.length} 个节点
                                </span>
                            </div>
                        </div>
                        <div className="text-[10px] text-gray-400 text-right mt-auto">
                            Updated: {tpl.updatedAt}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderEditor = () => {
        if (!activeTemplate) return null;
        const selectedStep = activeTemplate.processSteps.find(s => s.id === selectedStepId);

        return (
            <div className="h-[calc(100vh-140px)] flex flex-col gap-6 animate-fade-in">
                {/* Editor Header */}
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center flex-none">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setViewMode('LIST')} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="h-8 w-px bg-gray-200"></div>
                        <h2 className="text-lg font-bold text-gray-900">
                            {activeTemplate.name} <span className="text-sm font-normal text-gray-400"> (编辑模式)</span>
                        </h2>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            <button onClick={() => setEditTab('BASIC')} className={`px-4 py-1.5 text-xs font-bold rounded-md transition ${editTab === 'BASIC' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>基础信息 & 适用对象</button>
                            <button onClick={() => setEditTab('PROCESS')} className={`px-4 py-1.5 text-xs font-bold rounded-md transition ${editTab === 'PROCESS' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>流程编排 (Workflow)</button>
                        </div>
                        <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm">
                            <Save className="w-4 h-4" /> 保存模板
                        </button>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-hidden flex flex-col">
                    {editTab === 'BASIC' ? (
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 max-w-3xl mx-auto w-full overflow-y-auto">
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">模板名称</label>
                                    <input 
                                        value={activeTemplate.name} 
                                        onChange={e => updateTemplateField('name', e.target.value)}
                                        className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                        placeholder="请输入模板名称"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">模板描述</label>
                                    <textarea 
                                        value={activeTemplate.description} 
                                        onChange={e => updateTemplateField('description', e.target.value)}
                                        className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none"
                                        placeholder="请输入描述..."
                                    />
                                </div>
                                
                                <div className="border-t border-gray-100 pt-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-4">适用对象配置</h3>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                                        {['GLOBAL', 'DEPT', 'ROLE', 'USER'].map(t => (
                                            <button 
                                                key={t} 
                                                onClick={() => updateTargetConfig(t as any, [])}
                                                className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-2 ${activeTemplate.targetConfig.type === t ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                                            >
                                                {t === 'GLOBAL' && <Globe className="w-5 h-5" />}
                                                {t === 'DEPT' && <Building2 className="w-5 h-5" />}
                                                {t === 'ROLE' && <Briefcase className="w-5 h-5" />}
                                                {t === 'USER' && <Users className="w-5 h-5" />}
                                                <span className="text-xs font-bold">{{'GLOBAL':'全员通用','DEPT':'指定部门','ROLE':'指定岗位','USER':'指定人员'}[t]}</span>
                                            </button>
                                        ))}
                                    </div>
                                    
                                    {/* Conditional Selectors */}
                                    {activeTemplate.targetConfig.type === 'DEPT' && (
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 mb-1 block">选择部门</label>
                                            <div className="flex flex-wrap gap-2">
                                                {departments.map(d => {
                                                    const isSelected = activeTemplate.targetConfig.targetIds.includes(d);
                                                    return (
                                                        <button 
                                                            key={d}
                                                            onClick={() => {
                                                                const newIds = isSelected ? activeTemplate.targetConfig.targetIds.filter(id => id !== d) : [...activeTemplate.targetConfig.targetIds, d];
                                                                updateTargetConfig('DEPT', newIds);
                                                            }}
                                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200'}`}
                                                        >
                                                            {d}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                    {/* Keep simple for demo, assume Role/User logic similar */}
                                    {activeTemplate.targetConfig.type === 'USER' && (
                                        <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-500 text-sm">
                                            (人员选择器逻辑同考核配置，此处省略以保持简洁)
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex gap-6 h-full">
                            {/* LEFT: Steps List */}
                            <div className="w-80 flex flex-col bg-gray-50/50 rounded-xl border border-gray-200 h-full overflow-hidden">
                                <div className="p-4 border-b border-gray-200 bg-white"><h3 className="font-bold text-gray-800">流程节点</h3></div>
                                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar relative">
                                    <div className="absolute left-[23px] top-4 bottom-4 w-0.5 bg-gray-200 z-0"></div>
                                    <div className="space-y-4 relative z-10">
                                        {activeTemplate.processSteps.map((step, index) => {
                                            const isSelected = selectedStepId === step.id;
                                            return (
                                                <div key={step.id} className="relative pl-8">
                                                    <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-white z-20 transition-all ${isSelected ? 'border-indigo-500 scale-110' : 'border-gray-300'}`}>
                                                        <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-indigo-500' : 'bg-gray-300'}`}></div>
                                                    </div>
                                                    <div 
                                                        onClick={() => setSelectedStepId(step.id)}
                                                        className={`p-3 rounded-xl border cursor-pointer flex justify-between items-center group ${isSelected ? 'bg-white border-indigo-500 shadow-md' : 'bg-white border-gray-200 hover:border-indigo-300'}`}
                                                    >
                                                        <div>
                                                            <div className="text-sm font-bold text-gray-800">{step.name}</div>
                                                            <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                                                                {getStepIcon(step.type)} {getStepLabel(step.type)}
                                                            </div>
                                                        </div>
                                                        <div onClick={(e) => handleDeleteStep(e, step.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 text-red-500 rounded"><Trash2 className="w-3 h-3"/></div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        <div className="pl-8 pt-2">
                                            <button onClick={handleAddStep} className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-xs font-bold text-gray-500 hover:border-indigo-400 hover:text-indigo-600 transition flex items-center justify-center gap-2">
                                                <Plus className="w-3 h-3" /> 添加节点
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* RIGHT: Detail Configuration */}
                            <div className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-full overflow-hidden">
                                {selectedStep ? (
                                    <div className="p-8 flex-1 overflow-y-auto">
                                        <section className="space-y-5">
                                            <h4 className="text-sm font-bold text-gray-900 border-l-4 border-indigo-500 pl-3">节点属性</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">节点名称</label><input value={selectedStep.name} onChange={e => handleUpdateStep(selectedStep.id, 'name', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-gray-700"/></div>
                                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase">业务类型</label><div className="relative"><select value={selectedStep.type} onChange={e => handleUpdateStep(selectedStep.id, 'type', e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none bg-white font-medium text-gray-700"><option value="TARGET_SETTING">指标制定</option><option value="APPROVAL">审批</option><option value="EVALUATION">评估</option><option value="MULTI_EVALUATION">多人评估</option><option value="RESULT_REVIEW">结果审核</option><option value="CONFIRM">结果确认</option><option value="HR_REVIEW">HR审核</option></select></div></div>
                                            </div>
                                        </section>
                                        <hr className="border-gray-100 my-6" />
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
                                                            {/* Relative Roles */}
                                                            {!executorSearch && (
                                                                <>
                                                                    <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">相对角色</div>
                                                                    {relativeOptions.map(opt => (
                                                                        <div key={opt.id} onClick={() => handleUpdateStep(selectedStep.id, 'executor', opt.id)} className={`flex justify-between items-center p-2 rounded cursor-pointer ${selectedStep.executor === opt.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50 text-gray-700'}`}>
                                                                            <div><div className="text-sm font-bold">{opt.name}</div><div className="text-[10px] text-gray-400">{opt.desc}</div></div>
                                                                            {selectedStep.executor === opt.id && <Check className="w-4 h-4 text-indigo-600" />}
                                                                        </div>
                                                                    ))}
                                                                    <div className="my-2 border-t border-gray-100"></div>
                                                                </>
                                                            )}
                                                            {/* Management Roles */}
                                                            {!executorSearch && (
                                                                <>
                                                                    <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">管理岗位 (通用)</div>
                                                                    {managementRoleOptions.map(opt => (
                                                                        <div key={opt.id} onClick={() => handleUpdateStep(selectedStep.id, 'executor', opt.id)} className={`flex justify-between items-center p-2 rounded cursor-pointer ${selectedStep.executor === opt.id ? 'bg-purple-50 text-purple-700' : 'hover:bg-gray-50 text-gray-700'}`}>
                                                                            <div><div className="text-sm font-bold">{opt.name}</div><div className="text-[10px] text-gray-400">{opt.desc}</div></div>
                                                                            {selectedStep.executor === opt.id && <Check className="w-4 h-4 text-purple-600" />}
                                                                        </div>
                                                                    ))}
                                                                    <div className="my-2 border-t border-gray-100"></div>
                                                                </>
                                                            )}
                                                            {/* Specific Users */}
                                                            <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex justify-between items-center">
                                                                <span>具体人员</span>
                                                                {executorSearch && <span className="text-indigo-500">{userOptions.length} 匹配</span>}
                                                            </div>
                                                            {userOptions.length > 0 ? (
                                                                userOptions.map(u => (
                                                                    <div key={u.id} onClick={() => handleUpdateStep(selectedStep.id, 'executor', u.id)} className={`flex justify-between items-center p-2 rounded cursor-pointer ${selectedStep.executor === u.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-700'}`}>
                                                                        <div className="flex items-center gap-3"><div className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold ${selectedStep.executor === u.id ? 'bg-blue-200 text-blue-800' : 'bg-gray-100 text-gray-500'}`}>{u.name.charAt(0)}</div><div><div className="text-sm font-bold">{u.name}</div><div className="text-[10px] text-gray-400">{u.departmentId} · {u.role}</div></div></div>
                                                                        {selectedStep.executor === u.id && <Check className="w-4 h-4 text-blue-600" />}
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="p-4 text-center text-xs text-gray-400 italic">{executorSearch ? '未找到匹配人员' : '无管理人员'}</div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            <p className="text-[10px] text-gray-400 pl-1 mt-1">注：人员列表默认仅展示管理岗。如需指定基层员工，请在上方的搜索框中输入姓名查找。</p>
                                        </section>
                                    </div>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-sm">
                                        <p>请点击左侧节点进行配置</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return viewMode === 'LIST' ? renderList() : renderEditor();
};
