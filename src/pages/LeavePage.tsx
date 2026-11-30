import React, { useCallback, useEffect, useState } from 'react';
import { Calculator, Eye, Send, Upload, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { StatusStamp } from '../components/atoms/StatusStamp';
import { ConfirmDialog } from '../components/molecules/ConfirmDialog';
import { ModalDialog } from '../components/molecules/ModalDialog';
import { PageHeader } from '../components/molecules/PageHeader';
import { PaginationBar } from '../components/molecules/PaginationBar';
import { AttachmentPreviewModal } from '../components/organisms/AttachmentPreviewModal';
import { api, extractApiError } from '../lib/api';
import { formatBytes, formatDateId, formatDateTimeId, todayIsoDate } from '../lib/format';
import type {
  APIResponse,
  BalanceView,
  LeaveRequestResponse,
  LeaveTypeView,
  PaginationMeta,
  PreviewLeaveResult,
  RequestStatus,
} from '../types/api';

export function LeavePage() {
  const { t } = useTranslation();

  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeView[]>([]);
  const [balances, setBalances] = useState<BalanceView[]>([]);
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(todayIsoDate());
  const [endDate, setEndDate] = useState<string>(todayIsoDate());
  const [reason, setReason] = useState<string>('');
  const [certFile, setCertFile] = useState<File | null>(null);

  const [preview, setPreview] = useState<PreviewLeaveResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const [detailItem, setDetailItem] = useState<LeaveRequestResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [upsertFile, setUpsertFile] = useState<File | null>(null);
  const [upserting, setUpserting] = useState(false);

  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [previewAttachment, setPreviewAttachment] = useState<{
    path: string;
    name: string;
  } | null>(null);

  const loadLeaveData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (statusFilter) params.set('status', statusFilter);

      const [typesRes, balRes, reqRes] = await Promise.all([
        api.get<APIResponse<LeaveTypeView[]>>('/leave/types'),
        api.get<APIResponse<BalanceView[]>>('/leave/balances/me'),
        api.get<APIResponse<LeaveRequestResponse[]>>(`/leave/requests/me?${params.toString()}`),
      ]);

      const loadedTypes = typesRes.data.data ?? [];
      setLeaveTypes(loadedTypes);
      if (loadedTypes.length > 0 && !selectedTypeId) {
        setSelectedTypeId(loadedTypes[0].id);
      }
      setBalances(balRes.data.data ?? []);
      setRequests(reqRes.data.data ?? []);
      setMeta(reqRes.data.meta ?? null);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, selectedTypeId]);

  useEffect(() => {
    loadLeaveData();
  }, [loadLeaveData]);

  const selectedType = leaveTypes.find((lt) => lt.id === selectedTypeId) || null;

  const handleRunPreview = async () => {
    if (!selectedTypeId || !startDate || !endDate) return;
    setPreviewLoading(true);
    setPreviewError(null);
    setPreview(null);
    try {
      const res = await api.post<APIResponse<PreviewLeaveResult>>('/leave/requests/preview', {
        leave_type_id: selectedTypeId,
        start_date: startDate,
        end_date: endDate,
        has_certificate: Boolean(certFile && selectedType?.allow_certificate),
      });
      setPreview(res.data.data ?? null);
      toast.success(t('toast.previewReady'));
    } catch (err) {
      const msg = extractApiError(err).message;
      setPreviewError(msg);
      toast.error(msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTypeId) return;
    if (reason.trim().length < 5) {
      toast.error(t('leave.reasonLabel'));
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('leave_type_id', selectedTypeId);
      formData.append('start_date', startDate);
      formData.append('end_date', endDate);
      formData.append('reason', reason.trim());
      if (certFile && selectedType?.allow_certificate) {
        formData.append('certificates', certFile);
      }

      await api.post('/leave/requests', formData);
      toast.success(t('toast.leaveSubmitted'));
      setReason('');
      setCertFile(null);
      setPreview(null);
      await loadLeaveData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDetailModal = async (id: string) => {
    setDetailLoading(true);
    setUpsertFile(null);
    try {
      const res = await api.get<APIResponse<LeaveRequestResponse>>(`/leave/requests/${id}`);
      setDetailItem(res.data.data ?? null);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmCancelLeave = async () => {
    if (!cancelTargetId) return;
    setCancelling(true);
    try {
      await api.patch(`/leave/requests/${cancelTargetId}/cancel`, {});
      toast.success(t('toast.leaveCancelled'));
      if (detailItem?.id === cancelTargetId) {
        setDetailItem(null);
      }
      setCancelTargetId(null);
      await loadLeaveData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setCancelling(false);
    }
  };

  const handleUpsertCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailItem || !upsertFile) return;
    setUpserting(true);
    try {
      const formData = new FormData();
      formData.append('certificate', upsertFile);
      await api.post(`/leave/requests/${detailItem.id}/certificates`, formData);
      setUpsertFile(null);
      const updated = await api.get<APIResponse<LeaveRequestResponse>>(
        `/leave/requests/${detailItem.id}`
      );
      setDetailItem(updated.data.data ?? null);
      toast.success(t('toast.certUploaded'));
      await loadLeaveData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setUpserting(false);
    }
  };

  const getTypeName = (typeId: string, fallbackCode?: string) => {
    const found = leaveTypes.find((lt) => lt.id === typeId);
    return found ? `${found.name} (${found.code})` : fallbackCode || 'Leave';
  };

  return (
    <div className="space-y-6">
      <PageHeader tag={t('leave.tag')} title={t('leave.title')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className="lg:col-span-7 rounded-lg border p-5 sm:p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <div
            className="pb-3 mb-4 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <h2 className="text-lg font-bold">{t('leave.formTitle')}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t('leave.formSub')}
            </p>
          </div>

          <form onSubmit={handleSubmitLeave} className="space-y-4">
            <div>
              <label htmlFor="leave-type-select" className="block text-sm font-semibold mb-1.5">
                {t('leave.typeLabel')}
              </label>
              <select
                id="leave-type-select"
                value={selectedTypeId}
                onChange={(e) => {
                  setSelectedTypeId(e.target.value);
                  setPreview(null);
                }}
                className="w-full min-h-11 px-3 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {leaveTypes.map((lt) => (
                  <option key={lt.id} value={lt.id}>
                    {t('leave.minNoticeOption', {
                      name: lt.name,
                      code: lt.code,
                      days: lt.min_notice_days,
                    })}
                  </option>
                ))}
              </select>
              {selectedType && (
                <p
                  className="text-xs mt-1.5 font-mono"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('leave.consecHint', {
                    without: selectedType.max_consecutive_days_without_certificate,
                  })}
                  {selectedType.max_consecutive_days_with_certificate
                    ? t('leave.consecWithCert', {
                        with: selectedType.max_consecutive_days_with_certificate,
                      })
                    : ''}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="leave-start-date" className="block text-sm font-semibold mb-1.5">
                  {t('leave.startDateLabel')}
                </label>
                <input
                  id="leave-start-date"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPreview(null);
                  }}
                  className="w-full min-h-11 px-3 py-2 rounded-md border text-sm font-mono"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="leave-end-date" className="block text-sm font-semibold mb-1.5">
                  {t('leave.endDateLabel')}
                </label>
                <input
                  id="leave-end-date"
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPreview(null);
                  }}
                  className="w-full min-h-11 px-3 py-2 rounded-md border text-sm font-mono"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="leave-reason" className="block text-sm font-semibold mb-1.5">
                {t('leave.reasonLabel')}
              </label>
              <textarea
                id="leave-reason"
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('leave.reasonPlaceholder')}
                className="w-full px-3 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {selectedType?.allow_certificate && (
              <div
                className="p-3.5 rounded-md border"
                style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
              >
                <label htmlFor="leave-cert-file" className="block text-sm font-semibold mb-1">
                  {t('leave.certLabel')}
                </label>
                <input
                  id="leave-cert-file"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => {
                    setCertFile(e.target.files?.[0] || null);
                    setPreview(null);
                    setPreviewError(null);
                  }}
                  className="w-full text-xs file:mr-3 file:min-h-9 file:px-3 file:py-1.5 file:rounded file:border file:font-semibold"
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.certHint')}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={handleRunPreview}
                disabled={previewLoading || !selectedTypeId}
                className="gap-2"
              >
                <Calculator className="size-4" aria-hidden="true" />
                <span>{previewLoading ? t('leave.previewingBtn') : t('leave.previewBtn')}</span>
              </Button>

              <Button type="submit" disabled={submitting || !selectedTypeId} className="gap-2">
                <Send className="size-4" aria-hidden="true" />
                <span>{submitting ? t('leave.submittingBtn') : t('leave.submitBtn')}</span>
              </Button>
            </div>
          </form>
        </section>

        <aside
          className="lg:col-span-5 rounded-lg border p-5 sm:p-6"
          style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }}
        >
          <div
            className="pb-3 mb-4 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <span
              className="text-xs font-mono uppercase"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t('leave.voucherTag')}
            </span>
            <h2 className="text-lg font-bold mt-0.5">{t('leave.voucherTitle')}</h2>
          </div>

          {previewError && (
            <div
              className="p-3.5 rounded-md border text-sm mb-4"
              style={{
                backgroundColor: 'var(--status-rejected-bg)',
                color: 'var(--status-rejected-text)',
                borderColor: 'var(--status-rejected-border)',
              }}
              role="alert"
            >
              <p className="font-bold">{t('leave.ineligibleTitle')}</p>
              <p className="mt-0.5">{previewError}</p>
            </div>
          )}

          {!preview && !previewError && (
            <div className="py-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <p>{t('leave.voucherEmptyHint')}</p>
              {balances.length > 0 && (
                <div
                  className="mt-4 pt-3 border-t border-dashed font-mono text-xs font-semibold"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  {t('leave.currentBalanceInfo', {
                    remaining: balances[0].remaining,
                    total: balances[0].total_quota,
                  })}
                </div>
              )}
            </div>
          )}

          {preview && (
            <dl className="space-y-3 text-sm">
              <div
                className="flex justify-between py-1.5 border-b border-dashed"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <dt style={{ color: 'var(--text-secondary)' }}>{t('leave.leaveYearRow')}</dt>
                <dd className="font-mono font-bold">{preview.leave_year}</dd>
              </div>
              <div
                className="flex justify-between py-1.5 border-b border-dashed"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <dt style={{ color: 'var(--text-secondary)' }}>{t('leave.workDaysRow')}</dt>
                <dd className="font-mono font-bold">
                  {preview.total_days} {t('common.days')}
                </dd>
              </div>
              <div
                className="flex justify-between py-1.5 border-b border-dashed"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <dt style={{ color: 'var(--text-secondary)' }}>{t('leave.streakRow')}</dt>
                <dd className="font-mono font-bold">
                  {preview.streak_total_days} {t('common.days')}
                </dd>
              </div>
              <div
                className="flex justify-between py-1.5 border-b border-dashed"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <dt style={{ color: 'var(--text-secondary)' }}>{t('leave.deductedRow')}</dt>
                <dd className="font-mono font-bold">
                  {preview.deducted_days} {t('common.days')}
                </dd>
              </div>
              <div
                className="flex justify-between py-1.5 border-b border-dashed"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <dt style={{ color: 'var(--text-secondary)' }}>{t('leave.remainingAfterRow')}</dt>
                <dd
                  className="font-mono font-bold"
                  style={{
                    color:
                      preview.remaining_after < 0
                        ? 'var(--status-rejected-text)'
                        : 'var(--text-primary)',
                  }}
                >
                  {preview.remaining_after} {t('common.days')}
                </dd>
              </div>
              {preview.certificate_due_at && (
                <div
                  className="p-2.5 rounded border text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {t('leave.certDeadlineInfo', {
                    date: formatDateTimeId(preview.certificate_due_at),
                  })}
                </div>
              )}
            </dl>
          )}
        </aside>
      </div>

      <section className="space-y-4">
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div>
            <h2 className="text-lg font-bold">{t('leave.historyTitle')}</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('leave.historySub')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-leave-status" className="text-xs font-semibold">
              {t('leave.filterStatusLabel')}
            </label>
            <select
              id="filter-leave-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 px-3 py-1.5 rounded-md border text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="">{t('common.allStatuses')}</option>
              <option value="PENDING">{t('status.PENDING')} (PENDING)</option>
              <option value="APPROVED">{t('status.APPROVED')} (APPROVED)</option>
              <option value="REJECTED">{t('status.REJECTED')} (REJECTED)</option>
              <option value="CANCELLED">{t('status.CANCELLED')} (CANCELLED)</option>
            </select>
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

        {!loading && !errorMsg && requests.length === 0 && (
          <div
            className="py-10 border-b text-center"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <p className="font-semibold">{t('leave.emptyListTitle')}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              {t('leave.emptyListSub')}
            </p>
          </div>
        )}

        {!loading && !errorMsg && requests.length > 0 && (
          <>
            {/* STATE 1: Mobile Open-Canvas Divided Feed (< 640px) */}
            <ul
              className="sm:hidden divide-y border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {requests.map((req) => {
                const startStr = formatDateId(req.start_date);
                const endStr = formatDateId(req.end_date);
                const dateLine = startStr === endStr ? startStr : `${startStr} -> ${endStr}`;
                return (
                  <li key={req.id} className="py-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm">
                          {getTypeName(req.leave_type_id, req.leave_type_code)}
                        </p>
                        <p className="font-mono text-xs font-semibold mt-0.5">{dateLine}</p>
                      </div>
                      <StatusStamp status={req.status} />
                    </div>

                    <div
                      className="flex items-center justify-between py-2 border-y border-dashed font-mono text-xs"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <span>
                        {t('leave.colWorkDays')}: <strong>{req.total_days} {t('common.daysShort')}</strong>
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {t('dashboard.deductedQuota', { days: req.deducted_days })}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm">{req.reason}</p>
                      {req.review_note && (
                        <p
                          className="text-xs italic mt-1"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {t('leave.hrNote', { note: req.review_note })}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openDetailModal(req.id)}
                        disabled={detailLoading}
                        className="flex-1 gap-1.5"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                        <span>{t('leave.detailBtn')}</span>
                      </Button>
                      {(req.status === 'PENDING' || req.status === 'APPROVED') && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => setCancelTargetId(req.id)}
                          className="flex-1 gap-1.5"
                        >
                          <XCircle className="size-3.5" aria-hidden="true" />
                          <span>{t('common.cancel')}</span>
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* STATE 2: Tablet 2-Column Ledger Grid (640px - 1023px) */}
            <div className="hidden sm:grid lg:hidden sm:grid-cols-2 gap-4">
              {requests.map((req) => {
                const startStr = formatDateId(req.start_date);
                const endStr = formatDateId(req.end_date);
                const dateLine = startStr === endStr ? startStr : `${startStr} -> ${endStr}`;
                return (
                  <article
                    key={req.id}
                    className="rounded-lg border p-4 flex flex-col justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-sm">
                            {getTypeName(req.leave_type_id, req.leave_type_code)}
                          </h3>
                          <p className="font-mono text-xs font-semibold mt-0.5">{dateLine}</p>
                        </div>
                        <StatusStamp status={req.status} />
                      </div>

                      <div
                        className="py-2 px-3 rounded border-y border-dashed font-mono text-xs flex items-center justify-between"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <span>
                          <strong>{req.total_days} {t('common.days')}</strong>
                        </span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {t('dashboard.deductedQuota', { days: req.deducted_days })}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm line-clamp-2">{req.reason}</p>
                        {req.review_note && (
                          <p
                            className="text-xs italic mt-1"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {t('leave.hrNote', { note: req.review_note })}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openDetailModal(req.id)}
                        disabled={detailLoading}
                        className="flex-1 gap-1.5"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                        <span>{t('leave.detailBtn')}</span>
                      </Button>
                      {(req.status === 'PENDING' || req.status === 'APPROVED') && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={() => setCancelTargetId(req.id)}
                          className="gap-1.5"
                        >
                          <XCircle className="size-3.5" aria-hidden="true" />
                          <span>{t('common.cancel')}</span>
                        </Button>
                      )}
                    </div>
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
                    <th className="py-3.5 pl-5 pr-4 whitespace-nowrap">
                      {t('leave.colDateRange')}
                    </th>
                    <th className="py-3.5 px-5 whitespace-nowrap">
                      {t('leave.colType')}
                    </th>
                    <th className="py-3.5 px-5 whitespace-nowrap">
                      {t('leave.colWorkDays')}
                    </th>
                    <th className="py-3.5 px-5 whitespace-nowrap">
                      {t('leave.colReason')}
                    </th>
                    <th className="py-3.5 px-5 whitespace-nowrap">
                      {t('common.status')}
                    </th>
                    <th className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {requests.map((req) => {
                    const startStr = formatDateId(req.start_date);
                    const endStr = formatDateId(req.end_date);
                    const dateLine = startStr === endStr ? startStr : `${startStr} -> ${endStr}`;
                    return (
                      <tr key={req.id} className="align-middle">
                        <td className="py-4 pl-5 pr-4 font-mono text-xs font-semibold whitespace-nowrap">
                          {dateLine}
                        </td>
                        <td className="py-4 px-5 text-xs font-semibold whitespace-nowrap">
                          {getTypeName(req.leave_type_id, req.leave_type_code)}
                        </td>
                        <td className="py-4 px-5 font-mono text-xs whitespace-nowrap">
                          <div className="font-bold text-sm">
                            {req.total_days} {t('common.days')}
                          </div>
                          <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {t('dashboard.deductedQuota', { days: req.deducted_days })}
                          </div>
                        </td>
                        <td className="py-4 px-5 max-w-xs">
                          <p className="truncate">{req.reason}</p>
                          {req.review_note && (
                            <p
                              className="text-xs italic mt-0.5"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {t('leave.hrNote', { note: req.review_note })}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-5 whitespace-nowrap">
                          <StatusStamp status={req.status} />
                        </td>
                        <td className="py-4 pl-4 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => openDetailModal(req.id)}
                              disabled={detailLoading}
                              className="gap-1.5"
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              <span>{t('leave.detailBtn')}</span>
                            </Button>
                            {(req.status === 'PENDING' || req.status === 'APPROVED') && (
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                onClick={() => setCancelTargetId(req.id)}
                                className="gap-1.5"
                              >
                                <XCircle className="size-3.5" aria-hidden="true" />
                                <span>{t('common.cancel')}</span>
                              </Button>
                            )}
                          </div>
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
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={t('leave.modalTitle')}
        subtitle={
          detailItem
            ? `${formatDateId(detailItem.start_date)} - ${formatDateId(detailItem.end_date)} (${detailItem.total_days} ${t('common.workDays')})`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {detailItem && (
          <div className="space-y-4 text-sm">
            <div
              className="grid grid-cols-2 gap-3 p-3 rounded border"
              style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('common.status')}
                </span>
                <div className="mt-1">
                  <StatusStamp status={detailItem.status as RequestStatus} />
                </div>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colDeducted')}
                </span>
                <span className="font-mono font-bold text-base">
                  {detailItem.deducted_days} {t('common.days')}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.colleaguesOverlap')}
                </span>
                <span className="font-mono font-semibold">
                  {detailItem.conflicts_count} {t('common.people')}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('leave.certDeadlineLabel')}
                </span>
                <span className="font-mono text-xs">
                  {detailItem.certificate_due_at
                    ? formatDateTimeId(detailItem.certificate_due_at)
                    : t('common.notApplicable')}
                </span>
              </div>
            </div>

            <div>
              <span
                className="text-xs font-semibold uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('leave.colReason')}
              </span>
              <p
                className="mt-1 p-3 rounded border"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {detailItem.reason}
              </p>
              {detailItem.review_note && (
                <p
                  className="text-xs italic mt-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('leave.hrNote', { note: detailItem.review_note })}
                </p>
              )}
            </div>

            <div>
              <h3 className="font-bold text-sm mb-2">{t('leave.attachedCertsTitle')}</h3>
              {!detailItem.certificates || detailItem.certificates.length === 0 ? (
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
                  {detailItem.certificates.map((cert) => (
                    <li
                      key={cert.id}
                      className="p-3 rounded border flex flex-wrap items-center justify-between gap-2"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-muted)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-xs truncate">{cert.original_name}</div>
                        <div
                          className="text-xs font-mono"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatBytes(cert.size_bytes)} · {formatDateTimeId(cert.created_at)}
                        </div>
                        {cert.review_note && (
                          <div className="text-xs italic mt-1">{cert.review_note}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusStamp status={cert.review_status} />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setPreviewAttachment({
                              path: `/leave/requests/${detailItem.id}/certificates/${cert.id}`,
                              name: cert.original_name,
                            })
                          }
                          className="gap-1.5"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          <span>{t('leave.viewCertBtn')}</span>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {(detailItem.status === 'PENDING' || detailItem.status === 'APPROVED') && (
              <form
                onSubmit={handleUpsertCertificate}
                className="pt-4 border-t border-dashed space-y-3"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <label htmlFor="upsert-cert-input" className="block text-sm font-bold">
                  {t('leave.upsertCertLabel')}
                </label>
                <input
                  id="upsert-cert-input"
                  type="file"
                  accept="image/jpeg,image/png"
                  required
                  onChange={(e) => setUpsertFile(e.target.files?.[0] || null)}
                  className="w-full text-xs file:mr-3 file:min-h-9 file:px-3 file:py-1.5 file:rounded file:border file:font-semibold"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={upserting || !upsertFile}
                  className="gap-1.5"
                >
                  <Upload className="size-3.5" aria-hidden="true" />
                  <span>
                    {upserting ? t('leave.uploadingBtn') : t('leave.uploadCertBtn')}
                  </span>
                </Button>
              </form>
            )}
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        onConfirm={handleConfirmCancelLeave}
        title={t('common.cancel')}
        description={t('leave.confirmCancel')}
        confirmLabel={t('common.cancel')}
        busy={cancelling}
      />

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
