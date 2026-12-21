import React, { useState } from 'react';

interface BriefEditorProps {
  heading: string;
  content: string;
  canRemove: boolean;
  onSave: (heading: string, content: string) => void;
  onCancel: () => void;
  onRemove: () => void;
}

export const BriefEditor: React.FC<BriefEditorProps> = ({
  heading,
  content,
  canRemove,
  onSave,
  onCancel,
  onRemove,
}) => {
  const [draftHeading, setDraftHeading] = useState(heading);
  const [draftContent, setDraftContent] = useState(content);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draftHeading.trim() || heading, draftContent);
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginTop: 10,
        padding: 12,
        background: '#FFF4E0',
        border: '2px solid #111',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <label>
        <strong style={{ fontSize: 13 }}>Section heading</strong>
        <input
          className="br-input"
          value={draftHeading}
          onChange={(e) => setDraftHeading(e.target.value)}
          required
        />
      </label>
      <label>
        <strong style={{ fontSize: 13 }}>Section content</strong>
        <textarea
          className="br-textarea"
          rows={4}
          value={draftContent}
          onChange={(e) => setDraftContent(e.target.value)}
        />
      </label>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div>
          {canRemove && (
            <button
              type="button"
              className="br-btn-secondary"
              style={{ background: '#FF8B7B', minHeight: 38 }}
              onClick={onRemove}
            >
              Remove section
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="br-btn-secondary"
            style={{ minHeight: 38 }}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="br-btn-primary"
            style={{ minHeight: 38, padding: '0 16px', fontSize: 14 }}
          >
            Save section
          </button>
        </div>
      </div>
    </form>
  );
};
