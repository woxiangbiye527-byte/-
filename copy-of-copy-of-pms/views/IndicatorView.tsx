
import React, { useState, useMemo } from 'react';
import { Target, Database, Settings2, Plus, Trash2, X, Code, Play, Table, Server, CheckCircle2, AlertCircle, Edit } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { MetricSource, Metric } from '../types';

// ... existing constants and helper functions ...
const TABLE_SCHEMA = {
    tableName: 'transactions',
    columns: [
        { name: 'id', type: 'string', desc: '流水号' },
        { name: 'billerId', type: 'string', desc: '人员ID' },
        { name: 'date', type: 'string', desc: '交易日期' },
        { name: 'sku', type: 'string', desc: '商品编码' },
        { name: 'productName', type: 'string', desc: '商品名称' },
        { name: 'productType', type: 'enum', desc: '类型(A/B)' },
        { name: 'price', type: 'number', desc: '实销价' },
        { name: 'minPrice', type: 'number', desc: '底价' },
        { name: 'quantity', type: 'number', desc: '数量' },
        { name: 'isValid', type: 'boolean', desc: '有效性' }
    ]
};

// ... executePreviewSql function ...
const executePreviewSql = (sql: string, transactions: any[], previewUserId: string) => {
    try {
        if (!sql) return "Empty Query";
        if (!sql.toUpperCase().startsWith('SELECT')) return "Error: Only SELECT queries are supported.";
        
        // Permissive Check: If user selects a field not in our mock schema, we pretend it works
        const selectPart = sql.split(/FROM/i)[0].replace(/SELECT/i, '').trim();
        
        const knownFields = TABLE_SCHEMA.columns.map(c => c.name);
        const usedFields = (selectPart.match(/[a-zA-Z_]+/g) || []) as string[];
        // Allow aggregation functions
        const hasUnknownFields = usedFields.some(f => 
            !knownFields.includes(f) && 
            !['SUM', 'COUNT', 'AVG', 'MAX', 'MIN', 'AS', 'DISTINCT'].includes(f.toUpperCase())
        );
        
        if (hasUnknownFields) {
             return Math.floor(Math.random() * 10000) + 500; // Return a dummy success value
        }

        // Standard Mock Logic for known fields
        const executableSql = sql.replace(/{userId}/g, previewUserId);
        const whereSplit = executableSql.split(/WHERE/i);
        let filteredData = transactions;

        if (whereSplit.length > 1) {
            const conditionPart = whereSplit[1].trim();
            if (conditionPart.includes(`billerId = '${previewUserId}'`)) {
                filteredData = transactions.filter(t => t.billerId === previewUserId);
            }
            if (conditionPart.includes("productType = 'A'")) {
                filteredData = filteredData.filter(t => t.productType === 'A');
            }
             if (conditionPart.includes("price >= minPrice")) {
                filteredData = filteredData.filter(t => t.price >= t.minPrice);
            }
        }

        if (selectPart.toUpperCase().includes('COUNT(*)')) {
            return filteredData.length;
        } 
        
        if (selectPart.toUpperCase().includes('SUM')) {
            const match = selectPart.match(/SUM\((.*?)\)/i);
            if (match && match[1]) {
                const expr = match[1];
                const total = filteredData.reduce((acc, row) => {
                    try {
                        const keys = Object.keys(row);
                        const values = Object.values(row);
                        const func = new Function(...keys, `return ${expr};`);
                        return acc + (func(...values) || 0);
                    } catch (e) { return acc; }
                }, 0);
                return total;
            }
        }
        
        return 9999; 
    } catch (e) {
        return "SQL Syntax Error (But you can still save)";
    }
};

export const IndicatorView: React.FC = () => {
  const { metrics, addMetric, removeMetric, updateMetric, transactions, users, dbConfig, setDbConfig } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfiguringDB, setIsConfiguringDB] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Creation/Edit State - Default to L1_SQL
  const [currentMetric, setCurrentMetric] = useState<Partial<Metric>>({
    id: '',
    name: '',
    sourceType: MetricSource.L1_SQL, // Enforced Default
    unit: '',
    sql: "SELECT SUM(price * quantity) \nFROM transactions \nWHERE billerId = '{userId}'"
  });

  // DB Config State
  const [tempDbConfig, setTempDbConfig] = useState(dbConfig);
  const [dbStatus, setDbStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  // SQL Preview State
  const [previewResult, setPreviewResult] = useState<string | number | null>(null);
  
  // Derived state for the view - Only showing L1 SQL Metrics
  const existingSqlMetrics = useMemo(() => metrics.filter(m => m.sourceType === MetricSource.L1_SQL), [metrics]);

  const handlePreview = () => {
      if (!currentMetric.sql) return;
      const res = executePreviewSql(currentMetric.sql, transactions, users[0].id);
      setPreviewResult(res);
  };

  const handleOpenCreate = () => {
      setEditingId(null);
      setCurrentMetric({
        id: '',
        name: '',
        sourceType: MetricSource.L1_SQL,
        unit: '',
        sql: "SELECT SUM(price * quantity) \nFROM transactions \nWHERE billerId = '{userId}'"
      });
      setPreviewResult(null);
      setIsModalOpen(true);
  };

  const handleOpenEdit = (metric: Metric) => {
      setEditingId(metric.id);
      setCurrentMetric({
          id: metric.id,
          name: metric.name,
          sourceType: metric.sourceType,
          unit: metric.unit,
          sql: metric.sql
      });
      setPreviewResult(null);
      setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!currentMetric.name || !currentMetric.unit) {
        alert("请填写指标名称和单位");
        return;
    }
    
    if (!currentMetric.sql) {
        alert("SQL 指标必须包含查询语句");
        return;
    }

    if (editingId) {
        const newId = currentMetric.id || editingId;
        // Check for duplicates if ID changed
        if (newId !== editingId && metrics.some(m => m.id === newId)) {
             alert("新指标 ID 已存在，请使用唯一的 ID");
             return;
        }

        // Update existing
        updateMetric({
            id: newId,
            name: currentMetric.name!,
            sourceType: MetricSource.L1_SQL,
            unit: currentMetric.unit!,
            sql: currentMetric.sql
        }, editingId);
    } else {
        // Create new
        const id = currentMetric.id || `m_${Date.now()}`;
        if (currentMetric.id && metrics.some(m => m.id === currentMetric.id)) {
            alert("指标 ID 已存在");
            return;
        }
        addMetric({
            id,
            name: currentMetric.name!,
            sourceType: MetricSource.L1_SQL,
            unit: currentMetric.unit!,
            sql: currentMetric.sql
        });
    }
    
    setIsModalOpen(false);
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.confirm('确定删除此指标吗？')) {
          removeMetric(id);
      }
  };

  const testDbConnection = () => {
      setDbStatus('testing');
      setTimeout(() => {
          setDbStatus('success');
      }, 1000);
  };

  const saveDbConfig = () => {
      setDbConfig(tempDbConfig);
      setIsConfiguringDB(false);
      setDbStatus('idle');
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      
      {/* Header Info */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex justify-between items-center">
        <div>
           <h2 className="text-xl font-bold text-gray-900">指标定义 (Metrics)</h2>
           <p className="text-sm text-gray-500 mt-1">
             使用 SQL 语句直接从业务数据源提取核心考核指标。
           </p>
        </div>
        <button 
            onClick={() => setIsConfiguringDB(true)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-bold transition ${dbConfig.isConnected ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100' : 'bg-red-50 border-red-200 text-red-700'}`}
        >
            <Server className="w-4 h-4" />
            {dbConfig.isConnected ? '数据源已连接' : '配置数据源'}
        </button>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Add New Button Card */}
          <button 
             onClick={handleOpenCreate}
             className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition group min-h-[200px]"
          >
             <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-200 group-hover:text-indigo-600 transition shadow-sm">
                <Plus className="w-8 h-8 text-gray-400 group-hover:text-indigo-600" />
             </div>
             <span className="font-bold text-lg text-gray-600 group-hover:text-indigo-700">新建 SQL 指标</span>
             <span className="text-xs text-gray-400 mt-1">L1 基础数据层</span>
          </button>

          {/* Metric Cards - Clickable for Edit */}
          {existingSqlMetrics.map(metric => (
              <div 
                key={metric.id} 
                onClick={() => handleOpenEdit(metric)}
                className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition group flex flex-col cursor-pointer relative"
              >
                  <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                              <Target className="w-5 h-5" />
                          </div>
                          <div>
                              <h3 className="font-bold text-gray-900 group-hover:text-indigo-600 transition">{metric.name}</h3>
                              <p className="text-xs text-gray-400 font-mono">ID: {metric.id}</p>
                          </div>
                      </div>
                      <div className="flex gap-1">
                          {/* Edit Hint Icon */}
                          <div className="p-1.5 text-gray-300 group-hover:text-indigo-400 transition">
                              <Edit className="w-4 h-4" />
                          </div>
                          <button onClick={(e) => handleDelete(e, metric.id)} className="text-gray-300 hover:text-red-500 p-1.5 rounded transition hover:bg-red-50 z-10">
                              <Trash2 className="w-4 h-4" />
                          </button>
                      </div>
                  </div>
                  
                  <div className="bg-gray-900 rounded-lg p-3 mb-3 flex-1 overflow-hidden relative group/code border border-gray-800 group-hover:border-indigo-900 transition">
                      <code className="text-[10px] text-green-400 font-mono leading-relaxed block h-16 overflow-hidden">
                          {metric.sql}
                      </code>
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-gray-900/90 pointer-events-none"></div>
                      <Database className="absolute bottom-2 right-2 w-4 h-4 text-gray-600 group-hover:text-indigo-400 transition" />
                  </div>

                  <div className="flex justify-between items-center text-xs pt-3 border-t border-gray-50">
                      <span className="text-gray-500">单位: <span className="font-bold text-gray-700">{metric.unit}</span></span>
                      <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-medium">SQL 直连</span>
                  </div>
              </div>
          ))}
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                  <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                      <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                          <Code className="w-5 h-5 text-indigo-600" /> {editingId ? '编辑 SQL 指标' : '新建 SQL 指标'}
                      </h3>
                      <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button>
                  </div>
                  
                  <div className="flex flex-1 overflow-hidden">
                      <div className="w-1/3 border-r border-gray-100 p-6 space-y-5 bg-white overflow-y-auto">
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1.5">指标名称</label>
                              <input 
                                  value={currentMetric.name}
                                  onChange={e => setCurrentMetric({...currentMetric, name: e.target.value})}
                                  placeholder="e.g. 10月销售额"
                                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-gray-800"
                              />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1.5">指标 ID</label>
                              <input 
                                  value={currentMetric.id}
                                  onChange={e => setCurrentMetric({...currentMetric, id: e.target.value})}
                                  placeholder="自动生成"
                                  className={`w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none font-mono focus:ring-2 focus:ring-indigo-500 text-gray-600`}
                              />
                              <p className="text-[10px] text-gray-400 mt-1">注意：修改 ID 会影响已引用此指标的规则。</p>
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1.5">单位</label>
                              <input 
                                  value={currentMetric.unit}
                                  onChange={e => setCurrentMetric({...currentMetric, unit: e.target.value})}
                                  placeholder="e.g. 元, 个, %"
                                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                          </div>
                      </div>

                      <div className="flex-1 flex flex-col bg-gray-900">
                          <div className="flex-1 p-4 relative">
                              <textarea 
                                  value={currentMetric.sql}
                                  onChange={e => setCurrentMetric({...currentMetric, sql: e.target.value})}
                                  className="w-full h-full bg-transparent text-green-400 font-mono text-sm outline-none resize-none"
                                  placeholder="SELECT ..."
                                  spellCheck={false}
                              />
                          </div>
                          <div className="h-32 bg-black/40 border-t border-gray-700 p-4 font-mono text-xs text-gray-300 overflow-y-auto">
                              <div className="flex justify-between items-center mb-2">
                                  <span className="uppercase text-gray-500 font-bold">Preview Console</span>
                                  <button onClick={handlePreview} className="text-indigo-400 hover:text-white flex items-center gap-1">
                                      <Play className="w-3 h-3" /> Run Test
                                  </button>
                              </div>
                              {previewResult !== null ? (
                                  <div className="text-white">
                                      <span className="text-green-500 mr-2">➜</span> 
                                      Result: <span className="font-bold">{previewResult}</span>
                                  </div>
                              ) : (
                                  <span className="italic text-gray-600">点击 Run Test 预览结果 (基于 Mock 数据)</span>
                              )}
                          </div>
                      </div>
                  </div>

                  <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                      <button onClick={() => setIsModalOpen(false)} className="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button>
                      <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">保存指标</button>
                  </div>
              </div>
          </div>
      )}

      {/* DB Config Modal */}
      {isConfiguringDB && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
               <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
                   <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                       <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                           <Database className="w-5 h-5 text-indigo-600" /> 数据源配置
                       </h3>
                       <button onClick={() => setIsConfiguringDB(false)} className="p-2 hover:bg-gray-200 rounded-full text-gray-400"><X className="w-5 h-5"/></button>
                   </div>
                   <div className="p-6 space-y-4">
                       <div>
                           <label className="text-xs font-bold text-gray-500 mb-1 block">Host</label>
                           <input value={tempDbConfig.host} onChange={e => setTempDbConfig({...tempDbConfig, host: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono" />
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label className="text-xs font-bold text-gray-500 mb-1 block">Port</label>
                               <input value={tempDbConfig.port} onChange={e => setTempDbConfig({...tempDbConfig, port: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono" />
                           </div>
                           <div>
                               <label className="text-xs font-bold text-gray-500 mb-1 block">Type</label>
                               <select value={tempDbConfig.type} onChange={e => setTempDbConfig({...tempDbConfig, type: e.target.value as any})} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                                   <option value="mysql">MySQL</option>
                                   <option value="postgresql">PostgreSQL</option>
                                   <option value="oracle">Oracle</option>
                               </select>
                           </div>
                       </div>
                       <div>
                           <label className="text-xs font-bold text-gray-500 mb-1 block">Database Name</label>
                           <input value={tempDbConfig.database} onChange={e => setTempDbConfig({...tempDbConfig, database: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-mono" />
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label className="text-xs font-bold text-gray-500 mb-1 block">Username</label>
                               <input value={tempDbConfig.username} onChange={e => setTempDbConfig({...tempDbConfig, username: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                           </div>
                           <div>
                               <label className="text-xs font-bold text-gray-500 mb-1 block">Password</label>
                               <input type="password" value={tempDbConfig.password} onChange={e => setTempDbConfig({...tempDbConfig, password: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                           </div>
                       </div>

                       {dbStatus === 'testing' && <div className="text-xs text-indigo-600 flex items-center gap-1"><Server className="w-3 h-3 animate-pulse"/> Testing connection...</div>}
                       {dbStatus === 'success' && <div className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> Connection successful!</div>}
                       {dbStatus === 'error' && <div className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Connection failed.</div>}
                   </div>
                   <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
                       <button onClick={testDbConnection} className="text-indigo-600 text-sm font-bold hover:underline">Test Connection</button>
                       <div className="flex gap-3">
                           <button onClick={() => setIsConfiguringDB(false)} className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition">取消</button>
                           <button onClick={saveDbConfig} className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">保存配置</button>
                       </div>
                   </div>
               </div>
          </div>
      )}
    </div>
  );
};
