import React from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  CertificateReviewStatus,
  ReimbursementStatus,
  RequestStatus,
} from '../../types/api';

type AnyStatus = RequestStatus | ReimbursementStatus | CertificateReviewStatus;

const statusStyleConfig: Record<
  AnyStatus,
  {
    bgVar: string;
    textVar: string;
    borderVar: string;
    Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  PENDING: {
    bgVar: 'var(--status-pending-bg)',
    textVar: 'var(--status-pending-text)',
    borderVar: 'var(--status-pending-border)',
    Icon: Clock,
  },
  PENDING_REVIEW: {
    bgVar: 'var(--status-pending-bg)',
    textVar: 'var(--status-pending-text)',
    borderVar: 'var(--status-pending-border)',
    Icon: AlertCircle,
  },
  APPROVED: {
    bgVar: 'var(--status-approved-bg)',
    textVar: 'var(--status-approved-text)',
    borderVar: 'var(--status-approved-border)',
    Icon: CheckCircle2,
  },
  VALID: {
    bgVar: 'var(--status-approved-bg)',
    textVar: 'var(--status-approved-text)',
    borderVar: 'var(--status-approved-border)',
    Icon: CheckCircle2,
  },
  REJECTED: {
    bgVar: 'var(--status-rejected-bg)',
    textVar: 'var(--status-rejected-text)',
    borderVar: 'var(--status-rejected-border)',
    Icon: XCircle,
  },
  INVALID: {
    bgVar: 'var(--status-rejected-bg)',
    textVar: 'var(--status-rejected-text)',
    borderVar: 'var(--status-rejected-border)',
    Icon: XCircle,
  },
  PAID: {
    bgVar: 'var(--status-paid-bg)',
    textVar: 'var(--status-paid-text)',
    borderVar: 'var(--status-paid-border)',
    Icon: Wallet,
  },
  CANCELLED: {
    bgVar: 'var(--status-cancelled-bg)',
    textVar: 'var(--status-cancelled-text)',
    borderVar: 'var(--status-cancelled-border)',
    Icon: Ban,
  },
};

export function StatusStamp({ status }: { status: AnyStatus }) {
  const { t } = useTranslation();
  const cfg = statusStyleConfig[status] || statusStyleConfig.PENDING;
  const IconComp = cfg.Icon;

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded border"
      style={{
        backgroundColor: cfg.bgVar,
        color: cfg.textVar,
        borderColor: cfg.borderVar,
      }}
    >
      <IconComp className="size-3.5 shrink-0" aria-hidden={true} />
      <span>{t(`status.${status}`, status)}</span>
    </span>
  );
}
