import { useTranslation } from 'react-i18next';
import type { BalanceView } from '../../types/api';

export function QuotaLedgerBar({ balance }: { balance: BalanceView }) {
  const { t } = useTranslation();
  const total = Math.max(balance.total_quota, 1);
  const approvedPct = Math.min(100, Math.max(0, (balance.approved_used / total) * 100));
  const pendingPct = Math.min(100 - approvedPct, Math.max(0, (balance.pending_reserved / total) * 100));

  return (
    <div
      className="rounded-lg border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <div
        className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-dashed"
        style={{ borderColor: 'var(--border-strong)' }}
      >
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('quotaBar.ledgerLabel', { year: balance.year })}
          </span>
          <h2 className="text-xl font-bold mt-0.5">
            {t('quotaBar.remainingHeading', {
              remaining: balance.remaining,
              total: balance.total_quota,
            })}
          </h2>
        </div>
        {balance.is_negative && (
          <span
            className="px-2.5 py-1 text-xs font-bold rounded border"
            style={{
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent-tint-text)',
              borderColor: 'var(--accent-stamp)',
            }}
          >
            {t('quotaBar.negativeStamp', { remaining: balance.remaining })}
          </span>
        )}
      </div>

      <div className="mt-4">
        <div
          className="h-4 w-full rounded overflow-hidden flex border"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-strong)',
          }}
          role="img"
          aria-label={t('quotaBar.remainingHeading', {
            remaining: balance.remaining,
            total: balance.total_quota,
          })}
        >
          {approvedPct > 0 && (
            <div
              style={{
                width: `${approvedPct}%`,
                backgroundColor: 'var(--brand-primary)',
              }}
              title={`${t('quotaBar.used')}: ${balance.approved_used}`}
            />
          )}
          {pendingPct > 0 && (
            <div
              style={{
                width: `${pendingPct}%`,
                backgroundColor: 'var(--status-pending-border)',
              }}
              title={`${t('quotaBar.reserved')}: ${balance.pending_reserved}`}
            />
          )}
        </div>

        <dl className="grid grid-cols-3 gap-2 sm:gap-4 mt-3 text-xs sm:text-sm">
          <div
            className="p-2 rounded border"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-muted)' }}
          >
            <dt
              className="flex items-center gap-1.5 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="inline-block size-2.5 rounded-xs"
                style={{ backgroundColor: 'var(--brand-primary)' }}
                aria-hidden="true"
              />
              {t('quotaBar.used')}
            </dt>
            <dd className="font-mono font-bold text-base mt-0.5">
              {balance.approved_used} {t('common.daysShort')}
            </dd>
          </div>
          <div
            className="p-2 rounded border"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-muted)' }}
          >
            <dt
              className="flex items-center gap-1.5 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="inline-block size-2.5 rounded-xs"
                style={{ backgroundColor: 'var(--status-pending-border)' }}
                aria-hidden="true"
              />
              {t('quotaBar.reserved')}
            </dt>
            <dd className="font-mono font-bold text-base mt-0.5">
              {balance.pending_reserved} {t('common.daysShort')}
            </dd>
          </div>
          <div
            className="p-2 rounded border"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-muted)' }}
          >
            <dt className="font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('quotaBar.available')}
            </dt>
            <dd className="font-mono font-bold text-base mt-0.5">
              {balance.remaining} {t('common.daysShort')}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
