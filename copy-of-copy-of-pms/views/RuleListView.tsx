
import React, { useState, useMemo } from 'react';
import { Plus, Search, Edit3, Trash2, Layers, AlertCircle, ArrowRight, Link, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { ViewState } from '../components/Layout';

interface RuleListViewProps {
    onNavigate: (view: ViewState) => void;
}

export const RuleListView: React.FC<RuleListViewProps> = ({ onNavigate }) => {
    const { schemes, setSchemes, setEditingRuleId, systemConfigs } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');
    
    const activeScheme = schemes[0];
    const rules = activeScheme?.rules || [];

    // Identify which rules are actually used by Assessment Items (L2 Configs)
    // The Engine matches Rule.name === Config.extraParams.itemName
    const boundRuleNames = useMemo(() => {
        const names = new Set<string>();
        systemConfigs.forEach(c => {
            if (c.type === 'assessment_rule' && c.extraParams?.itemName) {
                names.add(c.extraParams.itemName);
            }
        });
        return names;
    }, [systemConfigs]);

    const filteredRules = rules.filter(r => 
        r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        r.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleEdit = (id: string) => {
        setEditingRuleId(id);
        onNavigate('rule_editor');
    };

    const handleDelete = (id: string) => {
        if (!window.confirm("确定要删除此规则吗？此操作不可逆。")) return;
        
        setSchemes(prev => prev.map(s => {
            if (s.id === activeScheme.id) {
                return { ...s, rules: s.rules.filter(r => r.id !== id) };
            }
            return s;
        }));
    };

    const handleCreateNew = () => {
        setEditingRuleId(null);
        onNavigate('rule_editor');
    };

    return (
        <div className="space-y-6 animate-fade-in pb-20">
            {/* Header / Toolbar */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <Layers className="w-6 h-6 text-indigo-600" /> 规则总览 (Rule Library)
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        管理用于绩效计算的 Python 逻辑脚本。规则通过名称与“考核项”自动绑定。
                    </p>
                </div>
                
                <div className="flex gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="搜索规则名称..." 
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <button 
                        onClick={handleCreateNew}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition shadow-sm whitespace-nowrap"
                    >
                        <Plus className="w-4 h-4" /> 新建规则脚本
                    </button>
                </div>
            </div>

            {/* Grid */}
            {filteredRules.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRules.map(rule => {
                        const isBound = boundRuleNames.has(rule.name);
                        const isScript = !!rule.script;

                        return (
                            <div key={rule.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition group relative flex flex-col">
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold ${isScript ? 'bg-yellow-50 text-yellow-600' : 'bg-gray-50 text-gray-600'}`}>
                                            {isScript ? 'Py' : 'G'}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900 line-clamp-1" title={rule.name}>{rule.name}</h3>
                                            <div className="text-[10px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded w-fit mt-1 border border-gray-100">
                                                {rule.id}
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`text-[10px] px-2 py-1 rounded font-bold border flex items-center gap-1 ${isBound ? 'bg-green-50 text-green-700 border-green-100' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                                        {isBound ? <CheckCircle2 className="w-3 h-3"/> : <AlertTriangle className="w-3 h-3"/>}
                                        {isBound ? '已绑定' : '未绑定'}
                                    </div>
                                </div>

                                <div className="flex-1 space-y-3 mb-4">
                                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 h-20 overflow-hidden relative">
                                        {rule.script ? (
                                            <code className="text-[10px] text-gray-500 font-mono leading-relaxed whitespace-pre-wrap">
                                                {rule.script.slice(0, 150)}...
                                            </code>
                                        ) : (
                                            <span className="text-xs text-gray-400 italic">可视化节点逻辑</span>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-gray-50/90 pointer-events-none"></div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 mt-auto pt-3 border-t border-gray-100">
                                    <button 
                                        onClick={() => handleEdit(rule.id)}
                                        className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
                                    >
                                        <Edit3 className="w-3 h-3" /> 编辑脚本
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(rule.id)}
                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                                        title="删除"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400">
                    <Layers className="w-12 h-12 text-gray-200 mb-3" />
                    <p className="text-sm font-medium">暂无匹配的规则</p>
                    <p className="text-xs text-gray-400 mt-1">请调整搜索关键词或新建规则。</p>
                </div>
            )}
        </div>
    );
};
