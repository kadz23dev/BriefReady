import React from 'react';

interface BriefMetadataProps {
  clientName: string;
  preparedDate: string;
  version: string;
  documentStatus: string;
  onClientNameChange: (name: string) => void;
}

export const BriefMetadata: React.FC<BriefMetadataProps> = ({
  clientName,
  preparedDate,
  version,
  documentStatus,
  onClientNameChange,
}) => {
  const isTbc = /^to be confirmed\.?$/i.test(clientName.trim());

  return (
    <table className="brief-doc-table" aria-label="Brief metadata">
      <thead>
        <tr>
          <th>Client</th>
          <th>Prepared</th>
          <th>Version</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <input
              aria-label="Client name"
              value={clientName}
              onChange={(e) => onClientNameChange(e.target.value)}
              style={{
                width: '100%',
                minWidth: 120,
                border: '1px solid transparent',
                padding: '2px 4px',
                fontFamily: isTbc ? 'var(--font-mono)' : 'var(--font-body)',
                fontSize: isTbc ? 13 : 14,
                fontWeight: isTbc ? 600 : 400,
                background: isTbc ? '#FFC53D' : 'transparent',
              }}
            />
          </td>
          <td>{preparedDate}</td>
          <td>{version}</td>
          <td>{documentStatus}</td>
        </tr>
      </tbody>
    </table>
  );
};
