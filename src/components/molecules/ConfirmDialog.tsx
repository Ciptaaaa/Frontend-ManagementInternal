import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../atoms/Button';
import { ModalDialog } from './ModalDialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
  busy?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  variant = 'danger',
  busy = false,
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div
          className="p-3.5 rounded-md border flex items-start gap-3 text-sm"
          style={{
            backgroundColor:
              variant === 'danger' ? 'var(--status-rejected-bg)' : 'var(--bg-muted)',
            color:
              variant === 'danger' ? 'var(--status-rejected-text)' : 'var(--text-primary)',
            borderColor:
              variant === 'danger'
                ? 'var(--status-rejected-border)'
                : 'var(--border-strong)',
          }}
        >
          <AlertTriangle className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={busy}>
            {t('common.close')}
          </Button>
          <Button
            type="button"
            variant={variant}
            size="sm"
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel || t('common.cancel')}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
