import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { useAnalysisStore } from '../store/useAnalysisStore';
import type { ClientQuestion, QuestionPriority } from '../types/analysis';
import { copyToClipboard } from '../utils/clipboard';

export const QuestionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { analysis, isSaving, updateQuestion, deleteQuestion, showToast } = useAnalysisStore();

  const [editing, setEditing] = useState<ClientQuestion | null>(null);
  const [editText, setEditText] = useState('');
  const [editPriority, setEditPriority] = useState<QuestionPriority>('IMPORTANT');
  const [editReason, setEditReason] = useState('');

  const { critical, important, optional } = useMemo(() => {
    const c: ClientQuestion[] = [];
    const imp: ClientQuestion[] = [];
    const opt: ClientQuestion[] = [];
    for (const q of analysis?.questions ?? []) {
      if (q.priority === 'CRITICAL') c.push(q);
      else if (q.priority === 'IMPORTANT') imp.push(q);
      else opt.push(q);
    }
    return { critical: c, important: imp, optional: opt };
  }, [analysis?.questions]);

  if (!analysis) {
    return (
      <WorkspaceLayout>
        <div className="br-card" style={{ padding: 32, maxWidth: 640 }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 28 }}>No client questions yet</h1>
          <p style={{ margin: '0 0 20px' }}>
            Analyze a client message first to generate prioritized questions.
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

  // Grouped in single useMemo pass above

  const handleCopyOne = async (text: string) => {
    const res = await copyToClipboard(text);
    if (res.ok) showToast('Question copied.', 'success');
    else showToast(res.error || 'Copy failed.', 'error');
  };

  const handleCopyAll = async () => {
    if (analysis.questions.length === 0) {
      showToast('No questions to copy.', 'info');
      return;
    }
    const ordered = [...critical, ...important, ...optional];
    const formatted = ordered.map((q, idx) => `${idx + 1}. [${q.priority}] ${q.text}`).join('\n');
    const res = await copyToClipboard(formatted);
    if (res.ok) showToast('All client questions copied.', 'success');
    else showToast(res.error || 'Copy failed.', 'error');
  };

  const openEdit = (q: ClientQuestion) => {
    setEditing(q);
    setEditText(q.text);
    setEditPriority(q.priority);
    setEditReason(q.reason);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editText.trim()) return;
    await updateQuestion(editing.id, {
      text: editText.trim(),
      priority: editPriority,
      reason: editReason.trim(),
    });
    setEditing(null);
  };

  const renderGroup = (
    heading: string,
    bg: string,
    items: ClientQuestion[]
  ) => (
    <section className="br-card">
      <h2 style={{ margin: 0, padding: '8px 16px', fontSize: 18, background: bg }}>
        {heading} ({items.length})
      </h2>
      {items.length === 0 ? (
        <div style={{ padding: 16, borderTop: '2px solid #111', color: '#333' }}>
          No questions in this priority group.
        </div>
      ) : (
        items.map((q) => (
          <div
            key={q.id}
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              padding: '10px 16px',
              borderTop: '2px solid #111',
            }}
          >
            <div style={{ flex: 1 }}>
              <div>{q.text}</div>
              {q.reason && (
                <div style={{ fontSize: 13, color: '#333', marginTop: 2 }}>{q.reason}</div>
              )}
            </div>
            <button
              type="button"
              className="br-btn-link"
              aria-label={`Copy: ${q.text}`}
              onClick={() => void handleCopyOne(q.text)}
            >
              Copy
            </button>
            <button
              type="button"
              className="br-icon-btn"
              aria-label="Edit or delete question"
              onClick={() => openEdit(q)}
            >
              ⋯
            </button>
          </div>
        ))
      )}
    </section>
  );

  return (
    <WorkspaceLayout>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <h1 style={{ margin: 0 }}>Questions for your client</h1>
        <button
          type="button"
          className="br-btn-primary"
          onClick={() => void handleCopyAll()}
        >
          Copy all
        </button>
      </div>

      {renderGroup('Critical', '#FF8B7B', critical)}
      {renderGroup('Important', '#FFC53D', important)}
      {renderGroup('Optional', '#FFFFFF', optional)}

      {editing && (
        <div className="br-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit question">
          <form className="br-modal" onSubmit={handleSaveEdit}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Edit client question</h2>
            <label>
              <strong>Question</strong>
              <textarea
                className="br-textarea"
                rows={3}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                required
              />
            </label>
            <label>
              <strong>Priority</strong>
              <select
                className="br-select"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as QuestionPriority)}
              >
                <option value="CRITICAL">Critical</option>
                <option value="IMPORTANT">Important</option>
                <option value="OPTIONAL">Optional</option>
              </select>
            </label>
            <label>
              <strong>Why it matters</strong>
              <input
                className="br-input"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
              />
            </label>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                className="br-btn-secondary"
                style={{ background: '#FF8B7B' }}
                disabled={isSaving}
                onClick={async () => {
                  await deleteQuestion(editing.id);
                  setEditing(null);
                }}
              >
                Delete
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="br-btn-secondary"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="br-btn-primary" disabled={isSaving}>
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </WorkspaceLayout>
  );
};
