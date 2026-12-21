import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnalyzePage } from './pages/AnalyzePage';
import { BriefPage } from './pages/BriefPage';
import { ChecklistPage } from './pages/ChecklistPage';
import { LandingPage } from './pages/LandingPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { ResultsPage } from './pages/ResultsPage';
import { useAnalysisStore } from './store/useAnalysisStore';

export function App() {
  const { analysis, loadAnalysis } = useAnalysisStore();

  useEffect(() => {
    if (!analysis) {
      void loadAnalysis();
    }
  }, [analysis, loadAnalysis]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/analyze" element={<AnalyzePage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/brief" element={<BriefPage />} />
        <Route path="/checklist" element={<ChecklistPage />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
