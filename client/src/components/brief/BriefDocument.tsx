import React from 'react';
import type { BriefSection as BriefSectionModel } from '../../types/analysis';
import type { StructuredBriefDocument } from '../../utils/briefDocumentBuilder';
import { BriefMetadata } from './BriefMetadata';
import { BriefSection } from './BriefSection';

interface BriefDocumentProps {
  doc: StructuredBriefDocument;
  rawSections: BriefSectionModel[];
  editingSectionId: string | null;
  onTitleChange: (title: string) => void;
  onClientNameChange: (name: string) => void;
  onStartEditSection: (id: string) => void;
  onSaveEditSection: (id: string, heading: string, content: string) => void;
  onCancelEditSection: () => void;
  onRemoveSection: (id: string) => void;
  onAddSection: () => void;
}

export const BriefDocument: React.FC<BriefDocumentProps> = ({
  doc,
  rawSections,
  editingSectionId,
  onTitleChange,
  onClientNameChange,
  onStartEditSection,
  onSaveEditSection,
  onCancelEditSection,
  onRemoveSection,
  onAddSection,
}) => {
  return (
    <article className="brief-doc-paper" aria-label="Project Requirements Report">
      <div className="brief-doc-topbar">
        <img
          src="/assets/briefready-logo.webp"
          alt="BriefReady — From a messy request to a clear, shared brief."
          className="brief-doc-logo"
        />
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em' }}>
          {doc.headerBadge}
        </span>
      </div>

      <header>
        <input
          aria-label="Project title"
          value={doc.title}
          onChange={(e) => onTitleChange(e.target.value)}
          style={{
            width: '100%',
            border: '1px dashed transparent',
            padding: '2px 0',
            margin: 0,
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            fontFamily: 'var(--font-display)',
            color: '#111',
          }}
        />
        <div style={{ fontSize: 16, color: '#333', marginBottom: 14 }}>{doc.subtitle}</div>
        <BriefMetadata
          clientName={doc.clientName}
          preparedDate={doc.preparedDate}
          version={doc.version}
          documentStatus={doc.documentStatus}
          onClientNameChange={onClientNameChange}
        />
      </header>

      {doc.sections.map((sec, idx) => {
        const raw = rawSections[idx];
        return (
          <BriefSection
            key={sec.id}
            section={sec}
            rawHeading={raw?.heading ?? sec.heading}
            rawContent={raw?.content ?? sec.rawContent}
            isEditing={editingSectionId === sec.id}
            canRemove={doc.sections.length > 1}
            onStartEdit={() => onStartEditSection(sec.id)}
            onSaveEdit={(heading, content) => onSaveEditSection(sec.id, heading, content)}
            onCancelEdit={onCancelEditSection}
            onRemove={() => onRemoveSection(sec.id)}
          />
        );
      })}

      <div>
        <button type="button" className="br-btn-secondary" onClick={onAddSection}>
          + Add section
        </button>
      </div>

      <footer
        style={{
          borderTop: '2px solid #111',
          paddingTop: 12,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: 13,
          color: '#333',
        }}
      >
        <span>{doc.footerNote}</span>
        <span>Page 1</span>
      </footer>
    </article>
  );
};
