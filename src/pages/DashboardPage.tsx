import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StatusStamp } from '../components/atoms/StatusStamp';
import { PageHeader } from '../components/molecules/PageHeader';
import { QuotaLedgerBar } from '../components/organisms/QuotaLedgerBar';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../lib/api';
import { formatDateId, formatRupiah } from '../lib/format';
import type {
  AdminDashboardResult,
  APIResponse,
  LeaveRequestResponse,
  MyDashboardResult,
  ReimbursementResponse,
} from '../types/api';

export function DashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const isAdmin = user?.role === 'ADMIN';

  const [myDash, setMyDash] = useState<MyDashboardResult | null>(null);
  const [adminDash, setAdminDash] = useState<AdminDashboardResult | null>(null);
  const [recentLeaves, setRecentLeaves] = useState<LeaveRequestResponse[]>([]);
  const [recentReimbs, setRecentReimbs] = useState<ReimbursementResponse[]>([]);
  const [activeStreamTab, setActiveStreamTab] = useState<'leaves' | 'reimbs'>('leaves');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [dashRes, leavesRes, reimbsRes] = await Promise.all([
        api.get<APIResponse<MyDashboardResult>>('/dashboard/me'),
        api.get<APIResponse<LeaveRequestResponse[]>>('/leave/requests/me?limit=5'),
        api.get<APIResponse<ReimbursementResponse[]>>('/reimbursements/me?limit=5'),
      ]);

      setMyDash(dashRes.data.data ?? null);
      setRecentLeaves(leavesRes.data.data ?? []);
      setRecentReimbs(reimbsRes.data.data ?? []);

      if (isAdmin) {
        const admRes = await api.get<APIResponse<AdminDashboardResult>>('/admin/dashboard');
        setAdminDash(admRes.data.data ?? null);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-8">
      <PageHeader
        tag={`${t('dashboard.tag')} · ${user?.department || 'Internal'}`}
        title={t('dashboard.title')}
        actions={
          <>
            <Link
              to="/leave"
              className="min-h-11 inline-flex items-center px-4 py-2 rounded-md border text-sm font-bold transition-colors"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-on-primary)',
                borderColor: 'var(--brand-primary)',
              }}
            >
              {t('dashboard.ctaLeave')}
            </Link>
            <Link
              to="/reimbursements"
              className="min-h-11 inline-flex items-center px-4 py-2 rounded-md border text-sm font-bold transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                borderColor: 'var(--border-strong)',
              }}
            >
              {t('dashboard.ctaReimb')}
            </Link>
          </>
        }
      />

      {loading && (
        <div
          className="py-10 border-y text-center"
          style={{ borderColor: 'var(--border-subtle)' }}
          role="status"
        >
          <p className="font-semibold">{t('dashboard.loadingTitle')}</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {t('dashboard.loadingSub')}
          </p>
        </div>
      )}

      {errorMsg && (
        <div
          className="p-5 rounded-lg border flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--status-rejected-bg)',
            color: 'var(--status-rejected-text)',
            borderColor: 'var(--status-rejected-border)',
          }}
          role="alert"
        >
          <div>
            <p className="font-bold">{t('dashboard.errorTitle')}</p>
            <p className="text-sm mt-0.5">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="min-h-11 px-4 py-2 rounded-md border text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {!loading && !errorMsg && (
        <>
          {isAdmin && adminDash?.needs_recalculation && (
            <div
              className="p-4 rounded-lg border flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--accent-tint)',
                color: 'var(--accent-tint-text)',
                borderColor: 'var(--accent-stamp)',
              }}
              role="alert"
            >
              <div>
                <p className="font-bold text-sm">{t('dashboard.recalcBannerTitle')}</p>
                <p className="text-xs mt-0.5">{t('dashboard.recalcBannerSub')}</p>
              </div>
              <Link
                to="/admin/leave"
                className="min-h-11 inline-flex items-center px-3.5 py-2 rounded-md text-xs font-bold border"
                style={{
                  backgroundColor: 'var(--accent-stamp)',
                  color: 'var(--accent-on-stamp)',
                  borderColor: 'var(--accent-stamp)',
                }}
              >
                {t('dashboard.recalcBannerCta')}
              </Link>
            </div>
          )}

          {/* Open-Canvas Admin KPI Strip (No nested boxes) */}
          {isAdmin && adminDash && (
            <section
              aria-label={t('dashboard.adminTitle')}
              className="py-5 border-y"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
                <div>
                  <span
                    className="text-xs font-mono uppercase tracking-wide"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t('dashboard.adminTag')}
                  </span>
                  <h2 className="text-base font-bold mt-0.5">{t('dashboard.adminTitle')}</h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    to="/admin/leave"
                    className="min-h-11 inline-flex items-center px-3 py-1.5 rounded-md border text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t('dashboard.reviewLeaveBtn', { count: adminDash.pending_leaves })}
                  </Link>
                  <Link
                    to="/admin/reimbursements"
                    className="min-h-11 inline-flex items-center px-3 py-1.5 rounded-md border text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t('dashboard.reviewReimbBtn', { count: adminDash.pending_reimbursements })}
                  </Link>
                </div>
              </div>

              <dl
                className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 sm:divide-x text-sm"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="pr-4">
                  <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t('dashboard.statPendingLeave')}
                  </dt>
                  <dd className="font-mono font-bold text-2xl mt-1">
                    {adminDash.pending_leaves}{' '}
                    <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                      {t('common.requests')}
                    </span>
                  </dd>
                </div>
                <div className="sm:px-5">
                  <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t('dashboard.statPendingReimb')}
                  </dt>
                  <dd className="font-mono font-bold text-2xl mt-1">
                    {adminDash.pending_reimbursements}{' '}
                    <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                      {t('common.claims')}
                    </span>
                  </dd>
                </div>
                <div className="pr-4 lg:px-5">
                  <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t('dashboard.statApprovedLeaveMonth')}
                  </dt>
                  <dd className="font-mono font-bold text-2xl mt-1">
                    {adminDash.approved_leaves_this_month}{' '}
                    <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                      {t('common.requests')}
                    </span>
                  </dd>
                </div>
                <div className="sm:pl-5">
                  <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t('dashboard.statApprovedReimbMonth')}
                  </dt>
                  <dd className="font-mono font-bold text-xl sm:text-2xl mt-1">
                    {formatRupiah(adminDash.approved_reimbursements_amount_this_month)}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {/* Single Unified Hero Ledger Surface (Quota + Personal Active Queue) */}
          <section
            className="rounded-lg border overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="lg:col-span-7 p-5 sm:p-6">
              {myDash?.leave_balances && myDash.leave_balances.length > 0 ? (
                <div className="space-y-6">
                  {myDash.leave_balances.map((b) => (
                    <QuotaLedgerBar key={b.year} balance={b} borderless />
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col justify-between">
                  <div>
                    <span
                      className="text-xs font-mono uppercase"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {t('dashboard.uninitQuotaTag', {
                        year: myDash?.year || new Date().getFullYear(),
                      })}
                    </span>
                    <h2 className="text-lg font-bold mt-1">{t('dashboard.uninitQuotaTitle')}</h2>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.uninitQuotaDesc')}
                    </p>
                  </div>
                  <div className="mt-4">
                    <Link
                      to="/leave"
                      className="min-h-11 inline-flex items-center px-3.5 py-2 rounded-md border text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--brand-primary)',
                        color: 'var(--brand-on-primary)',
                        borderColor: 'var(--brand-primary)',
                      }}
                    >
                      {t('dashboard.uninitQuotaCta')}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <span
                  className="text-xs font-mono font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('dashboard.personalTag')}
                </span>
                <h2 className="text-lg font-bold mt-0.5">{t('dashboard.personalTitle')}</h2>

                <dl
                  className="mt-4 divide-y border-y text-sm"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.personalPendingLeave')}
                    </dt>
                    <dd className="font-mono font-bold text-xl shrink-0">
                      {myDash?.pending_leaves ?? 0}{' '}
                      <span
                        className="text-xs font-normal"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {t('common.files')}
                      </span>
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.personalPendingReimb')}
                    </dt>
                    <dd className="font-mono font-bold text-xl shrink-0">
                      {myDash?.pending_reimbursements ?? 0}{' '}
                      <span
                        className="text-xs font-normal"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {t('common.claims')}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              <p className="text-xs mt-4" style={{ color: 'var(--text-secondary)' }}>
                {t('dashboard.personalHint')}
              </p>
            </div>
          </section>

          {/* Open-Canvas Activity Streams (Tabbed on Mobile/Tablet, Two Open Streams on Wide Desktop) */}
          <div>
            {/* Mobile & Tablet Stream Switcher (avoids 2 cramped side-by-side boxes on tablet) */}
            <div
              className="flex xl:hidden border-b mb-5 gap-6"
              style={{ borderColor: 'var(--border-subtle)' }}
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeStreamTab === 'leaves'}
                onClick={() => setActiveStreamTab('leaves')}
                className="min-h-11 pb-2.5 text-sm font-bold border-b-2 transition-colors"
                style={{
                  borderColor:
                    activeStreamTab === 'leaves' ? 'var(--brand-primary)' : 'transparent',
                  color:
                    activeStreamTab === 'leaves'
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                {t('dashboard.recentLeavesTitle')} ({recentLeaves.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeStreamTab === 'reimbs'}
                onClick={() => setActiveStreamTab('reimbs')}
                className="min-h-11 pb-2.5 text-sm font-bold border-b-2 transition-colors"
                style={{
                  borderColor:
                    activeStreamTab === 'reimbs' ? 'var(--brand-primary)' : 'transparent',
                  color:
                    activeStreamTab === 'reimbs'
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                {t('dashboard.recentReimbsTitle')} ({recentReimbs.length})
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
              {/* Stream 1: Riwayat Cuti Terakhir (Open Canvas, no outer box) */}
              <section
                className={`xl:col-span-6 ${
                  activeStreamTab === 'leaves' ? 'block' : 'hidden xl:block'
                }`}
              >
                <div
                  className="flex items-end justify-between gap-2 pb-3 border-b"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <div>
                    <h2 className="text-base font-bold">{t('dashboard.recentLeavesTitle')}</h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.recentLeavesSub')}
                    </p>
                  </div>
                  <Link
                    to="/leave"
                    className="min-h-11 inline-flex items-center px-2 text-xs font-bold underline underline-offset-4"
                    style={{ color: 'var(--brand-primary)' }}
                  >
                    {t('dashboard.manageLeavesCta')}
                  </Link>
                </div>

                {recentLeaves.length === 0 ? (
                  <div
                    className="py-8 border-b"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <p className="text-sm font-semibold">{t('dashboard.emptyLeavesTitle')}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.emptyLeavesSub')}
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {recentLeaves.map((item) => (
                      <li key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="font-mono text-xs font-semibold">
                            {formatDateId(item.start_date)} - {formatDateId(item.end_date)} (
                            {item.total_days} {t('common.daysShort')})
                          </div>
                          <p className="text-sm truncate mt-0.5">{item.reason}</p>
                          <span
                            className="text-xs font-mono"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {t('dashboard.deductedQuota', { days: item.deducted_days })}
                          </span>
                        </div>
                        <StatusStamp status={item.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Stream 2: Riwayat Reimbursement (Open Canvas, no outer box) */}
              <section
                className={`xl:col-span-6 ${
                  activeStreamTab === 'reimbs' ? 'block' : 'hidden xl:block'
                }`}
              >
                <div
                  className="flex items-end justify-between gap-2 pb-3 border-b"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <div>
                    <h2 className="text-base font-bold">{t('dashboard.recentReimbsTitle')}</h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.recentReimbsSub')}
                    </p>
                  </div>
                  <Link
                    to="/reimbursements"
                    className="min-h-11 inline-flex items-center px-2 text-xs font-bold underline underline-offset-4"
                    style={{ color: 'var(--brand-primary)' }}
                  >
                    {t('dashboard.manageReimbsCta')}
                  </Link>
                </div>

                {recentReimbs.length === 0 ? (
                  <div
                    className="py-8 border-b"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <p className="text-sm font-semibold">{t('dashboard.emptyReimbsTitle')}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {t('dashboard.emptyReimbsSub')}
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {recentReimbs.map((item) => (
                      <li key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{item.title}</p>
                          <div
                            className="text-xs font-mono mt-0.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {t('dashboard.receiptDate')}: {formatDateId(item.expense_date)} ·{' '}
                            {t('dashboard.submittedAmount')}: {formatRupiah(item.amount)}
                          </div>
                          {item.approved_amount !== null && (
                            <div className="text-xs font-mono font-bold mt-0.5">
                              {t('dashboard.approvedAmount')}:{' '}
                              {formatRupiah(item.approved_amount)}
                            </div>
                          )}
                        </div>
                        <StatusStamp status={item.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
