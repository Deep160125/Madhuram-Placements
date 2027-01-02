import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import ResumePdfViewer from './ResumePdfViewer.jsx';

export default function ResumePreviewModal({
  open = false,
  onClose,
  title = 'Resume Preview',
  file = null,
  downloadPath = '',
  fileName = '',
  mimeType = '',
  fileSize = 0,
  uploadedAt = null,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className="modal pdf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-preview-modal-title"
      >
        <div className="pdf-modal-header">
          <div>
            <span className="eyebrow">PRIVATE RESUME VIEWER</span>
            <h2 id="resume-preview-modal-title">{title}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            style={{ position: 'static', flexShrink: 0 }}
            onClick={onClose}
            aria-label="Close resume preview"
          >
            <X size={20} />
          </button>
        </div>
        <ResumePdfViewer
          file={file}
          downloadPath={downloadPath}
          fileName={fileName}
          mimeType={mimeType}
          fileSize={fileSize}
          uploadedAt={uploadedAt}
          height="min(68vh, 660px)"
        />
      </div>
    </div>
  );
}
