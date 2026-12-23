import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BriefDocument } from '../components/brief/BriefDocument';
import { DownloadDropdown } from '../components/brief/DownloadDropdown';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { briefToMarkdownString } from '../exporters/MarkdownExporter';
import { useAnalysisStore } from '../store/useAnalysisStore';
import type { BriefSection } from '../types/analysis';
import { buildStructuredBrief } from '../utils/briefDocumentBuilder';
import { copyToClipboard } from '../utils/clipboard';

export const BriefPage: React.FC = () => {
  const navigate = useNavigate();
  const { analysis, isSaving, saveBrief, resetBrief, showToast } = useAnalysisStore();

  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('To be confirmed');
  const [sections, setSections] = useState<BriefSection[]>([]);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string>('s1');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!analysis) return;
    setTitle(analysis.brief.title);
    setClientName(analysis.brief.clientName);
    setSections(analysis.brief.sections);
    if (analysis.brief.sections[0]) {
      setActiveSectionId(analysis.brief.sections[0].id);
    }
  }, [analysis]);

  const structuredDoc = useMemo(() => {
    if (!analysis) return null;
    return buildStructuredBrief(analysis, title, clientName, sections);
  }, [analysis, title, clientName, sections]);

  const hasUnsavedChanges = useMemo(() => {
    if (!analysis) return false;
    if (title !== analysis.brief.title) return true;
    if (clientName !== analysis.brief.clientName) return true;
    if (sections.length !== analysis.brief.sections.length) return true;
    return sections.some((s, idx) => {
      const orig = analysis.brief.sections[idx];
      return !orig || s.heading !== orig.heading || s.content !== orig.content;
    });
  }, [analysis, title, clientName, sections]);

  if (!analysis || !structuredDoc) {
    return (
      <WorkspaceLayout>
        <div className="br-card" style={{ padding: 32, maxWidth: 640 }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 28 }}>No project brief yet</h1>
          <p style={{ margin: '0 0 20px' }}>
            Analyze a client message first to compile a structured project brief.
          </p>
          <button
            type="button"
            className="br-btn-primary"
            onClick={() => navigate('/analyze')}
          >
            Go to New analysis →
          </button>
        </div>
      </WorkspaceLayout>
    );
  }

  const isApproved = analysis.brief.statusLabel === 'APPROVED';

  const handleToggleStatus = async () => {
    const nextStatus = isApproved ? 'DRAFT' : 'APPROVED';
    await saveBrief({
      title: title.trim() || 'Project Brief',
      clientName: clientName.trim() || 'To be confirmed',
      statusLabel: nextStatus,
      sections,
    });
  };

  const handleSave = async () => {
    await saveBrief({
      title: title.trim() || 'Project Brief',
      clientName: clientName.trim() || 'To be confirmed',
      sections,
    });
    setEditingSectionId(null);
  };

  const handleCopyBrief = async () => {
    const md = briefToMarkdownString(structuredDoc);
    const res = await copyToClipboard(md);
    if (res.ok) {
      showToast('Complete brief copied to clipboard.', 'success');
    } else {
      showToast(res.error || 'Copy failed.', 'error');
    }
  };

  const handleScrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveSectionEdit = async (id: string, heading: string, content: string) => {
    const nextSections = sections.map((s) =>
      s.id === id ? { ...s, heading, content, edited: true } : s
    );
    setSections(nextSections);
    setEditingSectionId(null);
    await saveBrief({
      title: title.trim() || 'Project Brief',
      clientName: clientName.trim() || 'To be confirmed',
      sections: nextSections,
    });
  };

  const handleRemoveSection = async (id: string) => {
    if (sections.length <= 1) return;
    const nextSections = sections.filter((s) => s.id !== id);
    setSections(nextSections);
    setEditingSectionId(null);
    await saveBrief({
      title: title.trim() || 'Project Brief',
      clientName: clientName.trim() || 'To be confirmed',
      sections: nextSections,
    });
  };

  const handleAddSection = () => {
    const nextNum = sections.length + 1;
    const newSec: BriefSection = {
      id: `s-${Date.now()}`,
      key: `custom_${Date.now()}`,
      heading: `${nextNum}. Additional notes`,
      content: 'To be confirmed.',
    };
    setSections((prev) => [...prev, newSec]);
    setEditingSectionId(newSec.id);
    setActiveSectionId(newSec.id);
  };

  return (
    <WorkspaceLayout>
      <div className="brief-page-grid">
        {/* MIDDLE COLUMN: Title, Outstanding Box, Contents Navigation */}
        <aside className="brief-middle-col">
          <h1 style={{ margin: 0, fontSize: 30, lineHeight: 1.15 }}>Your project brief</h1>

          <div className="brief-open-box">
            <strong style={{ fontSize: 17 }}>
              {structuredDoc.openItemsCount} items still open
            </strong>
            <br />
            <Link
              to="/questions"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                minHeight: 36,
                color: '#111',
                fontWeight: 700,
                marginTop: 4,
              }}
            >
              See client questions →
            </Link>
          </div>

          <nav aria-label="Brief sections" className="brief-contents-nav">
            <strong style={{ marginBottom: 6 }}>Contents</strong>
            {structuredDoc.sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={`brief-contents-link${activeSectionId === sec.id ? ' active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleScrollToSection(sec.id);
                }}
              >
                {sec.numberLabel.replace(/\.0$/, '')}. {sec.heading}
              </a>
            ))}
          </nav>
        </aside>

        {/* RIGHT COLUMN: Action Bar + Project Requirements Report */}
        <div className="brief-right-col">
          <div className="brief-action-bar">
            <button
              type="button"
              className="br-btn-secondary"
              style={isApproved ? { background: '#00E676' } : undefined}
              onClick={() => void handleToggleStatus()}
              disabled={isSaving}
              title="Toggle brief status between DRAFT and APPROVED"
            >
              {isApproved ? '✓ Approved' : 'Mark Approved'}
            </button>

            <button
              type="button"
              className="br-btn-secondary"
              onClick={() => setConfirmReset(true)}
              disabled={isSaving}
            >
              Reset
            </button>

            <DownloadDropdown
              doc={structuredDoc}
              onSuccess={(msg) => showToast(msg, 'success')}
              onError={(msg) => showToast(msg, 'error')}
            />

            <button
              type="button"
              className="br-btn-secondary"
              style={hasUnsavedChanges ? { background: '#FFC53D' } : undefined}
              onClick={() => void handleSave()}
              disabled={isSaving}
            >
              {isSaving ? 'Saving…' : hasUnsavedChanges ? 'Save • Unsaved' : 'Save'}
            </button>

            <button
              type="button"
              className="br-btn-primary"
              style={{ minHeight: 44, padding: '0 20px', fontSize: 15 }}
              onClick={() => void handleCopyBrief()}
            >
              Copy brief
            </button>
          </div>

          <BriefDocument
            doc={structuredDoc}
            rawSections={sections}
            editingSectionId={editingSectionId}
            onTitleChange={setTitle}
            onClientNameChange={setClientName}
            onStartEditSection={(id) => {
              setEditingSectionId(id);
              setActiveSectionId(id);
            }}
            onSaveEditSection={(id, heading, content) =>
              void handleSaveSectionEdit(id, heading, content)
            }
            onCancelEditSection={() => setEditingSectionId(null)}
            onRemoveSection={(id) => void handleRemoveSection(id)}
            onAddSection={handleAddSection}
          />
        </div>
      </div>

      {confirmReset && (
        <div
          className="br-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm brief reset"
        >
          <div className="br-modal">
            <h2 style={{ margin: 0, fontSize: 22 }}>Reset project brief?</h2>
            <p style={{ margin: 0 }}>
              This will discard manual brief edits and restore the last generated version from your
              current requirements.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="br-btn-secondary"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="br-btn-primary"
                onClick={async () => {
                  await resetBrief();
                  setEditingSectionId(null);
                  setConfirmReset(false);
                }}
              >
                Confirm reset
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};
