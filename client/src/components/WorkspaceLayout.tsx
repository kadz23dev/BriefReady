import React, { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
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
  const { toast, clearToast } = useAnalysisStore();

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
