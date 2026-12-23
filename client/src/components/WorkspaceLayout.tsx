import React, { useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAnalysisStore } from '../store/useAnalysisStore';

interface WorkspaceLayoutProps {
  children: React.ReactNode;
}

const DESKTOP_LINKS = [
  { to: '/analyze', label: '1. New analysis' },
  { to: '/results', label: '2. Results' },
  { to: '/brief', label: '3. My brief' },
  { to: '/checklist', label: '4. Checklist' },
  { to: '/questions', label: '5. Questions' },
];

const MOBILE_TABS = [
  { to: '/analyze', label: 'New' },
  { to: '/results', label: 'Results' },
  { to: '/brief', label: 'Brief' },
  { to: '/checklist', label: 'Tasks' },
  { to: '/questions', label: 'Ask' },
];

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const {
    analysis,
    recentAnalyses,
    isSaving,
    loadAnalysis,
    toast,
    clearToast,
    showToast,
  } = useAnalysisStore();

  const handleSwitchProject = async (selectedId: string) => {
    if (!selectedId || selectedId === analysis?.id) return;
    const loaded = await loadAnalysis(selectedId);
    if (loaded) {
      showToast(`Loaded "${loaded.brief.title}"`, 'info');
      navigate('/results');
    }
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clearToast, 3200);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  return (
    <div className="workspace-shell">
      <nav className="workspace-sidebar" aria-label="Workspace navigation">
        <Link to="/" className="workspace-brand" aria-label="BriefReady Home">
          <img
            src="/assets/briefready-logo.webp"
            alt="BriefReady — From a messy request to a clear, shared brief."
            className="workspace-brand-logo"
          />
        </Link>
        {DESKTOP_LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `workspace-nav-link${isActive ? ' active' : ''}`
            }
          >
            {item.label}
          </NavLink>
        ))}

        {recentAnalyses.length > 0 && (
          <div
            style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: '2px solid #111',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <label
              htmlFor="recent-projects-select"
              style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase' }}
            >
              Recent projects ({recentAnalyses.length})
            </label>
            <select
              id="recent-projects-select"
              aria-label="Switch recent project"
              className="br-select"
              disabled={isSaving}
              value={analysis?.id ?? ''}
              onChange={(e) => void handleSwitchProject(e.target.value)}
              style={{ fontSize: 13, minHeight: 38, padding: '6px 8px' }}
            >
              {!analysis && <option value="">Select a project…</option>}
              {recentAnalyses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </nav>

      <header className="workspace-mobile-header">
        <Link to="/" className="workspace-mobile-brand" aria-label="BriefReady Home">
          <img
            src="/assets/briefready-logo.webp"
            alt="BriefReady — From a messy request to a clear, shared brief."
            className="workspace-mobile-brand-logo"
          />
        </Link>
        <nav className="workspace-mobile-tabs" aria-label="Mobile navigation">
          {MOBILE_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `workspace-mobile-tab${isActive ? ' active' : ''}`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="workspace-main">{children}</main>

      {toast && (
        <div role="status" className={`br-toast ${toast.tone}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};
