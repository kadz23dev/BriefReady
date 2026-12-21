import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { useAnalysisStore } from '../store/useAnalysisStore';
import type { ChecklistItem } from '../types/analysis';
import { copyToClipboard } from '../utils/clipboard';

export const ChecklistPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    analysis,
    isSaving,
    addChecklistItem,
    updateChecklistItem,
    deleteChecklistItem,
    showToast,
  } = useAnalysisStore();

  const [filter, setFilter] = useState<'ALL' | 'CONFIRMED' | 'PENDING'>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newStatus, setNewStatus] = useState<'CONFIRMED' | 'PENDING'>('PENDING');

  const [editing, setEditing] = useState<ChecklistItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<'CONFIRMED' | 'PENDING'>('PENDING');

  const { stats, confirmedItems, pendingItems } = useMemo(() => {
    const items = analysis?.checklist ?? [];
    const confirmed: ChecklistItem[] = [];
    const pending: ChecklistItem[] = [];
    let completed = 0;
    for (const item of items) {
      if (item.completed) completed += 1;
      if (item.status === 'CONFIRMED') confirmed.push(item);
      else pending.push(item);
    }
    const total = items.length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    return {
      stats: { total, completed, pct },
      confirmedItems: confirmed,
      pendingItems: pending,
    };
  }, [analysis]);

  if (!analysis) {
    return (
      <WorkspaceLayout>
        <div className="br-card" style={{ padding: 32, maxWidth: 640 }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 28 }}>No deliverables checklist yet</h1>
          <p style={{ margin: '0 0 20px' }}>
            Analyze a client message first to generate your deliverables checklist.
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

  const handleCopyChecklist = async () => {
    const lines = [
      `Project Deliverables (${stats.completed}/${stats.total} complete — ${stats.pct}%)`,
      '',
      ...analysis.checklist.map(
        (i) => `- [${i.completed ? 'x' : ' '}] ${i.title}${i.description ? ` — ${i.description}` : ''} (${i.status})`
      ),
    ];
    const res = await copyToClipboard(lines.join('\n'));
    if (res.ok) showToast('Checklist copied to clipboard.', 'success');
    else showToast(res.error || 'Copy failed.', 'error');
  };

  const openEdit = (item: ChecklistItem) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditDesc(item.description);
    setEditStatus(item.status);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editTitle.trim()) return;
    await updateChecklistItem(editing.id, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      status: editStatus,
    });
    setEditing(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await addChecklistItem(newTitle.trim(), newDesc.trim(), newStatus);
    setNewTitle('');
    setNewDesc('');
    setShowAddModal(false);
  };

  const renderRow = (item: ChecklistItem) => (
    <div
      key={item.id}
      style={{
        display: 'flex',
        gap: 16,
        alignItems: 'center',
        padding: '8px 16px',
        borderTop: '2px solid #111',
      }}
    >
      <div style={{ flex: 1 }}>
        <label style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: 48, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={item.completed}
            onChange={(e) => void updateChecklistItem(item.id, { completed: e.target.checked })}
            style={{ width: 24, height: 24, accentColor: '#2F3CFF', cursor: 'pointer' }}
          />
          <span style={{ textDecoration: item.completed ? 'line-through' : 'none' }}>
            <strong>{item.title}</strong>
            {item.description && (
              <>
                <br />
                <span style={{ color: '#333', fontSize: 14 }}>{item.description}</span>
              </>
            )}
          </span>
        </label>
      </div>
      <button
        type="button"
        className="br-icon-btn"
        aria-label={`Edit or delete ${item.title}`}
        onClick={() => openEdit(item)}
      >
        ⋯
      </button>
    </div>
  );

  return (
    <WorkspaceLayout>
      <div style={{ maxWidth: 1016, width: '100%', alignSelf: 'center', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <h1 style={{ margin: 0 }}>Project deliverables</h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="br-btn-secondary"
              onClick={() => setShowAddModal(true)}
            >
              Add item
            </button>
            <button
              type="button"
              className="br-btn-primary"
              onClick={() => void handleCopyChecklist()}
            >
              Copy checklist
            </button>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong className="br-badge" style={{ fontSize: 14 }}>
              {stats.completed} of {stats.total} complete ({stats.pct}%)
            </strong>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['ALL', 'CONFIRMED', 'PENDING'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className="br-btn-secondary"
                  style={{
                    minHeight: 36,
                    padding: '0 12px',
                    background: filter === f ? '#FFD23F' : '#fff',
                  }}
                  onClick={() => setFilter(f)}
                >
                  {f === 'ALL' ? 'All' : f === 'CONFIRMED' ? 'Confirmed' : 'Pending'}
                </button>
              ))}
            </div>
          </div>
          <div
            role="progressbar"
            aria-valuenow={stats.completed}
            aria-valuemin={0}
            aria-valuemax={stats.total}
            aria-label="Completed items"
            style={{
              height: 16,
              background: '#fff',
              border: '2px solid #111',
              marginTop: 8,
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${stats.pct}%`,
                background: '#5CE08A',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        </div>

        {(filter === 'ALL' || filter === 'CONFIRMED') && (
          <section className="br-card">
            <h2 style={{ margin: 0, padding: '8px 16px', fontSize: 18, background: '#5CE08A' }}>
              ✓ Confirmed ({confirmedItems.length})
            </h2>
            {confirmedItems.length === 0 ? (
              <div style={{ padding: 16, borderTop: '2px solid #111', color: '#333' }}>
                No confirmed deliverables yet.
              </div>
            ) : (
              confirmedItems.map(renderRow)
            )}
          </section>
        )}

        {(filter === 'ALL' || filter === 'PENDING') && (
          <section className="br-card">
            <h2 style={{ margin: 0, padding: '8px 16px', fontSize: 18, background: '#FFC53D' }}>
              ? To be confirmed ({pendingItems.length})
            </h2>
            {pendingItems.length === 0 ? (
              <div style={{ padding: 16, borderTop: '2px solid #111', color: '#333' }}>
                No pending deliverables.
              </div>
            ) : (
              pendingItems.map(renderRow)
            )}
          </section>
        )}
      </div>

      {showAddModal && (
        <div className="br-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add checklist item">
          <form className="br-modal" onSubmit={handleAddSubmit}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Add deliverable item</h2>
            <label>
              <strong>Title</strong>
              <input
                className="br-input"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
            </label>
            <label>
              <strong>Description</strong>
              <input
                className="br-input"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </label>
            <label>
              <strong>Status</strong>
              <select
                className="br-select"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as 'CONFIRMED' | 'PENDING')}
              >
                <option value="CONFIRMED">Confirmed</option>
                <option value="PENDING">To be confirmed</option>
              </select>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="br-btn-secondary"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="br-btn-primary" disabled={isSaving}>
                Add item
              </button>
            </div>
          </form>
        </div>
      )}

      {editing && (
        <div className="br-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit checklist item">
          <form className="br-modal" onSubmit={handleSaveEdit}>
            <h2 style={{ margin: 0, fontSize: 22 }}>Edit deliverable item</h2>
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
              <strong>Description</strong>
              <input
                className="br-input"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </label>
            <label>
              <strong>Status</strong>
              <select
                className="br-select"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'CONFIRMED' | 'PENDING')}
              >
                <option value="CONFIRMED">Confirmed</option>
                <option value="PENDING">To be confirmed</option>
              </select>
            </label>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                className="br-btn-secondary"
                style={{ background: '#FF8B7B' }}
                disabled={isSaving}
                onClick={async () => {
                  await deleteChecklistItem(editing.id);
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
