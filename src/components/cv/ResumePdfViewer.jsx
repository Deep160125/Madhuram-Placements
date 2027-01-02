import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Info, Loader2 } from 'lucide-react';
import { fetchAuthorizedBlobUrl } from '../../services/auth/authApi.ts';

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isPdfFile(fileName = '', mimeType = '') {
  return (
    String(mimeType).toLowerCase() === 'application/pdf' ||
    String(fileName).toLowerCase().endsWith('.pdf')
  );
}

/**
 * Reusable In-Website CV / PDF Viewer.
 *
 * Accepts either:
 * - `file`: a local File object (before upload, for instant Indeed-style preview), OR
 * - `downloadPath`: an authorized backend URL (e.g. `/api/candidates/me/resumes/:id/download`)
 *
 * Security:
 * - Fetches protected files with Bearer token into an ephemeral `blob:` URL (never public URLs).
 * - Revokes `blob:` URLs automatically on unmount or when source changes.
 * - Never sends private DOC/DOCX files to external third-party previewers.
 */
export default function ResumePdfViewer({
  file = null,
  downloadPath = '',
  fileName = '',
  mimeType = '',
  fileSize = 0,
  uploadedAt = null,
  height = 'min(62vh, 580px)',
}) {
  const [blobUrl, setBlobUrl] = useState('');
  const [resolvedMime, setResolvedMime] = useState(mimeType);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const displayName = file?.name || fileName || 'Resume';
  const displaySize = file?.size ?? fileSize;
  const effectiveMime = file?.type || resolvedMime || mimeType;
  const canRenderPdf = isPdfFile(displayName, effectiveMime);

  useEffect(() => {
    let active = true;
    let createdUrl = '';

    setError('');
    setBlobUrl('');
    setResolvedMime(file?.type || mimeType || '');

    if (file) {
      createdUrl = URL.createObjectURL(file);
      setBlobUrl(createdUrl);
      setLoading(false);
      return () => {
        URL.revokeObjectURL(createdUrl);
      };
    }

    if (!downloadPath) {
      setLoading(false);
      return;
    }

    const previewPath = downloadPath.includes('?')
      ? `${downloadPath}&inline=1`
      : `${downloadPath}?inline=1`;

    setLoading(true);
    fetchAuthorizedBlobUrl(previewPath)
      .then((res) => {
        if (!active) {
          if (res.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (!res.ok || !res.url) {
          setError(res.message || 'Unable to load resume preview.');
          return;
        }
        createdUrl = res.url;
        setBlobUrl(res.url);
        if (res.mimeType) setResolvedMime(res.mimeType);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [file, downloadPath, mimeType]);

  const triggerDownload = () => {
    if (!blobUrl) return;
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = displayName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="pdf-viewer-shell">
      <div className="pdf-toolbar">
        <div className="pdf-toolbar-meta">
          <FileText size={16} className="pdf-toolbar-icon" />
          <div className="pdf-toolbar-text">
            <strong>{displayName}</strong>
            <small>
              {[
                formatBytes(displaySize),
                uploadedAt ? `Saved ${new Date(uploadedAt).toLocaleDateString()}` : file ? 'Ready to upload' : '',
                canRenderPdf ? 'PDF Preview' : 'Word Document',
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </div>
        </div>
        <div className="pdf-toolbar-actions">
          {blobUrl && canRenderPdf && (
            <a
              href={blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="outline-button pdf-action-btn"
            >
              <ExternalLink size={14} /> Open
            </a>
          )}
          {blobUrl && (
            <button
              type="button"
              className="outline-button pdf-action-btn"
              onClick={triggerDownload}
            >
              <Download size={14} /> Download
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="pdf-state-box" style={{ minHeight: 240 }}>
          <Loader2 size={24} className="spin-icon" style={{ color: 'var(--orange)' }} />
          <p>Loading secure resume preview...</p>
        </div>
      )}

      {!loading && error && (
        <div className="pdf-state-box pdf-error-box" style={{ minHeight: 200 }}>
          <Info size={20} />
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && blobUrl && canRenderPdf && (
        <>
          <iframe
            title={`Resume preview: ${displayName}`}
            src={`${blobUrl}#toolbar=1&navpanes=0&view=FitH`}
            className="pdf-viewer-frame"
            style={{ height }}
          />
          <p className="pdf-mobile-hint">
            <Info size={13} /> On some mobile browsers, use <strong>Open</strong> or <strong>Download</strong> above for full-screen scrolling.
          </p>
        </>
      )}

      {!loading && !error && blobUrl && !canRenderPdf && (
        <div className="pdf-state-box" style={{ minHeight: 200 }}>
          <FileText size={30} style={{ color: 'var(--orange)' }} />
          <h4>Inline preview is available for PDF files</h4>
          <p>
            To keep your CV private, Word documents (<code>.doc</code> / <code>.docx</code>) are never sent to external third-party viewers. You can download and inspect this file directly, or upload a PDF version for instant in-website preview.
          </p>
          <button type="button" className="button button-orange" onClick={triggerDownload}>
            <Download size={15} /> Download {displayName}
          </button>
        </div>
      )}
    </div>
  );
}
