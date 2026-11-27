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
      setSelected(res.data.data ?? null);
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
    <div className="space-y-6">
      <PageHeader tag={t('admin.leaveTag')} title={t('admin.leaveTitle')} />

      <section
        className="rounded-lg border p-4 sm:p-5"
        style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }}
      >
        <form
          onSubmit={handleRecalculate}
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <h2 className="text-base font-bold">{t('admin.recalcTitle')}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t('admin.recalcSub')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="recalc-year" className="text-xs font-semibold mr-2">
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
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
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
            style={{ borderColor: 'var(--border-strong)' }}
          >
            Updated: <strong>{recalcResult.updated}</strong> · Unchanged:{' '}
            {recalcResult.unchanged} · Skipped: {recalcResult.skipped.length}
          </div>
        )}
      </section>

      <section
        className="rounded-lg border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-dashed"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="adm-leave-status" className="text-xs font-semibold mr-2">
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
                  backgroundColor: 'var(--bg-canvas)',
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

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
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

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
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
          <div className="py-10 text-center" role="status">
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
            className="py-10 px-4 text-center rounded-md border"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
          >
            <p className="font-semibold">{t('leave.emptyListTitle')}</p>
          </div>
        )}

        {!loading && !errorMsg && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className="border-b text-xs uppercase font-mono"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                >
                  <th className="py-2.5 pr-4">{t('account.fullName')}</th>
                  <th className="py-2.5 px-3">{t('leave.colDateRange')}</th>
                  <th className="py-2.5 px-3">{t('leave.colWorkDays')}</th>
                  <th className="py-2.5 px-3">{t('leave.colReason')}</th>
                  <th className="py-2.5 px-3">{t('common.status')}</th>
                  <th className="py-2.5 pl-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {items.map((row) => {
                  const emp = usersMap[row.user_id];
                  return (
                    <tr key={row.id}>
                      <td className="py-3 pr-4">
                        <div className="font-bold">{emp ? emp.name : row.user_id.slice(0, 8)}</div>
                        <div
                          className="text-xs font-mono"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {emp ? emp.department || emp.email : ''}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-xs whitespace-nowrap">
                        <div>{formatDateId(row.start_date)}</div>
                        <div style={{ color: 'var(--text-secondary)' }}>
                          - {formatDateId(row.end_date)}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-xs whitespace-nowrap">
                        <div>
                          {row.total_days} {t('common.daysShort')}
                        </div>
                        <div className="font-bold">
                          -{row.deducted_days} {t('common.daysShort')}
                        </div>
                      </td>
                      <td className="p-3 max-w-xs">
                        <p className="truncate">{row.reason}</p>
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
                      <td className="p-3 whitespace-nowrap">
                        <StatusStamp status={row.status} />
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openInspectModal(row.id)}
                          className="gap-1.5"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          <span>{t('admin.inspectDecideBtn')}</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar meta={meta} onPageChange={setPage} />
      </section>

      <ModalDialog
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t('admin.leaveTitle')}
        subtitle={
          selected
            ? `${usersMap[selected.user_id]?.name || selected.user_id} · ${formatDateId(selected.start_date)} - ${formatDateId(selected.end_date)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded border"
              style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('common.status')}
                </span>
                <StatusStamp status={selected.status} />
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colWorkDays')}
                </span>
                <span className="font-mono font-bold">
                  {selected.total_days} {t('common.days')}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colDeducted')}
                </span>
                <span className="font-mono font-bold">
                  {selected.deducted_days} {t('common.days')}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colleaguesOverlap')}
                </span>
                <span className="font-mono font-bold">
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
              <p
                className="mt-1 p-3 rounded border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {selected.reason}
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sm mb-2">{t('leave.attachedCertsTitle')}</h3>
              {!selected.certificates || selected.certificates.length === 0 ? (
                <p
                  className="text-xs p-3 rounded border"
                  style={{
                    color: 'var(--text-secondary)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {t('leave.noCertsYet')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {selected.certificates.map((cert) => (
                    <li
                      key={cert.id}
                      className="p-3 rounded border flex flex-wrap items-center justify-between gap-3"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-muted)',
                      }}
                    >
                      <div>
                        <div className="font-semibold text-xs">{cert.original_name}</div>
                        <div
                          className="text-xs font-mono"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatBytes(cert.size_bytes)} · {formatDateTimeId(cert.created_at)}
                        </div>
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
                <label htmlFor="admin-decision-note" className="block text-xs font-bold mb-1">
                  {t('common.notes')}
                </label>
                <textarea
                  id="admin-decision-note"
                  rows={2}
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={confirmNegative}
                  onChange={(e) => setConfirmNegative(e.target.checked)}
                  className="size-4"
                />
                <span>{t('admin.confirmNegativeLabel')}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {selected.status === 'PENDING' && (
                  <>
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
                  </>
                )}
                {(selected.status === 'PENDING' || selected.status === 'APPROVED') && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={actionBusy}
                    onClick={() => handleDecision('cancel')}
                  >
                    {t('admin.adminCancelBtn')}
                  </Button>
                )}
              </div>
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
