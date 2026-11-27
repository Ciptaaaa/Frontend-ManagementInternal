import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { extractApiError, fetchProtectedBlobUrl } from '../../lib/api';
import { ModalDialog } from '../molecules/ModalDialog';

interface AttachmentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  endpointPath: string | null;
  fileName?: string;
}

export function AttachmentPreviewModal({
  isOpen,
  onClose,
  title,
  endpointPath,
  fileName,
}: AttachmentPreviewModalProps) {
  const { t } = useTranslation();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !endpointPath) {
      setBlobUrl(null);
      setErrorMsg(null);
      return;
    }

    let active = true;
    let currentUrl: string | null = null;
    setLoading(true);
    setErrorMsg(null);

    fetchProtectedBlobUrl(endpointPath)
      .then(({ url, mimeType: mime }) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        currentUrl = url;
        setBlobUrl(url);
        setMimeType(mime);
      })
      .catch((err) => {
        if (!active) return;
        const apiErr = extractApiError(err);
        setErrorMsg(apiErr.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [isOpen, endpointPath]);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={fileName}
      maxWidthClass="max-w-3xl"
    >
      {loading && (
        <div
          className="py-12 px-4 text-center rounded-md border"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-muted)' }}
          role="status"
        >
          <p className="font-medium">{t('attachmentModal.loadingTitle')}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {t('attachmentModal.loadingSub')}
          </p>
        </div>
      )}

      {errorMsg && (
        <div
          className="p-4 rounded-md border"
          style={{
            backgroundColor: 'var(--status-rejected-bg)',
            color: 'var(--status-rejected-text)',
            borderColor: 'var(--status-rejected-border)',
          }}
          role="alert"
        >
          <p className="font-semibold">{t('attachmentModal.errorTitle')}</p>
          <p className="text-sm mt-1">{errorMsg}</p>
        </div>
      )}

      {!loading && !errorMsg && blobUrl && (
        <div className="space-y-4">
          <div
            className="rounded-md border overflow-hidden flex items-center justify-center p-2"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-muted)' }}
          >
            {mimeType.startsWith('image/') ? (
              <img
                src={blobUrl}
                alt={fileName || title}
                width={800}
                height={600}
                className="max-h-96 w-auto object-contain rounded"
              />
            ) : mimeType === 'application/pdf' ? (
              <iframe
                src={blobUrl}
                title={fileName || title}
                width="100%"
                height="500"
                className="w-full h-96 rounded"
              />
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm">{t('attachmentModal.readyDownload', { mime: mimeType })}</p>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <a
              href={blobUrl}
              download={fileName || 'attachment'}
              className="min-h-11 inline-flex items-center px-4 py-2 rounded-md text-sm font-semibold border transition-colors"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-on-primary)',
                borderColor: 'var(--brand-primary)',
              }}
            >
              {t('attachmentModal.saveToDevice')}
            </a>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
