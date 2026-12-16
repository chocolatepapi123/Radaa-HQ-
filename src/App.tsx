import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { BusinessPage } from './components/pages/BusinessPage';
import { CampaignsPage } from './components/pages/CampaignsPage';
import { CommunityPage } from './components/pages/CommunityPage';
import { ContentStudioPage } from './components/pages/ContentStudioPage';
import { DashboardPage } from './components/pages/DashboardPage';
import { NotesPage } from './components/pages/NotesPage';
import { PartnershipsPage } from './components/pages/PartnershipsPage';
import { PlannerPage } from './components/pages/PlannerPage';
import { ProductPage } from './components/pages/ProductPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { StrategyPage } from './components/pages/StrategyPage';
import { TasksPage } from './components/pages/TasksPage';
import { GrowthProvider, useGrowth } from './store/useGrowthStore';

function ActivePage() {
  const { activeSection } = useGrowth();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardPage />;
    case 'strategy':
      return <StrategyPage />;
    case 'community':
      return <CommunityPage />;
    case 'content':
      return <ContentStudioPage />;
    case 'planner':
      return <PlannerPage />;
    case 'campaigns':
      return <CampaignsPage />;
    case 'partnerships':
      return <PartnershipsPage />;
    case 'product':
      return <ProductPage />;
    case 'business':
      return <BusinessPage />;
    case 'tasks':
      return <TasksPage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'notes':
      return <NotesPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <GrowthProvider>
        <AppShell>
          <ActivePage />
        </AppShell>
      </GrowthProvider>
    </ErrorBoundary>
  );
}
