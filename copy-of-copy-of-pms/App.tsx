
import React, { useState } from 'react';
import { Layout, ViewState } from './components/Layout';
import { SystemConfigView } from './views/SystemConfigView';
import { IndicatorView } from './views/IndicatorView';
import { RuleDesignView } from './views/RuleDesignView';
import { RuleListView } from './views/RuleListView'; 
import { CalculationResultView } from './views/CalculationResultView';
import { AssessmentItemView } from './views/AssessmentItemView'; 
import { AssessmentItemListView } from './views/AssessmentItemListView'; 
import { ProcessApprovalView } from './views/ProcessApprovalView';
import { ProcessMonitorView } from './views/ProcessMonitorView';
import { TemplateManagementView } from './views/TemplateManagementView'; // NEW IMPORT
import { AppProvider } from './contexts/AppContext';

const App: React.FC = () => {
  // Default to Indicator view as it is now the starting point for data definition
  const [currentView, setCurrentView] = useState<ViewState>('layer3_indicator');

  const renderView = () => {
    switch (currentView) {
      case 'layer3_indicator':
        return <IndicatorView />;
        
      // System Config Sub-views
      case 'layer2_config_target':
        return <SystemConfigView subTab="target" />;
      case 'layer2_config_score':
        return <SystemConfigView subTab="score" />;
      case 'layer2_config_commission':
        return <SystemConfigView subTab="commission" />;
      case 'layer2_config_activity':
        return <SystemConfigView subTab="activity" />;
        
      case 'rule_list':
        return <RuleListView onNavigate={setCurrentView} />;
      case 'rule_editor':
        return <RuleDesignView onNavigate={setCurrentView} />;
        
      case 'assessment_item_setting':
        return <AssessmentItemView />;
      case 'assessment_item_list':
        return <AssessmentItemListView />; 
        
      case 'template_management': // NEW ROUTE
        return <TemplateManagementView />;

      case 'process_tasks':
        return <ProcessApprovalView mode="TASKS" />;
        
      case 'layer5_result':
        return <CalculationResultView />;
      default:
        return <IndicatorView />;
    }
  };

  return (
    <AppProvider>
      <Layout currentView={currentView} onChangeView={setCurrentView}>
        {renderView()}
      </Layout>
    </AppProvider>
  );
};

export default App;
