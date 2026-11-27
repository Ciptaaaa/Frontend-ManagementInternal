import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Send, XCircle } from 'lucide-react';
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
import {
  formatBytes,
  formatDateId,
  formatDateTimeId,
  formatRupiah,
  todayIsoDate,
} from '../lib/format';
import type {
  APIResponse,
  PaginationMeta,
  ReimbursementCategoryResponse,
  ReimbursementResponse,
} from '../types/api';

export function ReimbursementPage() {
  const { t } = useTranslation();

  const [categories, setCategories] = useState<ReimbursementCategoryResponse[]>([]);
  const [items, setItems] = useState<ReimbursementResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [expenseDate, setExpenseDate] = useState<string>(todayIsoDate());
  const [description, setDescription] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);

  const [detailItem, setDetailItem] = useState<ReimbursementResponse | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<{
    path: string;
    name: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (statusFilter) params.set('status', statusFilter);

      const [catRes, listRes] = await Promise.all([
        api.get<APIResponse<ReimbursementCategoryResponse[]>>('/reimbursement-categories'),
        api.get<APIResponse<ReimbursementResponse[]>>(`/reimbursements/me?${params.toString()}`),
      ]);

      const loadedCats = catRes.data.data ?? [];
      setCategories(loadedCats);
      if (loadedCats.length > 0 && !categoryId) {
        setCategoryId(loadedCats[0].id);
      }
      setItems(listRes.data.data ?? []);
      setMeta(listRes.data.meta ?? null);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedCategory = categories.find((c) => c.id === categoryId) || null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setFiles(selected.slice(0, 5));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) return;
    const numericAmount = Number(amount);
    if (!Number.isInteger(numericAmount) || numericAmount <= 0) {
      toast.error(t('reimb.amountLabel'));
      return;
    }
    if (files.length < 1 || files.length > 5) {
      toast.error(t('reimb.uploadLabel'));
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category_id', categoryId);
      formData.append('title', title.trim());
      formData.append('amount', String(numericAmount));
      formData.append('expense_date', expenseDate);
      if (description.trim()) {
        formData.append('description', description.trim());
      }
      for (const f of files) {
        formData.append('attachments', f);
      }

      await api.post('/reimbursements', formData);
      toast.success(t('toast.reimbSubmitted'));
      setTitle('');
      setAmount('');
      setDescription('');
      setFiles([]);
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await api.get<APIResponse<ReimbursementResponse>>(`/reimbursements/${id}`);
      setDetailItem(res.data.data ?? null);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetId) return;
    setCancelling(true);
    try {
      await api.patch(`/reimbursements/${cancelTargetId}/cancel`, {});
      toast.success(t('toast.reimbCancelled'));
      if (detailItem?.id === cancelTargetId) setDetailItem(null);
      setCancelTargetId(null);
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setCancelling(false);
    }
  };

  const getCategoryName = (id: string) => {
    const found = categories.find((c) => c.id === id);
    return found ? found.name : 'Category';
  };

  return (
    <div className="space-y-6">
      <PageHeader tag={t('reimb.tag')} title={t('reimb.title')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className="lg:col-span-7 rounded-lg border p-5 sm:p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <div
            className="pb-3 mb-4 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <h2 className="text-lg font-bold">{t('reimb.formTitle')}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t('reimb.formSub')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reimb-category" className="block text-sm font-semibold mb-1.5">
                  {t('reimb.categoryLabel')}
                </label>
                <select
                  id="reimb-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reimb-date" className="block text-sm font-semibold mb-1.5">
                  {t('reimb.expenseDateLabel')}
                </label>
                <input
                  id="reimb-date"
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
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
              <label htmlFor="reimb-title" className="block text-sm font-semibold mb-1.5">
                {t('reimb.titleLabel')}
              </label>
              <input
                id="reimb-title"
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('reimb.titlePlaceholder')}
                className="w-full min-h-11 px-3.5 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label htmlFor="reimb-amount" className="block text-sm font-semibold mb-1.5">
                {t('reimb.amountLabel')}
              </label>
              <input
                id="reimb-amount"
                type="number"
                required
                min={1}
                step={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={t('reimb.amountPlaceholder')}
                className="w-full min-h-11 px-3.5 py-2 rounded-md border text-sm font-mono"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
              {selectedCategory?.max_amount && (
                <p
                  className="text-xs font-mono mt-1"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('reimb.maxCeilingHint', {
                    name: selectedCategory.name,
                    amount: formatRupiah(selectedCategory.max_amount),
                  })}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reimb-desc" className="block text-sm font-semibold mb-1.5">
                {t('reimb.descLabel')}
              </label>
              <textarea
                id="reimb-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('reimb.descPlaceholder')}
                className="w-full px-3.5 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div
              className="p-3.5 rounded-md border"
              style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
            >
              <label htmlFor="reimb-attachments" className="block text-sm font-semibold mb-1">
                {t('reimb.uploadLabel')}
              </label>
              <input
                id="reimb-attachments"
                type="file"
                multiple
                accept="image/jpeg,image/png"
                required
                onChange={handleFileChange}
                className="w-full text-xs file:mr-3 file:min-h-9 file:px-3 file:py-1.5 file:rounded file:border file:font-semibold"
              />
              {files.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs font-mono">
                  {files.map((f, idx) => (
                    <li key={idx}>
                      {idx + 1}. {f.name} ({formatBytes(f.size)})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting || categories.length === 0}
              className="gap-2"
            >
              <Send className="size-4" aria-hidden="true" />
              <span>{submitting ? t('reimb.submittingBtn') : t('reimb.submitBtn')}</span>
            </Button>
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
              {t('reimb.ceilingTag')}
            </span>
            <h2 className="text-lg font-bold mt-0.5">{t('reimb.ceilingTitle')}</h2>
          </div>

          <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="py-2.5 flex items-center justify-between gap-2 text-sm"
              >
                <div>
                  <div className="font-semibold">{cat.name}</div>
                  <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                    {cat.code}
                  </div>
                </div>
                <div className="font-mono font-bold text-xs">
                  {cat.max_amount ? formatRupiah(cat.max_amount) : t('common.noLimit')}
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <section
        className="rounded-lg border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-dashed"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div>
            <h2 className="text-lg font-bold">{t('reimb.historyTitle')}</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('reimb.historySub')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filter-reimb-status" className="text-xs font-semibold">
              {t('common.status')}:
            </label>
            <select
              id="filter-reimb-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 px-3 py-1.5 rounded-md border text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="">{t('common.allStatuses')}</option>
              <option value="PENDING">{t('status.PENDING')} (PENDING)</option>
              <option value="APPROVED">{t('status.APPROVED')} (APPROVED)</option>
              <option value="PAID">{t('status.PAID')} (PAID)</option>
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

        {!loading && !errorMsg && items.length === 0 && (
          <div
            className="py-10 px-4 text-center rounded-md border"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
          >
            <p className="font-semibold">{t('reimb.emptyTitle')}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              {t('reimb.emptySub')}
            </p>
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
                  <th className="py-2.5 pr-4">{t('reimb.colDate')}</th>
                  <th className="py-2.5 px-3">{t('reimb.colTitleCat')}</th>
                  <th className="py-2.5 px-3">{t('reimb.colSubmitted')}</th>
                  <th className="py-2.5 px-3">{t('reimb.colApproved')}</th>
                  <th className="py-2.5 px-3">{t('common.status')}</th>
                  <th className="py-2.5 pl-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-mono text-xs whitespace-nowrap">
                      {formatDateId(item.expense_date)}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold">{item.title}</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {getCategoryName(item.category_id)}
                      </div>
                    </td>
                    <td className="p-3 font-mono text-xs font-semibold whitespace-nowrap">
                      {formatRupiah(item.amount)}
                    </td>
                    <td className="p-3 font-mono text-xs font-bold whitespace-nowrap">
                      {item.approved_amount !== null ? formatRupiah(item.approved_amount) : '-'}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <StatusStamp status={item.status} />
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => openDetail(item.id)}
                          className="gap-1.5"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          <span>{t('reimb.detailBtn')}</span>
                        </Button>
                        {item.status === 'PENDING' && (
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => setCancelTargetId(item.id)}
                            className="gap-1.5"
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            <span>{t('common.cancel')}</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar meta={meta} onPageChange={setPage} />
      </section>

      <ModalDialog
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={t('reimb.modalTitle')}
        subtitle={detailItem?.title}
        maxWidthClass="max-w-xl"
      >
        {detailItem && (
          <div className="space-y-4 text-sm">
            <div
              className="grid grid-cols-2 gap-3 p-3.5 rounded border"
              style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('common.status')}
                </span>
                <div className="mt-1">
                  <StatusStamp status={detailItem.status} />
                </div>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('reimb.colDate')}
                </span>
                <span className="font-mono font-bold">
                  {formatDateId(detailItem.expense_date)}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('reimb.colSubmitted')}
                </span>
                <span className="font-mono font-bold">{formatRupiah(detailItem.amount)}</span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('reimb.colApproved')}
                </span>
                <span className="font-mono font-bold">
                  {detailItem.approved_amount !== null
                    ? formatRupiah(detailItem.approved_amount)
                    : t('common.notDecided')}
                </span>
              </div>
            </div>

            {detailItem.description && (
              <div>
                <span
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('common.notes')}
                </span>
                <p
                  className="mt-1 p-3 rounded border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {detailItem.description}
                </p>
              </div>
            )}

            {detailItem.paid_at && (
              <div
                className="p-3 rounded border"
                style={{
                  borderColor: 'var(--status-paid-border)',
                  backgroundColor: 'var(--status-paid-bg)',
                  color: 'var(--status-paid-text)',
                }}
              >
                <span className="text-xs font-bold block">
                  {t('reimb.paidAtBanner', { date: formatDateTimeId(detailItem.paid_at) })}
                </span>
                {detailItem.payment_note && (
                  <p className="text-xs mt-0.5">{detailItem.payment_note}</p>
                )}
              </div>
            )}

            <div>
              <h3 className="font-bold text-sm mb-2">{t('reimb.attachedReceiptsTitle')}</h3>
              {detailItem.attachments && detailItem.attachments.length > 0 && (
                <ul className="space-y-2">
                  {detailItem.attachments.map((att) => (
                    <li
                      key={att.id}
                      className="p-3 rounded border flex items-center justify-between gap-2"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-muted)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-xs truncate">{att.original_name}</div>
                        <div
                          className="text-xs font-mono"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatBytes(att.size_bytes)}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setPreviewAttachment({
                            path: `/reimbursements/${detailItem.id}/attachments/${att.id}`,
                            name: att.original_name,
                          })
                        }
                        className="gap-1.5"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                        <span>{t('reimb.viewReceiptBtn')}</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        onConfirm={handleConfirmCancel}
        title={t('common.cancel')}
        description={`${t('common.cancel')}?`}
        confirmLabel={t('common.cancel')}
        busy={cancelling}
      />

      <AttachmentPreviewModal
        isOpen={Boolean(previewAttachment)}
        onClose={() => setPreviewAttachment(null)}
        title={t('reimb.attachedReceiptsTitle')}
        endpointPath={previewAttachment?.path ?? null}
        fileName={previewAttachment?.name}
      />
    </div>
  );
}
