import React from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { MAX_REQUEST_CHARS, useAnalysisStore } from '../store/useAnalysisStore';
import type { ProjectType } from '../types/analysis';

export const AnalyzePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    draftRequest,
    projectType,
    isAnalyzing,
    error,
    setDraftRequest,
    setProjectType,
    insertBakerySample,
    clearDraft,
    analyzeRequest,
  } = useAnalysisStore();

  const handleAnalyze = async () => {
    const result = await analyzeRequest();
    if (result) {
      navigate('/results');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleAnalyze();
    }
  };

  return (
    <WorkspaceLayout>
      <div
        style={{
          maxWidth: 780,
          width: '100%',
          alignSelf: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0 }}>New analysis</h1>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: '#FF8B7B',
              border: '2px solid #111',
              padding: '12px 16px',
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        <section className="br-card">
          <label
            htmlFor="client-request-input"
            style={{
              display: 'block',
              padding: '16px 24px',
              fontFamily: 'var(--font-display)',
              fontSize: 17,
              fontWeight: 600,
              letterSpacing: '-0.015em',
              borderBottom: '2px solid #111',
            }}
          >
            Step 1: Paste the client’s message exactly as received
          </label>

          <div style={{ padding: '8px 24px 0' }}>
            <button
              type="button"
              className="br-btn-link"
              aria-label="Use the bakery sample"
              onClick={insertBakerySample}
            >
              New here? Fill in the bakery sample
            </button>
          </div>

          <div style={{ padding: '16px 24px 24px' }}>
            <textarea
              id="client-request-input"
              value={draftRequest}
              onChange={(e) => setDraftRequest(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={MAX_REQUEST_CHARS}
              placeholder="Example: I need a modern website for my restaurant with online ordering…"
              style={{
                width: '100%',
                height: 200,
                padding: 16,
                border: '2px solid #111',
                borderRadius: 0,
                font: "400 16px/1.55 var(--font-body)",
                resize: 'vertical',
              }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                alignItems: 'center',
                marginTop: 8,
                flexWrap: 'wrap',
              }}
            >
              <span className="br-meta">
                Only paste what you may share. Deterministic quote verification runs locally.
              </span>
              <span
                className="br-badge"
                style={{
                  background: '#FFF4E0',
                  border: '1px solid #111',
                  padding: '2px 8px',
                }}
              >
                {draftRequest.length.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              padding: '16px 24px',
              borderTop: '2px solid #111',
            }}
          >
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              <span>Project type</span>
              <select
                aria-label="Project type"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value as ProjectType)}
                className="br-select"
                style={{ width: 'auto', minHeight: 44, fontWeight: 600 }}
              >
                <option value="website">Website</option>
                <option value="ecommerce">E-commerce</option>
                <option value="mobile">Mobile App</option>
                <option value="uiux">UI/UX Design</option>
                <option value="software">Software Development</option>
                <option value="general">General Project</option>
              </select>
            </label>

            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="br-btn-secondary"
                onClick={clearDraft}
                disabled={isAnalyzing || draftRequest.length === 0}
              >
                Clear
              </button>
              <button
                type="button"
                className="br-btn-primary"
                onClick={() => void handleAnalyze()}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? 'Analyzing…' : 'Analyze request'}
              </button>
            </div>
          </div>
        </section>

        <p style={{ margin: 0, textAlign: 'center', color: '#333' }}>
          Tip: include what they need, key features, any deadline and who provides what. (Ctrl+Enter
          to analyze)
        </p>
      </div>
    </WorkspaceLayout>
  );
};
