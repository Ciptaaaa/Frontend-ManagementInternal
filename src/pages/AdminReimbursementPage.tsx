import React, { useCallback, useEffect, useState } from 'react';
import { Check, Eye, Plus, Wallet, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { StatusStamp } from '../components/atoms/StatusStamp';
import { ModalDialog } from '../components/molecules/ModalDialog';
import { PageHeader } from '../components/molecules/PageHeader';
import { PaginationBar } from '../components/molecules/PaginationBar';
import { AttachmentPreviewModal } from '../components/organisms/AttachmentPreviewModal';
import { api, extractApiError } from '../lib/api';
import { formatBytes, formatDateId, formatDateTimeId, formatRupiah } from '../lib/format';
import type {
  APIResponse,
  PaginationMeta,
  ReimbursementCategoryResponse,
  ReimbursementResponse,
  UserResponse,
} from '../types/api';

export function AdminReimbursementPage() {
  const { t } = useTranslation();

  const [items, setItems] = useState<ReimbursementResponse[]>([]);
  const [categories, setCategories] = useState<ReimbursementCategoryResponse[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, UserResponse>>({});
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [duplicateOnly, setDuplicateOnly] = useState<boolean>(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [catCode, setCatCode] = useState('');
  const [catName, setCatName] = useState('');
  const [catMax, setCatMax] = useState('');
  const [catSaving, setCatSaving] = useState(false);

  const [selected, setSelected] = useState<ReimbursementResponse | null>(null);
  const [approvedAmountStr, setApprovedAmountStr] = useState<string>('');
  const [decisionNote, setDecisionNote] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState<string>('');
  const [busy, setBusy] = useState(false);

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
      if (duplicateOnly) params.set('duplicate_suspected', 'true');

      const [reimbRes, catRes, userRes] = await Promise.all([
        api.get<APIResponse<ReimbursementResponse[]>>(
          `/admin/reimbursements?${params.toString()}`
        ),
        api.get<APIResponse<ReimbursementCategoryResponse[]>>(
          '/admin/reimbursement-categories'
        ),
        api.get<APIResponse<UserResponse[]>>('/users?limit=100'),
      ]);

      setItems(reimbRes.data.data ?? []);
      setMeta(reimbRes.data.meta ?? null);
      setCategories(catRes.data.data ?? []);

      const uMap: Record<string, UserResponse> = {};
      for (const u of userRes.data.data ?? []) {
        uMap[u.id] = u;
      }
      setUsersMap(uMap);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, duplicateOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openInspect = async (id: string) => {
    setDecisionNote('');
    setPaymentNote('');
    try {
      const res = await api.get<APIResponse<ReimbursementResponse>>(`/reimbursements/${id}`);
      const detail = res.data.data ?? null;
      setSelected(detail);
      if (detail) {
        setApprovedAmountStr(String(detail.approved_amount ?? detail.amount));
      }
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleAction = async (mode: 'approve' | 'reject' | 'cancel' | 'mark-paid') => {
    if (!selected) return;
    setBusy(true);
    try {
      if (mode === 'approve') {
        const amt = Number(approvedAmountStr);
        await api.patch(`/admin/reimbursements/${selected.id}/approve`, {
          approved_amount: amt > 0 ? amt : undefined,
          note: decisionNote.trim(),
        });
      } else if (mode === 'reject') {
        await api.patch(`/admin/reimbursements/${selected.id}/reject`, {
          note: decisionNote.trim(),
        });
      } else if (mode === 'cancel') {
        await api.patch(`/admin/reimbursements/${selected.id}/cancel`, {
          reason: decisionNote.trim(),
        });
      } else if (mode === 'mark-paid') {
        await api.patch(`/admin/reimbursements/${selected.id}/mark-paid`, {
          payment_note: paymentNote.trim(),
        });
      }

      toast.success(t('toast.decisionSaved', { action: mode.toUpperCase() }));
      setSelected(null);
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatSaving(true);
    try {
      const maxVal = catMax.trim() ? Number(catMax) : null;
      await api.post('/admin/reimbursement-categories', {
        code: catCode.trim().toUpperCase(),
        name: catName.trim(),
        max_amount: maxVal,
      });
      setCatCode('');
      setCatName('');
      setCatMax('');
      toast.success(t('toast.categorySaved'));
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setCatSaving(false);
    }
  };

  const handleToggleCategory = async (cat: ReimbursementCategoryResponse) => {
    try {
      await api.patch(`/admin/reimbursement-categories/${cat.id}`, {
        is_active: !cat.is_active,
      });
      toast.success(cat.is_active ? t('common.inactive') : t('common.active'));
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const getCategoryName = (catId: string) => {
    const found = categories.find((c) => c.id === catId);
    return found ? `${found.name} (${found.code})` : 'Category';
  };

  return (
    <div className="space-y-6">
      <PageHeader tag={t('admin.reimbTag')} title={t('admin.reimbTitle')} />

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
              <label htmlFor="adm-reimb-status" className="text-xs font-semibold mr-2">
                {t('common.status')}:
              </label>
              <select
                id="adm-reimb-status"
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
                <option value="PAID">{t('status.PAID')}</option>
                <option value="REJECTED">{t('status.REJECTED')}</option>
                <option value="CANCELLED">{t('status.CANCELLED')}</option>
              </select>
            </div>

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
            <p className="font-semibold">{t('reimb.emptyTitle')}</p>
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
                  <th className="py-2.5 px-3">{t('reimb.colDate')}</th>
                  <th className="py-2.5 px-3">{t('reimb.colTitleCat')}</th>
                  <th className="py-2.5 px-3">{t('reimb.colSubmitted')}</th>
                  <th className="py-2.5 px-3">{t('reimb.colApproved')}</th>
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
                        {formatDateId(row.expense_date)}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">{row.title}</div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {getCategoryName(row.category_id)}
                        </div>
                        {row.review_note && (
                          <div
                            className="text-xs italic mt-0.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {t('reimb.financeNote', { note: row.review_note })}
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-mono text-xs font-semibold whitespace-nowrap">
                        {formatRupiah(row.amount)}
                      </td>
                      <td className="p-3 font-mono text-xs font-bold whitespace-nowrap">
                        {row.approved_amount !== null ? formatRupiah(row.approved_amount) : '-'}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <StatusStamp status={row.status} />
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openInspect(row.id)}
                          className="gap-1.5"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          <span>{t('admin.inspectReceiptBtn')}</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className="lg:col-span-5 rounded-lg border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <h2
            className="text-base font-bold pb-2 mb-3 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            {t('admin.createCategoryTitle')}
          </h2>
          <form onSubmit={handleCreateCategory} className="space-y-3 text-sm">
            <div>
              <label htmlFor="cat-code" className="block text-xs font-semibold mb-1">
                Code
              </label>
              <input
                id="cat-code"
                type="text"
                required
                minLength={2}
                maxLength={30}
                value={catCode}
                onChange={(e) => setCatCode(e.target.value)}
                placeholder="MEDICAL"
                className="w-full min-h-11 px-3 py-1.5 rounded-md border font-mono text-xs uppercase"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>
            <div>
              <label htmlFor="cat-name" className="block text-xs font-semibold mb-1">
                {t('reimb.categoryLabel')}
              </label>
              <input
                id="cat-name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>
            <div>
              <label htmlFor="cat-max" className="block text-xs font-semibold mb-1">
                Max (IDR)
              </label>
              <input
                id="cat-max"
                type="number"
                min={1}
                value={catMax}
                onChange={(e) => setCatMax(e.target.value)}
                className="w-full min-h-11 px-3 py-1.5 rounded-md border font-mono text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>
            <Button type="submit" size="sm" disabled={catSaving} className="gap-1.5">
              <Plus className="size-3.5" aria-hidden="true" />
              <span>{t('common.save')}</span>
            </Button>
          </form>
        </section>

        <section
          className="lg:col-span-7 rounded-lg border p-5"
          style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }}
        >
          <h2
            className="text-base font-bold pb-2 mb-3 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            {t('admin.categoryListTitle')}
          </h2>
          <ul className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="py-2.5 flex items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-bold">
                    {cat.name} <span className="font-mono text-xs">({cat.code})</span>
                  </div>
                  <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                    {cat.max_amount ? formatRupiah(cat.max_amount) : t('common.noLimit')} ·{' '}
                    {cat.is_active ? t('common.active') : t('common.inactive')}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleToggleCategory(cat)}
                >
                  {cat.is_active ? t('common.deactivate') : t('common.activate')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ModalDialog
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t('reimb.modalTitle')}
        subtitle={
          selected ? `${usersMap[selected.user_id]?.name || ''} · ${selected.title}` : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded border"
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
                  {t('reimb.colSubmitted')}
                </span>
                <span className="font-mono font-bold text-base">
                  {formatRupiah(selected.amount)}
                </span>
              </div>
              <div>
                <span className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                  {t('reimb.colDate')}
                </span>
                <span className="font-mono font-bold">
                  {formatDateId(selected.expense_date)}
                </span>
              </div>
            </div>

            {selected.review_note && (
              <div
                className="p-3 rounded border text-xs"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t('reimb.financeNote', { note: selected.review_note })}
              </div>
            )}

            <div>
              <h3 className="font-bold text-sm mb-2">{t('reimb.attachedReceiptsTitle')}</h3>
              {selected.attachments && selected.attachments.length > 0 && (
                <ul className="space-y-2">
                  {selected.attachments.map((att) => (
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
                          {formatBytes(att.size_bytes)} · {formatDateTimeId(att.created_at)}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setPreviewAttachment({
                            path: `/reimbursements/${selected.id}/attachments/${att.id}`,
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

            {selected.status === 'PENDING' && (
              <div
                className="pt-4 border-t border-dashed space-y-3"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="approve-amt" className="block text-xs font-bold mb-1">
                      {t('reimb.colApproved')} (IDR)
                    </label>
                    <input
                      id="approve-amt"
                      type="number"
                      min={1}
                      max={selected.amount}
                      value={approvedAmountStr}
                      onChange={(e) => setApprovedAmountStr(e.target.value)}
                      className="w-full min-h-11 px-3 py-1.5 rounded-md border font-mono text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                  </div>
                  <div>
                    <label htmlFor="reimb-decision-note" className="block text-xs font-bold mb-1">
                      {t('common.notes')}
                    </label>
                    <input
                      id="reimb-decision-note"
                      type="text"
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      className="w-full min-h-11 px-3 py-1.5 rounded-md border text-sm"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() => handleAction('approve')}
                    className="gap-1.5"
                  >
                    <Check className="size-3.5" aria-hidden="true" />
                    <span>{t('status.APPROVED')}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={busy}
                    onClick={() => handleAction('reject')}
                    className="gap-1.5"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    <span>{t('status.REJECTED')}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => handleAction('cancel')}
                  >
                    {t('common.cancel')}
                  </Button>
                </div>
              </div>
            )}

            {selected.status === 'APPROVED' && (
              <div
                className="pt-4 border-t border-dashed space-y-3"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <div>
                  <label htmlFor="paid-note" className="block text-xs font-bold mb-1">
                    {t('common.notes')}
                  </label>
                  <input
                    id="paid-note"
                    type="text"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full min-h-11 px-3 py-1.5 rounded-md border text-sm"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                  />
                </div>
                <Button
                  type="button"
                  variant="paid"
                  size="sm"
                  disabled={busy}
                  onClick={() => handleAction('mark-paid')}
                  className="gap-1.5"
                >
                  <Wallet className="size-3.5" aria-hidden="true" />
                  <span>{t('admin.markPaidBtn')}</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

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
