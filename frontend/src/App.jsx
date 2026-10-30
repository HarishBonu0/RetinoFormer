import React from 'react';
import './styles/design-tokens.css';
import './styles/global.css';
import './styles/components.css';
import { LanguageProvider } from './i18n/LanguageContext';
import { AppStateProvider } from './context/AppStateContext';
import { AuthProvider } from './context/AuthContext';
import { Router } from './router';
import Header from './components/Header';
import Footer from './components/Footer';
import GuidedTour from './components/GuidedTour';
import HelpPanel from './components/HelpPanel';
import AuthModal from './components/AuthModal';

// Pages
import HomePage from './pages/HomePage';
import AnalyzePage from './pages/AnalyzePage';
import ResultPage from './pages/ResultPage';
import EyeExplorerPage from './pages/EyeExplorerPage';
import BodyExplorerPage from './pages/BodyExplorerPage';
import LearnPage from './pages/LearnPage';
import AboutPage from './pages/AboutPage';
import SpecialistPage from './pages/SpecialistPage';
import HistoryPage from './pages/HistoryPage';

const routes = [
  { path: '#/', component: HomePage },
  { path: '#/analyze', component: AnalyzePage },
  { path: '#/result', component: ResultPage },
  { path: '#/eye-explorer', component: EyeExplorerPage },
  { path: '#/body-explorer', component: BodyExplorerPage },
  { path: '#/learn', component: LearnPage },
  { path: '#/about', component: AboutPage },
  { path: '#/specialist', component: SpecialistPage },
  { path: '#/history', component: HistoryPage },
];

export default function App() {
  return (
    <LanguageProvider>
      <AppStateProvider>
        <AuthProvider>
          <div className="app-container">
            <Header />
            <main className="page-content">
              <Router routes={routes} />
            </main>
            <Footer />
            <GuidedTour />
            <HelpPanel />
            <AuthModal />
          </div>
        </AuthProvider>
      </AppStateProvider>
    </LanguageProvider>
  );
}
