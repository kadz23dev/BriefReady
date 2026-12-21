import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnalysisStore } from '../store/useAnalysisStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { insertBakerySample } = useAnalysisStore();

  const handleTrySample = () => {
    insertBakerySample();
    navigate('/analyze');
  };

  return (
    <div className="landing-shell">
      <div className="landing-hero-wrap">
        <nav className="landing-nav">
          <img
            src="/assets/briefready-logo.webp"
            alt="BriefReady — From a messy request to a clear, shared brief."
            className="landing-nav-logo"
          />
          <span className="landing-nav-links">
            <a href="#how">How it works</a>
            <a href="#evidence">Evidence rule</a>
            <span>No account needed</span>
          </span>
        </nav>

        <main className="landing-hero-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'flex-start' }}>
            <div style={{ fontWeight: 700, color: '#2F3CFF', fontSize: 18 }}>
              Clear scope before the first line of work.
            </div>
            <h1 className="landing-h1">
              Don’t guess what the client meant. Quote it, or ask.
            </h1>
            <p style={{ margin: 0, fontSize: 20 }}>
              BriefReady turns a messy client message into a project brief: what’s confirmed,
              what’s unclear and what’s missing.
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', width: '100%' }}>
              <button
                type="button"
                className="br-btn-primary"
                onClick={() => navigate('/analyze')}
              >
                Analyze a client message →
              </button>
              <button
                type="button"
                className="br-btn-secondary-shadow"
                onClick={handleTrySample}
              >
                Try the bakery sample
              </button>
            </div>
          </div>

          <section className="br-card" aria-label="Sample analysis preview">
            <p style={{ margin: 0, padding: '24px 16px', fontSize: 20 }}>
              “I need a website for my bakery. Make it simple and modern, and finish before 26
              January.”
            </p>
            <div
              style={{
                padding: 16,
                borderTop: '2px solid #111',
                display: 'flex',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <strong style={{ background: '#5CE08A', padding: '4px 8px', width: 112 }}>
                ✓ Confirmed
              </strong>
              <span>A bakery website</span>
            </div>
            <div
              style={{
                padding: 16,
                borderTop: '2px solid #111',
                display: 'flex',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <strong style={{ background: '#FFC53D', padding: '4px 8px', width: 112 }}>
                ? Unclear
              </strong>
              <span>“Simple and modern”: which style?</span>
            </div>
            <div
              style={{
                padding: 16,
                borderTop: '2px solid #111',
                display: 'flex',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <strong style={{ background: '#FF8B7B', padding: '4px 8px', width: 112 }}>
                ! Missing
              </strong>
              <span>Budget: not mentioned</span>
            </div>
          </section>
        </main>

        <div className="landing-3col">
          <div style={{ borderTop: '3px solid #111', paddingTop: 8 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>Who it’s for</h2>
            <p style={{ margin: 0 }}>
              Freelancers, small agencies, consultants and students taking on client work.
            </p>
          </div>
          <div style={{ borderTop: '3px solid #111', paddingTop: 8 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>Why it matters</h2>
            <p style={{ margin: 0 }}>
              Unasked questions turn into rework, disputes and unpaid extra work.
            </p>
          </div>
          <div style={{ borderTop: '3px solid #111', paddingTop: 8 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>What to do next</h2>
            <p style={{ margin: 0 }}>
              Paste the message, check the quotes, then send your client the questions.
            </p>
          </div>
        </div>
      </div>

      <section id="how" className="landing-section" style={{ background: '#FFF4E0' }}>
        <div className="landing-section-inner">
          <h2 style={{ margin: '0 0 24px', fontSize: 36 }}>
            From a vague message to a clear next step
          </h2>
          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 32,
            }}
          >
            <li className="br-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#2F3CFF' }}>1</div>
              <h3 style={{ margin: '8px 0', fontSize: 20 }}>Paste the message</h3>
              <p style={{ margin: 0 }}>Use the client’s own words. No account needed.</p>
            </li>
            <li className="br-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#2F3CFF' }}>2</div>
              <h3 style={{ margin: '8px 0', fontSize: 20 }}>Check every quote</h3>
              <p style={{ margin: 0 }}>
                See what is confirmed, unclear or missing, and correct anything wrong.
              </p>
            </li>
            <li className="br-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 36, fontWeight: 700, color: '#2F3CFF' }}>3</div>
              <h3 style={{ margin: '8px 0', fontSize: 20 }}>Send your questions</h3>
              <p style={{ margin: 0 }}>
                Copy them to your client, then update the brief with the answers.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section id="evidence" className="landing-section" style={{ background: '#FFC53D' }}>
        <div className="landing-section-inner">
          <h2 style={{ margin: '0 0 24px', fontSize: 36 }}>No quote, no “confirmed”</h2>
          <p style={{ margin: 0, fontSize: 20, maxWidth: 720 }}>
            A requirement counts as confirmed only when you can point to the words behind it. A
            matching quote shows where an item came from, not that it was read correctly, so you
            make the final call.
          </p>
        </div>
      </section>

      <section className="landing-section" style={{ background: '#FFF4E0' }}>
        <div className="landing-section-inner">
          <h2 style={{ margin: '0 0 24px', fontSize: 36 }}>
            Start the project knowing what to ask.
          </h2>
          <button
            type="button"
            className="br-btn-primary"
            style={{ minHeight: 56 }}
            onClick={() => navigate('/analyze')}
          >
            Analyze a client message →
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div style={{ maxWidth: 560 }}>
            <div className="landing-footer-logo-wrap">
              <img
                src="/assets/briefready-logo.webp"
                alt="BriefReady — From a messy request to a clear, shared brief."
                className="landing-footer-logo"
              />
            </div>
            <p style={{ margin: '12px 0 0' }}>Clear scope before the first line of work.</p>
          </div>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
            <a href="#how" style={{ color: '#fff' }}>
              How it works
            </a>
            <a href="#evidence" style={{ color: '#fff' }}>
              Evidence rule
            </a>
            <span>© 2026 BriefReady</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
