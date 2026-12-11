import React, { useEffect, useState } from 'react';
import { MobileHeader, Sidebar } from './components/Sidebar';
import { ProgressProvider, useProgress } from './context/ProgressContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { JournalPage } from './pages/JournalPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { SoftSkillsLabPage } from './pages/SoftSkillsLabPage';
import { SpeakingPracticePage } from './pages/SpeakingPracticePage';
import { SpeechCreatorPage } from './pages/SpeechCreatorPage';
import { TrainingPage } from './pages/TrainingPage';
import { VocabularyBankPage } from './pages/VocabularyBankPage';

const AppShell: React.FC = () => {
  const { activePage } = useProgress();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activePage]);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'training':
        return <TrainingPage />;
      case 'roadmap':
        return <RoadmapPage />;
      case 'speaking':
        return <SpeakingPracticePage />;
      case 'speech-creator':
        return <SpeechCreatorPage />;
      case 'vocabulary':
        return <VocabularyBankPage />;
      case 'soft-skills':
        return <SoftSkillsLabPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'journal':
        return <JournalPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <MobileHeader onOpenMobile={() => setMobileOpen(true)} />
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
            {renderPage()}
          </main>
        </div>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ProgressProvider>
      <AppShell />
    </ProgressProvider>
  );
}

export default App;
