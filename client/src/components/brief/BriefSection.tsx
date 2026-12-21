import React from 'react';
import type { StructuredBriefSection } from '../../utils/briefDocumentBuilder';
import { BriefEditor } from './BriefEditor';

export function highlightToBeConfirmed(text: string): React.ReactNode {
  const parts = text.split(/(To be confirmed\.?)/gi);
  return parts.map((part, idx) =>
    /^to be confirmed\.?$/i.test(part) ? (
      <em key={idx} className="brief-tbc">
        {part}
      </em>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

interface BriefSectionProps {
  section: StructuredBriefSection;
  rawHeading: string;
  rawContent: string;
  isEditing: boolean;
  canRemove: boolean;
  onStartEdit: () => void;
  onSaveEdit: (heading: string, content: string) => void;
  onCancelEdit: () => void;
  onRemove: () => void;
}

export const BriefSection: React.FC<BriefSectionProps> = React.memo(({
  section,
  rawHeading,
  rawContent,
  isEditing,
  canRemove,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onRemove,
}) => {
  return (
    <section id={section.id} style={{ scrollMarginTop: 24 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          borderBottom: '1px solid #111',
          paddingBottom: 6,
          gap: 12,
        }}
      >
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
          {section.numberLabel} {section.heading}
        </h3>
        {!isEditing && (
          <button
            type="button"
            className="br-btn-link"
            style={{ minHeight: 32, fontSize: 14 }}
            aria-label={`Edit section ${section.heading}`}
            onClick={onStartEdit}
          >
            Edit
          </button>
        )}
      </div>

      {isEditing ? (
        <BriefEditor
          heading={rawHeading}
          content={rawContent}
          canRemove={canRemove}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
          onRemove={onRemove}
        />
      ) : section.table ? (
        <table className="brief-doc-table">
          <thead>
            <tr>
              {section.table.headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {section.table.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx}>{highlightToBeConfirmed(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : section.bullets && section.bullets.length > 0 ? (
        <ul style={{ margin: '10px 0 0', paddingLeft: 20, lineHeight: 1.7 }}>
          {section.bullets.map((b, idx) => (
            <li key={idx}>{highlightToBeConfirmed(b)}</li>
          ))}
        </ul>
      ) : (
        <p style={{ margin: '10px 0 0', lineHeight: 1.65 }}>
          {highlightToBeConfirmed(section.rawContent)}
        </p>
      )}
    </section>
  );
});
