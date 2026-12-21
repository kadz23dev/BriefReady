import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { useAnalysisStore } from '../store/useAnalysisStore';
import type {
  ConfirmedRequirement,
  MissingRequirement,
  RequirementCategory,
  RequirementStatus,
  UnclearRequirement,
} from '../types/analysis';

type EditableItem =
  | { kind: 'CONFIRMED'; item: ConfirmedRequirement }
  | { kind: 'UNCLEAR'; item: UnclearRequirement }
  | { kind: 'MISSING'; item: MissingRequirement };

interface TextSegment {
  text: string;
  type: 'plain' | 'confirmed' | 'unclear';
  isFocused: boolean;
}

function buildHighlightedSegments(
  source: string,
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  focusedQuote: string | null
): TextSegment[] {
  if (!source) return [];
  const spans: Array<{ start: number; end: number; type: 'confirmed' | 'unclear'; quote: string }> = [];
  const lower = source.toLowerCase();

  const collect = (quote: string, type: 'confirmed' | 'unclear') => {
    const q = quote.trim();
    if (!q || q === 'Not mentioned in the original request.') return;
    const idx = lower.indexOf(q.toLowerCase());
    if (idx !== -1) {
      spans.push({ start: idx, end: idx + q.length, type, quote: q });
    }
  };

  for (const c of confirmed) if (c.verified) collect(c.quote, 'confirmed');
  for (const u of unclear) if (u.verified) collect(u.quote, 'unclear');

  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start < cursor) continue;
    if (span.start > cursor) {
      segments.push({ text: source.slice(cursor, span.start), type: 'plain', isFocused: false });
    }
    const isFocused =
      !!focusedQuote && span.quote.toLowerCase() === focusedQuote.trim().toLowerCase();
    segments.push({
      text: source.slice(span.start, span.end),
      type: span.type,
      isFocused,
    });
    cursor = span.end;
  }
  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor), type: 'plain', isFocused: false });
  }
  return segments;
}

export const ResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    analysis,
    isSaving,
    highlightedQuote,
    setHighlightedQuote,
    addRequirement,
    updateRequirement,
    deleteRequirement,
  } = useAnalysisStore();

  const [openSections, setOpenSections] = useState({
    unclear: true,
    missing: true,
    confirmed: true,
  });
  const [editing, setEditing] = useState<EditableItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Edit form state
  const [editTitle, setEditTitle] = useState('');
  const [editDetail, setEditDetail] = useState('');
  const [editQuote, setEditQuote] = useState('');
  const [editQuestion, setEditQuestion] = useState('');
  const [editStatus, setEditStatus] = useState<RequirementStatus>('CONFIRMED');
  const [editCategory, setEditCategory] = useState<RequirementCategory>('deliverable');

  // Add form state
  const [addStatus, setAddStatus] = useState<RequirementStatus>('CONFIRMED');
  const [addTitle, setAddTitle] = useState('');
  const [addDetail, setAddDetail] = useState('');
  const [addQuote, setAddQuote] = useState('');
  const [addQuestion, setAddQuestion] = useState('');

  const segments = useMemo(() => {
    if (!analysis) return [];
    return buildHighlightedSegments(
      analysis.originalRequest,
      analysis.requirements.confirmed,
      analysis.requirements.unclear,
      highlightedQuote
    );
  }, [analysis, highlightedQuote]);

  if (!analysis) {
    return (
      <WorkspaceLayout>
        <div className="br-card" style={{ padding: 32, maxWidth: 640 }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 28 }}>No analysis yet</h1>
          <p style={{ margin: '0 0 20px' }}>
            Paste a client message first to see confirmed, unclear, and missing requirements.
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

  const { confirmed, unclear, missing } = analysis.requirements;
  const toResolveCount = unclear.length + missing.length;
  const totalCount = confirmed.length + unclear.length + missing.length;

  const openEditModal = (item: EditableItem) => {
    setEditing(item);
    setEditStatus(item.kind);
    setEditTitle(item.item.title);
    if (item.kind === 'CONFIRMED') {
      setEditDetail(item.item.description);
      setEditQuote(item.item.quote);
      setEditCategory(item.item.category);
      setEditQuestion('');
    } else if (item.kind === 'UNCLEAR') {
      setEditDetail(item.item.reason);
      setEditQuote(item.item.quote);
      setEditQuestion(item.item.suggestedQuestion);
      setEditCategory('other');
    } else {
      setEditDetail(item.item.whyItMatters);
      setEditQuote('');
      setEditQuestion(item.item.suggestedQuestion);
      setEditCategory('other');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editTitle.trim()) return;
    await updateRequirement(editing.item.id, {
      title: editTitle.trim(),
      status: editStatus,
      category: editCategory,
      description: editStatus === 'CONFIRMED' ? editDetail.trim() : undefined,
      reason: editStatus === 'UNCLEAR' ? editDetail.trim() : undefined,
      whyItMatters: editStatus === 'MISSING' ? editDetail.trim() : undefined,
      quote: editStatus !== 'MISSING' ? editQuote.trim() : undefined,
      suggestedQuestion: editStatus !== 'CONFIRMED' ? editQuestion.trim() : undefined,
    });
    setEditing(null);
  };

  const handleDeleteEdit = async () => {
    if (!editing) return;
    await deleteRequirement(editing.item.id);
    setEditing(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addTitle.trim()) return;
    await addRequirement({
      status: addStatus,
      title: addTitle.trim(),
      description: addStatus === 'CONFIRMED' ? addDetail.trim() : undefined,
      reason: addStatus !== 'CONFIRMED' ? addDetail.trim() : undefined,
      quote: addStatus !== 'MISSING' ? addQuote.trim() : undefined,
      suggestedQuestion: addStatus !== 'CONFIRMED' ? addQuestion.trim() : undefined,
    });
    setAddTitle('');
    setAddDetail('');
    setAddQuote('');
    setAddQuestion('');
    setShowAddModal(false);
  };

  const focusQuote = (quote: string) => {
    setHighlightedQuote(quote);
    const el = document.getElementById('original-request-box');
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <WorkspaceLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
        <h1 style={{ margin: 0 }}>
          {toResolveCount} items to resolve before you start{' '}
          <span className="br-meta">
            ({totalCount} total requirements)
          </span>
        </h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="br-btn-secondary"
            onClick={() => setShowAddModal(true)}
          >
            Add requirement
          </button>
          <button
            type="button"
            className="br-btn-secondary"
            onClick={() => navigate('/brief')}
          >
            Create brief
          </button>
          <button
            type="button"
            className="br-btn-primary"
            onClick={() => navigate('/questions')}
          >
            Get client questions →
          </button>
        </div>
      </div>

      <section id="original-request-box" className="br-card">
        <div
          style={{
            padding: '8px 16px',
            borderBottom: '2px solid #111',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16 }}>Original client request</h2>
          <span className="br-meta">
            Solid green: confirmed · Wavy amber: unclear (click an item below to highlight)
          </span>
        </div>
        <p style={{ margin: 0, padding: 16, fontSize: 19, lineHeight: 1.85 }}>
          {segments.map((seg, i) => {
            if (seg.type === 'confirmed') {
              return (
                <mark
                  key={i}
                  className={`mark-confirmed${seg.isFocused ? ' mark-focused' : ''}`}
                >
                  {seg.text}
                </mark>
              );
            }
            if (seg.type === 'unclear') {
              return (
                <mark
                  key={i}
                  className={`mark-unclear${seg.isFocused ? ' mark-focused' : ''}`}
                >
                  {seg.text}
                </mark>
              );
            }
            return <React.Fragment key={i}>{seg.text}</React.Fragment>;
          })}
        </p>
      </section>

      {(analysis.requirements.contradictions?.length ?? 0) > 0 && (
        <section className="br-card" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: 16,
              fontSize: 15,
              fontWeight: 700,
              color: '#111',
              background: '#FF8B7B',
              borderBottom: '2px solid #111',
            }}
          >
            ! Conflicts for review ({analysis.requirements.contradictions?.length ?? 0})
          </div>
          {(analysis.requirements.contradictions ?? []).map((conflict) => (
            <div
              key={conflict.id}
              style={{
                padding: 16,
                borderTop: '2px solid #111',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <strong>{conflict.title}</strong>
              <span style={{ fontSize: 14 }}>{conflict.description}</span>
              <div style={{ fontSize: 13, color: '#222' }}>
                <div>
                  Statement A ({conflict.verificationStatusA ?? 'UNVERIFIED'}): “{conflict.quoteA}”
                </div>
                <div>
                  Statement B ({conflict.verificationStatusB ?? 'UNVERIFIED'}): “{conflict.quoteB}”
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="results-grid">
        {/* UNCLEAR */}
        <section className="br-card" style={{ overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setOpenSections((s) => ({ ...s, unclear: !s.unclear }))}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: 16,
              fontSize: 15,
              fontWeight: 700,
              color: '#111',
              background: '#FFC53D',
              border: 0,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>? Unclear ({unclear.length})</span>
            <span>{openSections.unclear ? '▾' : '▸'}</span>
          </button>
          {openSections.unclear &&
            (unclear.length === 0 ? (
              <div style={{ padding: 16, borderTop: '2px solid #111', color: '#333' }}>
                No unclear items.
              </div>
            ) : (
              unclear.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: '10px 16px',
                    borderTop: '2px solid #111',
                  }}
                >
                  <div
                    style={{ flex: 1, cursor: item.verified ? 'pointer' : 'default' }}
                    onClick={() => item.verified && focusQuote(item.quote)}
                  >
                    <strong>{item.title}</strong>
                    <div style={{ color: '#333', fontSize: 14 }}>{item.reason}</div>
                    <div style={{ color: '#111', fontSize: 13, marginTop: 2 }}>
                      “{item.quote}”
                      {!item.verified && (
                        <span
                          style={{
                            marginLeft: 6,
                            background: '#FF8B7B',
                            padding: '1px 5px',
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          Unverified quote
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="br-icon-btn"
                    aria-label={`Edit or delete ${item.title}`}
                    onClick={() => openEditModal({ kind: 'UNCLEAR', item })}
                  >
                    ⋯
                  </button>
                </div>
              ))
            ))}
        </section>

        {/* MISSING */}
        <section className="br-card" style={{ overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setOpenSections((s) => ({ ...s, missing: !s.missing }))}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: 16,
              fontSize: 15,
              fontWeight: 700,
              color: '#111',
              background: '#FF8B7B',
              border: 0,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>! Missing ({missing.length})</span>
            <span>{openSections.missing ? '▾' : '▸'}</span>
          </button>
          {openSections.missing &&
            (missing.length === 0 ? (
              <div style={{ padding: 16, borderTop: '2px solid #111', color: '#333' }}>
                No missing items.
              </div>
            ) : (
              missing.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: '10px 16px',
                    borderTop: '2px solid #111',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <strong>{item.title}</strong>
                    <div style={{ color: '#333', fontSize: 14 }}>{item.whyItMatters}</div>
                  </div>
                  <button
                    type="button"
                    className="br-icon-btn"
                    aria-label={`Edit or delete ${item.title}`}
                    onClick={() => openEditModal({ kind: 'MISSING', item })}
                  >
                    ⋯
                  </button>
                </div>
              ))
            ))}
        </section>

        {/* CONFIRMED */}
        <section className="br-card" style={{ overflow: 'hidden' }}>
          <button
            type="button"
            onClick={() => setOpenSections((s) => ({ ...s, confirmed: !s.confirmed }))}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: 16,
              fontSize: 15,
              fontWeight: 700,
              color: '#111',
              background: '#5CE08A',
              border: 0,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>✓ Confirmed ({confirmed.length})</span>
            <span>{openSections.confirmed ? '▾' : '▸'}</span>
          </button>
          {openSections.confirmed &&
            (confirmed.length === 0 ? (
              <div style={{ padding: 16, borderTop: '2px solid #111', color: '#333' }}>
                No confirmed requirements yet.
              </div>
            ) : (
              confirmed.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: '10px 16px',
                    borderTop: '2px solid #111',
                  }}
                >
                  <div
                    style={{ flex: 1, cursor: item.verified ? 'pointer' : 'default' }}
                    onClick={() => item.verified && focusQuote(item.quote)}
                  >
                    <strong>{item.title}</strong>
                    <div style={{ color: '#333', fontSize: 14 }}>“{item.quote}”</div>
                    <div style={{ fontSize: 12, color: '#333', marginTop: 2 }}>
                      {item.category}
                      {!item.verified && (
                        <span
                          style={{
                            marginLeft: 6,
                            background: '#FF8B7B',
                            padding: '1px 5px',
                            fontWeight: 700,
                          }}
                        >
                          Needs review (unverified quote)
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="br-icon-btn"
                    aria-label={`Edit or delete ${item.title}`}
                    onClick={() => openEditModal({ kind: 'CONFIRMED', item })}
                  >
                    ⋯
                  </button>
                </div>
              ))
            ))}
        </section>
      </div>

      {/* Edit Requirement Modal */}
      {editing && (
        <div className="br-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit requirement">
          <form className="br-modal" onSubmit={handleSaveEdit}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Edit requirement</h2>
            <label>
              <strong>Title</strong>
              <input
                className="br-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </label>
            <label>
              <strong>Classification</strong>
              <select
                className="br-select"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as RequirementStatus)}
              >
                <option value="CONFIRMED">Confirmed</option>
                <option value="UNCLEAR">Unclear</option>
                <option value="MISSING">Missing</option>
              </select>
            </label>
            {editStatus === 'CONFIRMED' && (
              <label>
                <strong>Category</strong>
                <select
                  className="br-select"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as RequirementCategory)}
                >
                  <option value="deliverable">Deliverable</option>
                  <option value="functionality">Functionality</option>
                  <option value="content">Content</option>
                  <option value="timeline">Timeline</option>
                  <option value="budget">Budget</option>
                  <option value="responsibility">Responsibility</option>
                  <option value="technical">Technical</option>
                  <option value="other">Other</option>
                </select>
              </label>
            )}
            <label>
              <strong>
                {editStatus === 'CONFIRMED'
                  ? 'Description'
                  : editStatus === 'UNCLEAR'
                    ? 'Why it is unclear'
                    : 'Why it matters'}
              </strong>
              <textarea
                className="br-textarea"
                rows={2}
                value={editDetail}
                onChange={(e) => setEditDetail(e.target.value)}
              />
            </label>
            {editStatus !== 'MISSING' && (
              <label>
                <strong>Original quote from client message</strong>
                <input
                  className="br-input"
                  value={editQuote}
                  onChange={(e) => setEditQuote(e.target.value)}
                />
              </label>
            )}
            {editStatus !== 'CONFIRMED' && (
              <label>
                <strong>Suggested client question</strong>
                <input
                  className="br-input"
                  value={editQuestion}
                  onChange={(e) => setEditQuestion(e.target.value)}
                />
              </label>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 8 }}>
              <button
                type="button"
                className="br-btn-secondary"
                style={{ background: '#FF8B7B' }}
                disabled={isSaving}
                onClick={() => void handleDeleteEdit()}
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
                  Save changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Add Requirement Modal */}
      {showAddModal && (
        <div className="br-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add requirement">
          <form className="br-modal" onSubmit={handleAddSubmit}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Add requirement</h2>
            <label>
              <strong>Classification</strong>
              <select
                className="br-select"
                value={addStatus}
                onChange={(e) => setAddStatus(e.target.value as RequirementStatus)}
              >
                <option value="CONFIRMED">Confirmed</option>
                <option value="UNCLEAR">Unclear</option>
                <option value="MISSING">Missing</option>
              </select>
            </label>
            <label>
              <strong>Title</strong>
              <input
                className="br-input"
                value={addTitle}
                onChange={(e) => setAddTitle(e.target.value)}
                required
              />
            </label>
            <label>
              <strong>Details / Reason</strong>
              <textarea
                className="br-textarea"
                rows={2}
                value={addDetail}
                onChange={(e) => setAddDetail(e.target.value)}
              />
            </label>
            {addStatus !== 'MISSING' && (
              <label>
                <strong>Quote from original message</strong>
                <input
                  className="br-input"
                  value={addQuote}
                  onChange={(e) => setAddQuote(e.target.value)}
                  placeholder="Exact words from client message"
                />
              </label>
            )}
            {addStatus !== 'CONFIRMED' && (
              <label>
                <strong>Suggested question</strong>
                <input
                  className="br-input"
                  value={addQuestion}
                  onChange={(e) => setAddQuestion(e.target.value)}
                />
              </label>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="br-btn-secondary"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="br-btn-primary" disabled={isSaving}>
                Add
              </button>
            </div>
          </form>
        </div>
      )}
    </WorkspaceLayout>
  );
};
