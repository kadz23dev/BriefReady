import React, { useEffect, useRef, useState } from 'react';
import type { StructuredBriefDocument } from '../../utils/briefDocumentBuilder';

interface DownloadDropdownProps {
  doc: StructuredBriefDocument;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const DownloadDropdown: React.FC<DownloadDropdownProps> = ({
  doc,
  onSuccess,
  onError,
}) => {
  const [open, setOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'docx' | 'pdf' | 'md' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleExport = async (format: 'docx' | 'pdf' | 'md') => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      let filename = '';
      if (format === 'docx') {
        const { exportBriefToDocx } = await import('../../exporters/DocxExporter');
        filename = await exportBriefToDocx(doc);
      } else if (format === 'pdf') {
        const { exportBriefToPdf } = await import('../../exporters/PdfExporter');
        filename = await exportBriefToPdf(doc);
      } else {
        const { exportBriefToMarkdown } = await import('../../exporters/MarkdownExporter');
        filename = exportBriefToMarkdown(doc);
      }
      setOpen(false);
      onSuccess(`Downloaded ${filename}`);
    } catch (err) {
      onError(err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}.`);
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div ref={containerRef} className="download-dropdown-wrap">
      <button
        type="button"
        className="br-btn-secondary"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={exportingFormat !== null}
        onClick={() => setOpen((prev) => !prev)}
      >
        {exportingFormat ? `Exporting ${exportingFormat.toUpperCase()}…` : 'Download ▾'}
      </button>

      {open && (
        <div
          className="download-dropdown-menu"
          role="menu"
          aria-label="Export your brief"
        >
          <div className="download-dropdown-header">Export your brief</div>

          <button
            type="button"
            role="menuitem"
            className="download-dropdown-item"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('docx')}
          >
            <strong>DOCX</strong>
            <span style={{ fontSize: 13, color: '#333' }}>
              Editable Microsoft Word document.
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            className="download-dropdown-item"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('pdf')}
          >
            <strong>PDF</strong>
            <span style={{ fontSize: 13, color: '#333' }}>
              Formatted, print-ready document.
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            className="download-dropdown-item"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('md')}
          >
            <strong>MARKDOWN</strong>
            <span style={{ fontSize: 13, color: '#333' }}>
              Lightweight Markdown document.
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
