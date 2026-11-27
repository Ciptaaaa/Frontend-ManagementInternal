import { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { PageHeader } from '../components/molecules/PageHeader';
import { PaginationBar } from '../components/molecules/PaginationBar';
import { api, extractApiError } from '../lib/api';
import { formatDateTimeId } from '../lib/format';
import type { APIResponse, AuditLogRow, NotificationRow, PaginationMeta } from '../types/api';

export function AdminSystemPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'audit' | 'notifications'>('audit');

  const [audits, setAudits] = useState<AuditLogRow[]>([]);
  const [auditMeta, setAuditMeta] = useState<PaginationMeta | null>(null);
  const [auditPage, setAuditPage] = useState(1);
  const [entityTypeFilter, setEntityTypeFilter] = useState('');

  const [notifs, setNotifs] = useState<NotificationRow[]>([]);
  const [notifMeta, setNotifMeta] = useState<PaginationMeta | null>(null);
  const [notifPage, setNotifPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSystemData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (activeTab === 'audit') {
        const params = new URLSearchParams({ page: String(auditPage), limit: '15' });
        if (entityTypeFilter) params.set('entity_type', entityTypeFilter);
        const res = await api.get<APIResponse<AuditLogRow[]>>(
          `/admin/audit-logs?${params.toString()}`
        );
        setAudits(res.data.data ?? []);
        setAuditMeta(res.data.meta ?? null);
      } else {
        const params = new URLSearchParams({ page: String(notifPage), limit: '15' });
        const res = await api.get<APIResponse<NotificationRow[]>>(
          `/admin/notifications?${params.toString()}`
        );
        setNotifs(res.data.data ?? []);
        setNotifMeta(res.data.meta ?? null);
      }
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [activeTab, auditPage, entityTypeFilter, notifPage]);

  useEffect(() => {
    loadSystemData();
  }, [loadSystemData]);

  const handleResendNotification = async (id: string) => {
    try {
      await api.post(`/admin/notifications/${id}/resend`, {});
      toast.success(t('toast.notifResent'));
      await loadSystemData();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        tag={t('admin.systemTag')}
        title={t('admin.systemTitle')}
        actions={
          <div className="flex items-center gap-2" role="tablist">
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audit'}
              variant={activeTab === 'audit' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('audit')}
            >
              {t('admin.tabAudit')}
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notifications'}
              variant={activeTab === 'notifications' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('notifications')}
            >
              {t('admin.tabNotif')}
            </Button>
          </div>
        }
      />

      <section
        className="rounded-lg border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
      >
        {activeTab === 'audit' && (
          <div
            className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <h2 className="text-lg font-bold">{t('admin.tabAudit')}</h2>
            <div>
              <select
                aria-label="Entity"
                value={entityTypeFilter}
                onChange={(e) => {
                  setEntityTypeFilter(e.target.value);
                  setAuditPage(1);
                }}
                className="min-h-11 px-3 py-1.5 rounded-md border text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <option value="">ALL ENTITIES</option>
                <option value="leave_request">leave_request</option>
                <option value="leave_attachment">leave_attachment</option>
                <option value="reimbursement">reimbursement</option>
                <option value="user">user</option>
                <option value="holiday">holiday</option>
              </select>
            </div>
          </div>
        )}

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

        {!loading && !errorMsg && activeTab === 'audit' && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr
                    className="border-b text-xs uppercase font-mono"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                  >
                    <th className="py-2.5 pr-4">Timestamp</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Entity</th>
                    <th className="py-2.5 px-3">IP</th>
                    <th className="py-2.5 pl-3">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {audits.map((row) => (
                    <tr key={row.ID}>
                      <td className="py-2.5 pr-4 font-mono text-xs whitespace-nowrap">
                        {formatDateTimeId(row.CreatedAt)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs font-bold">{row.Action}</td>
                      <td className="py-2.5 px-3 font-mono text-xs">
                        {row.EntityType}
                        {row.EntityID ? ` (${row.EntityID.slice(0, 8)})` : ''}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs">{row.IP || '-'}</td>
                      <td className="py-2.5 pl-3 font-mono text-xs max-w-md truncate">
                        {row.Metadata ? JSON.stringify(row.Metadata) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar meta={auditMeta} onPageChange={setAuditPage} />
          </>
        )}

        {!loading && !errorMsg && activeTab === 'notifications' && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr
                    className="border-b text-xs uppercase font-mono"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                  >
                    <th className="py-2.5 pr-4">Created</th>
                    <th className="py-2.5 px-3">Kind</th>
                    <th className="py-2.5 px-3">Attempts</th>
                    <th className="py-2.5 px-3">Last Error</th>
                    <th className="py-2.5 pl-3 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {notifs.map((n) => (
                    <tr key={n.ID}>
                      <td className="py-3 pr-4 font-mono text-xs whitespace-nowrap">
                        {formatDateTimeId(n.CreatedAt)}
                      </td>
                      <td className="p-3 font-mono text-xs font-bold">{n.Kind}</td>
                      <td className="p-3 font-mono text-xs">{n.Attempts}x</td>
                      <td
                        className="p-3 text-xs max-w-sm truncate"
                        style={{ color: 'var(--status-rejected-text)' }}
                      >
                        {n.LastError || '-'}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleResendNotification(n.ID)}
                          className="gap-1.5"
                        >
                          <Send className="size-3.5" aria-hidden="true" />
                          <span>{t('admin.resendBtn')}</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar meta={notifMeta} onPageChange={setNotifPage} />
          </>
        )}
      </section>
    </div>
  );
}
