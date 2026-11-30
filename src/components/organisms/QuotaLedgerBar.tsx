import { useTranslation } from 'react-i18next';
import type { BalanceView } from '../../types/api';

export function QuotaLedgerBar({
  balance,
  borderless = false,
}: {
  balance: BalanceView;
  borderless?: boolean;
}) {
  const { t } = useTranslation();
  const total = Math.max(balance.total_quota, 1);
  const approvedPct = Math.min(100, Math.max(0, (balance.approved_used / total) * 100));
  const pendingPct = Math.min(100 - approvedPct, Math.max(0, (balance.pending_reserved / total) * 100));

  return (
    <div
      className={borderless ? '' : 'rounded-lg border p-5 sm:p-6'}
      style={
        borderless
          ? undefined
          : {
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span
            className="text-xs font-mono font-semibold uppercase tracking-wide"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('quotaBar.ledgerLabel', { year: balance.year })}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold mt-0.5">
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
          className="h-3.5 w-full rounded-sm overflow-hidden flex"
          style={{
            backgroundColor: 'var(--bg-muted)',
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

        <dl
          className="grid grid-cols-3 divide-x pt-4 mt-4 border-t border-dashed text-xs sm:text-sm"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="pr-3 sm:pr-5">
            <dt
              className="flex items-center gap-1.5 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="inline-block size-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: 'var(--brand-primary)' }}
                aria-hidden="true"
              />
              {t('quotaBar.used')}
            </dt>
            <dd className="font-mono font-bold text-lg sm:text-xl mt-1">
              {balance.approved_used}{' '}
              <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                {t('common.daysShort')}
              </span>
            </dd>
          </div>
          <div className="px-3 sm:px-5">
            <dt
              className="flex items-center gap-1.5 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="inline-block size-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: 'var(--status-pending-border)' }}
                aria-hidden="true"
              />
              {t('quotaBar.reserved')}
            </dt>
            <dd className="font-mono font-bold text-lg sm:text-xl mt-1">
              {balance.pending_reserved}{' '}
              <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                {t('common.daysShort')}
              </span>
            </dd>
          </div>
          <div className="pl-3 sm:pl-5">
            <dt
              className="flex items-center gap-1.5 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="inline-block size-2.5 rounded-xs border shrink-0"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-strong)',
                }}
                aria-hidden="true"
              />
              {t('quotaBar.available')}
            </dt>
            <dd className="font-mono font-bold text-lg sm:text-xl mt-1">
              {balance.remaining}{' '}
              <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                {t('common.daysShort')}
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
