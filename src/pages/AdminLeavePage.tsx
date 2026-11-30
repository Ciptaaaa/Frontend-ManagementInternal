import React, { useCallback, useEffect, useState } from 'react';
import { Check, Eye, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { StatusStamp } from '../components/atoms/StatusStamp';
import { ModalDialog } from '../components/molecules/ModalDialog';
import { PageHeader } from '../components/molecules/PageHeader';
import { PaginationBar } from '../components/molecules/PaginationBar';
import { AttachmentPreviewModal } from '../components/organisms/AttachmentPreviewModal';
import { api, extractApiError } from '../lib/api';
import { formatBytes, formatDateId, formatDateTimeId } from '../lib/format';
import type {
  APIResponse,
  LeaveRequestResponse,
  PaginationMeta,
  RecalculateResult,
  UserResponse,
} from '../types/api';

function formatDateRangeLine(startDate: string, endDate: string): string {
  const start = formatDateId(startDate);
  const end = formatDateId(endDate);
  return start === end ? start : `${start} -> ${end}`;
}

export function AdminLeavePage() {
  const { t } = useTranslation();

  const [items, setItems] = useState<LeaveRequestResponse[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, UserResponse>>({});
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [certPendingOnly, setCertPendingOnly] = useState<boolean>(false);
  const [duplicateOnly, setDuplicateOnly] = useState<boolean>(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [recalcYear, setRecalcYear] = useState<number>(new Date().getFullYear());
  const [recalcConfirmNeg, setRecalcConfirmNeg] = useState<boolean>(false);
  const [recalcRunning, setRecalcRunning] = useState<boolean>(false);
  const [recalcResult, setRecalcResult] = useState<RecalculateResult | null>(null);

  const [selected, setSelected] = useState<LeaveRequestResponse | null>(null);
  const [actionNote, setActionNote] = useState<string>('');
  const [confirmNegative, setConfirmNegative] = useState<boolean>(false);
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  const [previewAttachment, setPreviewAttachment] = useState<{
    path: string;
    name: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '12' });
      if (statusFilter) params.set('status', statusFilter);
      if (certPendingOnly) params.set('certificate_pending', 'true');
      if (duplicateOnly) params.set('duplicate_suspected', 'true');

      const [leaveRes, usersRes] = await Promise.all([
        api.get<APIResponse<LeaveRequestResponse[]>>(
          `/admin/leave/requests?${params.toString()}`
        ),
        api.get<APIResponse<UserResponse[]>>('/users?limit=100'),
      ]);

      setItems(leaveRes.data.data ?? []);
      setMeta(leaveRes.data.meta ?? null);

      const uMap: Record<string, UserResponse> = {};
      for (const u of usersRes.data.data ?? []) {
        uMap[u.id] = u;
      }
      setUsersMap(uMap);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, certPendingOnly, duplicateOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openInspectModal = async (id: string) => {
    setActionNote('');
    setConfirmNegative(false);
    try {
      const res = await api.get<APIResponse<LeaveRequestResponse>>(`/leave/requests/${id}`);
      const data = res.data.data ?? null;
      setSelected(data);
      setActionNote(data?.review_note ?? '');
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDecision = async (mode: 'approve' | 'reject' | 'cancel') => {
    if (!selected) return;
    setActionBusy(true);
    try {
      if (mode === 'approve') {
        await api.patch(`/admin/leave/requests/${selected.id}/approve`, {
          note: actionNote.trim(),
          confirm_negative_balance: confirmNegative,
        });
      } else if (mode === 'reject') {
        await api.patch(`/admin/leave/requests/${selected.id}/reject`, {
          note: actionNote.trim(),
        });
      } else {
        await api.patch(`/admin/leave/requests/${selected.id}/cancel`, {
          reason: actionNote.trim(),
        });
      }
      toast.success(t('toast.decisionSaved', { action: mode.toUpperCase() }));
      setSelected(null);
      await loadData();
    } catch (err) {
      const apiErr = extractApiError(err);
      toast.error(apiErr.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleReviewCertificate = async (
    attachmentId: string,
    reviewStatus: 'VALID' | 'INVALID'
  ) => {
    if (!selected) return;
    setActionBusy(true);
    try {
      await api.patch(
        `/admin/leave/requests/${selected.id}/certificates/${attachmentId}/review`,
        {
          status: reviewStatus,
          note: actionNote.trim(),
          confirm_negative_balance: confirmNegative,
        }
      );
      const refreshed = await api.get<APIResponse<LeaveRequestResponse>>(
        `/leave/requests/${selected.id}`
      );
      setSelected(refreshed.data.data ?? null);
      toast.success(
        reviewStatus === 'VALID'
          ? t('toast.certReviewedValid')
          : t('toast.certReviewedInvalid')
      );
      await loadData();
    } catch (err) {
      const apiErr = extractApiError(err);
      toast.error(apiErr.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRecalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecalcRunning(true);
    setRecalcResult(null);
    try {
      const res = await api.post<APIResponse<RecalculateResult>>(
        '/admin/leave/requests/recalculate',
        {
          year: recalcYear,
          confirm_negative_balance: recalcConfirmNeg,
        }
      );
      setRecalcResult(res.data.data ?? null);
      toast.success(t('toast.recalcSuccess'));
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setRecalcRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader tag={t('admin.leaveTag')} title={t('admin.leaveTitle')} />

      {/* Open-Canvas Recalculation Strip (No heavy nested box) */}
      <section
        className="py-4 border-y"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <form
          onSubmit={handleRecalculate}
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-base font-bold">{t('admin.recalcTitle')}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t('admin.recalcSub')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2">
              <label htmlFor="recalc-year" className="text-xs font-semibold">
                {t('holidays.yearLabel')}
              </label>
              <input
                id="recalc-year"
                type="number"
                min={2020}
                max={2100}
                value={recalcYear}
                onChange={(e) => setRecalcYear(Number(e.target.value))}
                className="w-24 min-h-11 px-3 py-1.5 rounded-md border font-mono text-sm font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>
            <label className="min-h-11 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={recalcConfirmNeg}
                onChange={(e) => setRecalcConfirmNeg(e.target.checked)}
                className="size-4"
              />
              <span>{t('admin.allowNegativeRecalc')}</span>
            </label>
            <Button type="submit" size="sm" disabled={recalcRunning} className="gap-1.5">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>{t('admin.runRecalcBtn')}</span>
            </Button>
          </div>
        </form>

        {recalcResult && (
          <div
            className="mt-3 pt-3 border-t border-dashed text-xs font-mono"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            Updated: <strong>{recalcResult.updated}</strong> · Unchanged:{' '}
            {recalcResult.unchanged} · Skipped: {recalcResult.skipped.length}
          </div>
        )}
      </section>

      <section className="space-y-4">
        {/* Filter Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-2">
              <label htmlFor="adm-leave-status" className="text-xs font-semibold">
                {t('common.status')}:
              </label>
              <select
                id="adm-leave-status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-11 px-3 py-1.5 rounded-md border text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <option value="">{t('common.allStatuses')}</option>
                <option value="PENDING">{t('status.PENDING')}</option>
                <option value="APPROVED">{t('status.APPROVED')}</option>
                <option value="REJECTED">{t('status.REJECTED')}</option>
                <option value="CANCELLED">{t('status.CANCELLED')}</option>
              </select>
            </div>

            <label className="min-h-11 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={certPendingOnly}
                onChange={(e) => {
                  setCertPendingOnly(e.target.checked);
                  setPage(1);
                }}
                className="size-4"
              />
              <span>{t('admin.filterCertPending')}</span>
            </label>

            <label className="min-h-11 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={duplicateOnly}
                onChange={(e) => {
                  setDuplicateOnly(e.target.checked);
                  setPage(1);
                }}
                className="size-4"
              />
              <span>{t('admin.filterDuplicate')}</span>
            </label>
          </div>
        </div>

        {loading && (
          <div className="py-12 text-center" role="status">
            <p className="font-semibold">{t('common.loading')}</p>
          </div>
        )}

        {errorMsg && (
          <div
            className="p-4 rounded-md border text-sm"
            style={{
              backgroundColor: 'var(--status-rejected-bg)',
              color: 'var(--status-rejected-text)',
              borderColor: 'var(--status-rejected-border)',
            }}
            role="alert"
          >
            <p className="font-bold">{errorMsg}</p>
          </div>
        )}

        {!loading && !errorMsg && items.length === 0 && (
          <div
            className="py-12 border-b text-center"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <p className="font-semibold">{t('leave.emptyListTitle')}</p>
          </div>
        )}

        {!loading && !errorMsg && items.length > 0 && (
          <>
            {/* STATE 1: Mobile Open-Canvas Divided Feed (< 640px) - Zero Card Fatigue */}
            <ul
              className="sm:hidden divide-y border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {items.map((row) => {
                const emp = usersMap[row.user_id];
                return (
                  <li key={row.id} className="py-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-base truncate">
                          {emp ? emp.name : row.user_id.slice(0, 8)}
                        </p>
                        <p
                          className="text-xs font-mono truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {emp ? emp.department || emp.email : ''}
                        </p>
                      </div>
                      <StatusStamp status={row.status} />
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-between gap-2 py-2 border-y border-dashed text-xs font-mono"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <span className="font-semibold">
                        {formatDateRangeLine(row.start_date, row.end_date)}
                      </span>
                      <span>
                        <strong>
                          {row.total_days} {t('common.days')}
                        </strong>{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>
                          ({t('dashboard.deductedQuota', { days: row.deducted_days })})
                        </span>
                      </span>
                    </div>

                    <div>
                      <p className="text-sm">{row.reason}</p>
                      {row.review_note && (
                        <p
                          className="text-xs italic mt-1"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {t('leave.hrNote', { note: row.review_note })}
                        </p>
                      )}
                      {row.duplicate_suspected && (
                        <span
                          className="inline-block mt-1.5 px-2 py-0.5 text-xs font-bold rounded border"
                          style={{
                            backgroundColor: 'var(--accent-tint)',
                            color: 'var(--accent-tint-text)',
                            borderColor: 'var(--accent-stamp)',
                          }}
                        >
                          SHA-256 Duplicate
                        </span>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant={row.status === 'PENDING' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => openInspectModal(row.id)}
                      className="w-full gap-1.5"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>
                        {row.status === 'PENDING'
                          ? t('admin.inspectDecideBtn')
                          : t('admin.viewDecidedBtn')}
                      </span>
                    </Button>
                  </li>
                );
              })}
            </ul>

            {/* STATE 2: Tablet 2-Column Ledger Grid (640px - 1023px) */}
            <div className="hidden sm:grid lg:hidden sm:grid-cols-2 gap-4">
              {items.map((row) => {
                const emp = usersMap[row.user_id];
                return (
                  <article
                    key={row.id}
                    className="rounded-lg border p-4 flex flex-col justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm truncate">
                            {emp ? emp.name : row.user_id.slice(0, 8)}
                          </h3>
                          <p
                            className="text-xs font-mono truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {emp ? emp.department || emp.email : ''}
                          </p>
                        </div>
                        <StatusStamp status={row.status} />
                      </div>

                      <div
                        className="py-2.5 px-3 rounded border-y border-dashed font-mono text-xs space-y-1"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <div className="font-bold">
                          {formatDateRangeLine(row.start_date, row.end_date)}
                        </div>
                        <div className="flex items-center justify-between">
                          <span>
                            {row.total_days} {t('common.days')}
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {t('dashboard.deductedQuota', { days: row.deducted_days })}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm line-clamp-2">{row.reason}</p>
                        {row.review_note && (
                          <p
                            className="text-xs italic mt-1"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {t('leave.hrNote', { note: row.review_note })}
                          </p>
                        )}
                        {row.duplicate_suspected && (
                          <span
                            className="inline-block mt-1.5 px-2 py-0.5 text-xs font-bold rounded border"
                            style={{
                              backgroundColor: 'var(--accent-tint)',
                              color: 'var(--accent-tint-text)',
                              borderColor: 'var(--accent-stamp)',
                            }}
                          >
                            SHA-256 Duplicate
                          </span>
                        )}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant={row.status === 'PENDING' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => openInspectModal(row.id)}
                      className="w-full gap-1.5 mt-1"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>
                        {row.status === 'PENDING'
                          ? t('admin.inspectDecideBtn')
                          : t('admin.viewDecidedBtn')}
                      </span>
                    </Button>
                  </article>
                );
              })}
            </div>

            {/* STATE 3: Desktop Spacious Ledger Table (>= 1024px) */}
            <div
              className="hidden lg:block rounded-lg border overflow-x-auto"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr
                    className="border-b text-xs uppercase font-mono"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-secondary)',
                      backgroundColor: 'var(--bg-muted)',
                    }}
                  >
                    <th className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                      {t('account.fullName')}
                    </th>
                    <th className="py-3.5 px-3.5 whitespace-nowrap">
                      {t('leave.colDateRange')}
                    </th>
                    <th className="py-3.5 px-3.5 whitespace-nowrap">
                      {t('leave.colWorkDays')}
                    </th>
                    <th className="py-3.5 px-3.5">
                      {t('leave.colReason')}
                    </th>
                    <th className="py-3.5 px-3.5 whitespace-nowrap">
                      {t('common.status')}
                    </th>
                    <th className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {items.map((row) => {
                    const emp = usersMap[row.user_id];
                    return (
                      <tr key={row.id} className="align-middle">
                        <td className="py-3.5 pl-4 pr-3">
                          <div className="font-bold">
                            {emp ? emp.name : row.user_id.slice(0, 8)}
                          </div>
                          <div
                            className="text-xs font-mono mt-0.5 truncate max-w-44"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {emp ? emp.department || emp.email : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-xs whitespace-nowrap">
                          <span className="font-semibold">
                            {formatDateRangeLine(row.start_date, row.end_date)}
                          </span>
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-xs whitespace-nowrap">
                          <div className="font-bold text-sm">
                            {row.total_days} {t('common.days')}
                          </div>
                          <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {t('dashboard.deductedQuota', { days: row.deducted_days })}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 max-w-60">
                          <p className="break-words">{row.reason}</p>
                          {row.review_note && (
                            <p
                              className="text-xs italic mt-0.5 break-words"
                              style={{ color: 'var(--text-secondary)' }}
                              title={row.review_note}
                            >
                              {t('leave.hrNote', { note: row.review_note })}
                            </p>
                          )}
                          {row.duplicate_suspected && (
                            <span
                              className="inline-block mt-1 px-1.5 py-0.5 text-xs font-bold rounded border"
                              style={{
                                backgroundColor: 'var(--accent-tint)',
                                color: 'var(--accent-tint-text)',
                                borderColor: 'var(--accent-stamp)',
                              }}
                            >
                              SHA-256 Duplicate
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3.5 whitespace-nowrap">
                          <StatusStamp status={row.status} />
                        </td>
                        <td className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            variant={row.status === 'PENDING' ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={() => openInspectModal(row.id)}
                            className="gap-1.5"
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                            <span>
                              {row.status === 'PENDING'
                                ? t('admin.inspectDecideBtn')
                                : t('admin.viewDecidedBtn')}
                            </span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <PaginationBar meta={meta} onPageChange={setPage} />
      </section>

      <ModalDialog
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t('admin.leaveTitle')}
        subtitle={
          selected
            ? `${usersMap[selected.user_id]?.name || selected.user_id} · ${formatDateRangeLine(selected.start_date, selected.end_date)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <span className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {t('common.status')}
                </span>
                <StatusStamp status={selected.status} />
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colWorkDays')}
                </span>
                <span className="font-mono font-bold text-base">
                  {selected.total_days} {t('common.days')}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colDeducted')}
                </span>
                <span className="font-mono font-bold text-base">
                  {selected.deducted_days} {t('common.days')}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colleaguesOverlap')}
                </span>
                <span className="font-mono font-bold text-base">
                  {selected.conflicts_count} {t('common.people')}
                </span>
              </div>
            </div>

            {selected.conflicts && selected.conflicts.length > 0 && (
              <div
                className="p-3 rounded border text-xs"
                style={{
                  borderColor: 'var(--status-pending-border)',
                  backgroundColor: 'var(--status-pending-bg)',
                  color: 'var(--status-pending-text)',
                }}
              >
                <strong>{t('leave.colleaguesOverlap')}:</strong>{' '}
                {selected.conflicts.map((c) => c.name).join(', ')}
              </div>
            )}

            <div>
              <span
                className="text-xs font-bold uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('leave.colReason')}
              </span>
              <p className="mt-1 text-sm">{selected.reason}</p>
              {selected.review_note && (
                <div
                  className="mt-2 pt-2 border-t border-dashed text-xs"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {t('leave.hrNote', { note: '' }).replace(/:\s*$/, '')}:
                  </strong>{' '}
                  {selected.review_note}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-bold text-sm mb-2">{t('leave.attachedCertsTitle')}</h3>
              {!selected.certificates || selected.certificates.length === 0 ? (
                <p
                  className="text-xs py-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('leave.noCertsYet')}
                </p>
              ) : (
                <ul className="divide-y border-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {selected.certificates.map((cert) => (
                    <li
                      key={cert.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-xs">{cert.original_name}</div>
                        <div
                          className="text-xs font-mono"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatBytes(cert.size_bytes)} · {formatDateTimeId(cert.created_at)}
                        </div>
                        {cert.review_note && (
                          <div
                            className="text-xs italic mt-1"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {t('leave.hrNote', { note: cert.review_note })}
                          </div>
                        )}
                        <div className="mt-1">
                          <StatusStamp status={cert.review_status} />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setPreviewAttachment({
                              path: `/leave/requests/${selected.id}/certificates/${cert.id}`,
                              name: cert.original_name,
                            })
                          }
                          className="gap-1.5"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          <span>{t('leave.viewCertBtn')}</span>
                        </Button>
                        {cert.review_status === 'PENDING_REVIEW' && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionBusy}
                              onClick={() => handleReviewCertificate(cert.id, 'VALID')}
                              className="gap-1"
                            >
                              <Check className="size-3.5" aria-hidden="true" />
                              <span>{t('admin.markCertValidBtn')}</span>
                            </Button>
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={actionBusy}
                              onClick={() => handleReviewCertificate(cert.id, 'INVALID')}
                              className="gap-1"
                            >
                              <X className="size-3.5" aria-hidden="true" />
                              <span>{t('admin.markCertInvalidBtn')}</span>
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div
              className="pt-4 border-t border-dashed space-y-3"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="admin-decision-note" className="block text-xs font-bold">
                    {t('common.notes')}
                  </label>
                  {selected.status !== 'PENDING' && (
                    <span
                      className="text-xs font-mono font-semibold px-2 py-0.5 rounded border"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {t('admin.noteLockedBadge')}
                    </span>
                  )}
                </div>
                <textarea
                  id="admin-decision-note"
                  rows={2}
                  value={actionNote}
                  disabled={selected.status !== 'PENDING'}
                  readOnly={selected.status !== 'PENDING'}
                  placeholder={
                    selected.status !== 'PENDING' ? t('admin.noteLockedPlaceholder') : undefined
                  }
                  onChange={(e) => setActionNote(e.target.value)}
                  className={`w-full px-3 py-2 rounded-md border text-sm ${
                    selected.status !== 'PENDING' ? 'cursor-not-allowed opacity-75' : ''
                  }`}
                  style={{
                    backgroundColor:
                      selected.status !== 'PENDING' ? 'var(--bg-muted)' : 'var(--bg-canvas)',
                    borderColor:
                      selected.status !== 'PENDING'
                        ? 'var(--border-subtle)'
                        : 'var(--border-strong)',
                    color:
                      selected.status !== 'PENDING'
                        ? 'var(--text-secondary)'
                        : 'var(--text-primary)',
                  }}
                />
              </div>

              {selected.status === 'PENDING' && (
                <>
                  <label className="min-h-11 inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmNegative}
                      onChange={(e) => setConfirmNegative(e.target.checked)}
                      className="size-4"
                    />
                    <span>{t('admin.confirmNegativeLabel')}</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => handleDecision('approve')}
                      className="gap-1.5"
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>{t('admin.approveLeaveBtn')}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => handleDecision('reject')}
                      className="gap-1.5"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                      <span>{t('admin.rejectLeaveBtn')}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => handleDecision('cancel')}
                    >
                      {t('admin.adminCancelBtn')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      <AttachmentPreviewModal
        isOpen={Boolean(previewAttachment)}
        onClose={() => setPreviewAttachment(null)}
        title={t('leave.attachedCertsTitle')}
        endpointPath={previewAttachment?.path ?? null}
        fileName={previewAttachment?.name}
      />
    </div>
  );
}
