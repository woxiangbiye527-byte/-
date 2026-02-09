
import React, { useState } from 'react';
import { Settings, Target, Layers, PieChart, LogOut, Calculator, Gift, FileText, CheckSquare, ClipboardList, Puzzle, Network, List, Edit3, GitMerge, Users, LayoutTemplate } from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';

export type ViewState = 
  | 'layer2_config_target' 
  | 'layer2_config_score' 
  | 'layer2_config_commission' 
  | 'layer2_config_activity'
  | 'layer3_indicator' 
  | 'rule_list'      
  | 'rule_editor'    
  | 'assessment_item_setting'
  | 'assessment_item_list'
  | 'template_management' // NEW
  | 'process_tasks'      
  | 'layer5_result';

interface LayoutProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  children: React.ReactNode;
}

const NavItem = ({ 
  active, 
  icon: Icon, 
  label, 
  subLabel,
  onClick,
  indent = false
}: { 
  active: boolean; 
  icon: React.ElementType; 
  label: string; 
  subLabel?: string;
  onClick: () => void;
  indent?: boolean;
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors duration-150 border-l-4 ${
      active 
        ? 'bg-indigo-50 text-indigo-700 border-indigo-600' 
        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900 border-transparent'
    } ${indent ? 'pl-8' : ''}`}
  >
    <Icon className={`w-5 h-5 flex-shrink-0 ${active ? 'text-indigo-600' : 'text-gray-400'}`} />
    <div>
      <div className={`text-sm ${active ? 'font-bold' : 'font-medium'}`}>{label}</div>
      {subLabel && <div className={`text-xs ${active ? 'text-indigo-400' : 'text-gray-400'}`}>{subLabel}</div>}
    </div>
  </button>
);

export const Layout: React.FC<LayoutProps> = ({ currentView, onChangeView, children }) => {
  const { setEditingRuleId } = useAppContext();
  
  const [isConfigExpanded, setIsConfigExpanded] = useState(
    currentView.startsWith('layer2_config')
  );
  const [isAssessmentExpanded, setIsAssessmentExpanded] = useState(
    currentView.startsWith('assessment_item')
  );

  const viewLabels: Record<ViewState, string> = {
    layer2_config_target: 'L2: 目标配置中心',
    layer2_config_score: 'L2: 评分申请中心',
    layer2_config_commission: 'L2: 提成配置中心',
    layer2_config_activity: 'L2: 活动配置中心',
    layer3_indicator: 'L3: 指标定义与管理',
    rule_list: 'L4: 规则列表',
    rule_editor: 'L4: 规则编辑器',
    assessment_item_setting: '考核项设置',
    assessment_item_list: '考核项列表',
    template_management: '绩效模板管理', // NEW
    process_tasks: '审批评分',
    layer5_result: 'L5: 展示与执行层'
  };

  const toggleConfig = () => setIsConfigExpanded(!isConfigExpanded);
  const toggleAssessment = () => setIsAssessmentExpanded(!isAssessmentExpanded);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col fixed h-full z-10">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
            <span className="text-white font-bold text-xl">P</span>
          </div>
          <span className="text-gray-900 font-bold text-lg tracking-tight">绩效管理系统</span>
        </div>

        <nav className="flex-1 py-6 space-y-1 overflow-y-auto">
          {/* L3 Indicator (Data Foundation) */}
          <NavItem 
            active={currentView === 'layer3_indicator'} 
            icon={Target} 
            label="指标定义" 
            subLabel="Metrics & SQL"
            onClick={() => onChangeView('layer3_indicator')} 
          />

          {/* L2 System Config Group */}
          <div>
            <button 
              onClick={toggleConfig}
              className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors duration-150 border-l-4 border-transparent ${
                currentView.startsWith('layer2_config') ? 'text-indigo-900' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
               <div className="flex items-center gap-3">
                  <Settings className={`w-5 h-5 flex-shrink-0 ${currentView.startsWith('layer2_config') ? 'text-indigo-600' : 'text-gray-400'}`} />
                  <div>
                    <div className="text-sm font-bold">系统配置</div>
                    <div className="text-xs text-gray-400">Configuration</div>
                  </div>
               </div>
            </button>

            {isConfigExpanded && (
              <div className="bg-gray-50/50">
                 <NavItem 
                    active={currentView === 'layer2_config_target'} 
                    icon={Target} 
                    label="目标配置" 
                    onClick={() => onChangeView('layer2_config_target')} 
                    indent
                  />
                  <NavItem 
                    active={currentView === 'layer2_config_score'} 
                    icon={FileText} 
                    label="评分申请" 
                    onClick={() => onChangeView('layer2_config_score')} 
                    indent
                  />
                  <NavItem 
                    active={currentView === 'layer2_config_commission'} 
                    icon={Calculator} 
                    label="提成配置" 
                    onClick={() => onChangeView('layer2_config_commission')} 
                    indent
                  />
                  <NavItem 
                    active={currentView === 'layer2_config_activity'} 
                    icon={Gift} 
                    label="活动配置" 
                    onClick={() => onChangeView('layer2_config_activity')} 
                    indent
                  />
              </div>
            )}
          </div>

          {/* Assessment Management Group (Independent) */}
          <div>
             <button 
              onClick={toggleAssessment}
              className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors duration-150 border-l-4 border-transparent ${
                currentView.startsWith('assessment_item') ? 'text-indigo-900' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
               <div className="flex items-center gap-3">
                  <ClipboardList className={`w-5 h-5 flex-shrink-0 ${currentView.startsWith('assessment_item') ? 'text-indigo-600' : 'text-gray-400'}`} />
                  <div>
                    <div className="text-sm font-bold">考核项管理</div>
                    <div className="text-xs text-gray-400">Assessment Items</div>
                  </div>
               </div>
            </button>

            {isAssessmentExpanded && (
              <div className="bg-gray-50/50">
                  <NavItem 
                    active={currentView === 'assessment_item_setting'} 
                    icon={Settings} 
                    label="考核项设置" 
                    onClick={() => onChangeView('assessment_item_setting')} 
                    indent
                  />
                  <NavItem 
                    active={currentView === 'assessment_item_list'} 
                    icon={List} 
                    label="考核项列表" 
                    onClick={() => onChangeView('assessment_item_list')} 
                    indent
                  />
              </div>
            )}
          </div>

          {/* L4 Rule List (Flattened to Top Level) */}
          <NavItem 
            active={currentView === 'rule_list' || currentView === 'rule_editor'} 
            icon={Layers} 
            label="规则列表" 
            subLabel="Rule Engine"
            onClick={() => onChangeView('rule_list')} 
          />

          {/* NEW: Template Management (Replaces old Process menu) */}
          <NavItem 
            active={currentView === 'template_management'} 
            icon={LayoutTemplate} 
            label="绩效模板管理" 
            subLabel="Process & Targets"
            onClick={() => onChangeView('template_management')} 
          />

          {/* Approval Tasks (Top Level) */}
          <NavItem 
            active={currentView === 'process_tasks'} 
            icon={CheckSquare} 
            label="审批评分" 
            subLabel="Approval Tasks"
            onClick={() => onChangeView('process_tasks')} 
          />

          <NavItem 
            active={currentView === 'layer5_result'} 
            icon={PieChart} 
            label="结果报表" 
            subLabel="Execution Result"
            onClick={() => onChangeView('layer5_result')} 
          />
        </nav>

        <div className="p-4 border-t border-gray-100">
          <button className="flex items-center gap-3 w-full px-2 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
            <LogOut className="w-4 h-4" />
            退出登录
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {viewLabels[currentView]}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Architecture View: {currentView}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                Admin
              </div>
              <div className="text-sm">
                <p className="font-medium text-gray-900">系统管理员</p>
              </div>
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
};
