import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { ConfirmDialog } from '../components/molecules/ConfirmDialog';
import { PageHeader } from '../components/molecules/PageHeader';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../lib/api';
import { formatDateId, formatDateTimeId } from '../lib/format';
import type {
  APIResponse,
  HolidayResponse,
  HolidayType,
  SyncHolidayResponse,
  SyncLogResponse,
} from '../types/api';

export function HolidaysPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const isAdmin = user?.role === 'ADMIN';

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState<number>(currentYear);
  const [includeInactive, setIncludeInactive] = useState<boolean>(false);
  const [holidays, setHolidays] = useState<HolidayResponse[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<HolidayType>('NATIONAL');
  const [saving, setSaving] = useState(false);

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ year: String(year) });
      if (isAdmin && includeInactive) {
        params.set('include_inactive', 'true');
      }
      const res = await api.get<APIResponse<HolidayResponse[]>>(`/holidays?${params.toString()}`);
      setHolidays(res.data.data ?? []);

      if (isAdmin) {
        const logRes = await api.get<APIResponse<SyncLogResponse[]>>(
          `/admin/holidays/sync-logs?year=${year}&limit=5`
        );
        setSyncLogs(logRes.data.data ?? []);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [year, isAdmin, includeInactive]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const handleAdminSync = async () => {
    try {
      const res = await api.post<APIResponse<SyncHolidayResponse>>(
        `/admin/holidays/sync?year=${year}`,
        {}
      );
      const d = res.data.data;
      toast.success(
        t('toast.holidaySynced', {
          year,
          status: d?.status,
          upserted: d?.items_upserted,
          received: d?.items_received,
        })
      );
      await loadHolidays();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleMarkReady = async () => {
    try {
      await api.post('/admin/holidays/readiness', {
        year,
        note: `Marked ready manually for ${year}`,
      });
      toast.success(t('toast.holidayMarkedReady', { year }));
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/holidays', {
        date: newDate,
        name: newName.trim(),
        description: newDesc.trim(),
        type: newType,
      });
      setNewDate('');
      setNewName('');
      setNewDesc('');
      toast.success(t('toast.holidayCreated'));
      await loadHolidays();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: HolidayResponse) => {
    try {
      await api.patch(`/admin/holidays/${item.id}`, {
        is_active: !item.is_active,
      });
      toast.success(item.is_active ? t('common.inactive') : t('common.active'));
      await loadHolidays();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/holidays/${deleteTargetId}`);
      toast.success(t('toast.holidayDeleted'));
      setDeleteTargetId(null);
      await loadHolidays();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        tag={t('holidays.tag')}
        title={t('holidays.title')}
        actions={
          <>
            <label htmlFor="holiday-year-select" className="text-xs font-semibold">
              {t('holidays.yearLabel')}
            </label>
            <select
              id="holiday-year-select"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="min-h-11 px-3 py-1.5 rounded-md border text-sm font-mono font-bold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            {isAdmin && (
              <>
                <Button type="button" size="sm" onClick={handleAdminSync} className="gap-1.5">
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>{t('holidays.syncApiBtn', { year })}</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleMarkReady}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>{t('holidays.markReadyBtn', { year })}</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section
            className="lg:col-span-7 rounded-lg border p-5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <h2
              className="text-base font-bold pb-2 mb-3 border-b border-dashed"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              {t('holidays.addManualTitle')}
            </h2>
            <form onSubmit={handleCreateHoliday} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hol-date" className="block text-xs font-semibold mb-1">
                    {t('holidays.dateLabel')}
                  </label>
                  <input
                    id="hol-date"
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full min-h-11 px-3 py-1.5 rounded-md border font-mono text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="hol-type" className="block text-xs font-semibold mb-1">
                    {t('holidays.typeLabel')}
                  </label>
                  <select
                    id="hol-type"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as HolidayType)}
                    className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <option value="NATIONAL">{t('holidays.typeNational')}</option>
                    <option value="COLLECTIVE_LEAVE">{t('holidays.typeCollective')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="hol-name" className="block text-xs font-semibold mb-1">
                  {t('holidays.nameLabel')}
                </label>
                <input
                  id="hol-name"
                  type="text"
                  required
                  minLength={2}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t('holidays.namePlaceholder')}
                  className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="hol-desc" className="block text-xs font-semibold mb-1">
                  {t('holidays.descLabel')}
                </label>
                <input
                  id="hol-desc"
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder={t('holidays.descPlaceholder')}
                  className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              </div>
              <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{t('holidays.saveBtn')}</span>
              </Button>
            </form>
          </section>

          <aside
            className="lg:col-span-5 rounded-lg border p-5"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-strong)' }}
          >
            <h2
              className="text-base font-bold pb-2 mb-3 border-b border-dashed"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              {t('holidays.syncLogTitle', { year })}
            </h2>
            {syncLogs.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('holidays.noSyncLogs', { year })}
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {syncLogs.map((log) => (
                  <li
                    key={log.id}
                    className="p-2.5 rounded border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex justify-between font-mono font-bold">
                      <span>{log.status}</span>
                      <span>{formatDateTimeId(log.created_at)}</span>
                    </div>
                    <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {log.provider} · +{log.items_upserted}/{log.items_received}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      <section
        className="rounded-lg border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-4 pb-3 mb-4 border-b border-dashed"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div>
            <h2 className="text-lg font-bold">{t('holidays.tableTitle', { year })}</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('holidays.tableSub')}
            </p>
          </div>

          {isAdmin && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="size-4"
              />
              <span>{t('holidays.showInactive')}</span>
            </label>
          )}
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

        {!loading && !errorMsg && holidays.length === 0 && (
          <div
            className="py-10 px-4 text-center rounded-md border"
            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}
          >
            <p className="font-semibold">{t('holidays.emptyTitle', { year })}</p>
          </div>
        )}

        {!loading && !errorMsg && holidays.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className="border-b text-xs uppercase font-mono"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                >
                  <th className="py-2.5 pr-4">{t('holidays.colDate')}</th>
                  <th className="py-2.5 px-3">{t('holidays.colName')}</th>
                  <th className="py-2.5 px-3">{t('holidays.colType')}</th>
                  <th className="py-2.5 px-3">{t('holidays.colSource')}</th>
                  {isAdmin && <th className="py-2.5 pl-3 text-right">{t('holidays.colAdmin')}</th>}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {holidays.map((h) => (
                  <tr key={h.id} className={!h.is_active ? 'opacity-60' : ''}>
                    <td className="py-3 pr-4 font-mono text-xs font-bold whitespace-nowrap">
                      {formatDateId(h.date, 'EEEE, dd MMM yyyy')}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold">{h.name}</div>
                      {h.description && (
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {h.description}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-xs font-mono">{h.type}</td>
                    <td className="p-3 text-xs font-mono">
                      {h.source} {h.is_overridden ? '(Override)' : ''}
                    </td>
                    {isAdmin && (
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => handleToggleActive(h)}
                          >
                            {h.is_active ? t('common.deactivate') : t('common.activate')}
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTargetId(h.id)}
                            className="gap-1"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            <span>{t('common.delete')}</span>
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title={t('common.delete')}
        description={`${t('common.delete')}?`}
        confirmLabel={t('common.delete')}
        busy={deleting}
      />
    </div>
  );
}
