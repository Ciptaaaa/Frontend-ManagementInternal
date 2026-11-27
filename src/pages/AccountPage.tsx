import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { PageHeader } from '../components/molecules/PageHeader';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../lib/api';
import { formatDateId } from '../lib/format';

export function AccountPage() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 10 || newPassword !== confirmPassword) {
      toast.error(t('account.newPassLabel'));
      return;
    }

    setSubmitting(true);
    try {
      await api.patch('/auth/change-password', {
        old_password: oldPassword,
        new_password: newPassword,
      });
      toast.success(t('toast.passwordUpdated'));
      setTimeout(async () => {
        await logout();
        navigate('/login', { replace: true });
      }, 1200);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader tag={t('account.tag')} title={t('account.title')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className="lg:col-span-5 rounded-lg border p-5 sm:p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <h2
            className="text-lg font-bold pb-3 mb-4 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            {t('account.cardTitle')}
          </h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('account.fullName')}
              </dt>
              <dd className="font-bold text-base">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('account.registeredEmail')}
              </dt>
              <dd className="font-mono">{user?.email}</dd>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t('account.systemRole')}
                </dt>
                <dd className="font-mono font-bold">{user?.role}</dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t('account.department')}
                </dt>
                <dd className="font-semibold">{user?.department || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t('account.position')}
                </dt>
                <dd className="font-semibold">{user?.position || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t('account.joinDate')}
                </dt>
                <dd className="font-mono text-xs">{formatDateId(user?.join_date)}</dd>
              </div>
            </div>
          </dl>
        </section>

        <section
          className="lg:col-span-7 rounded-lg border p-5 sm:p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <div
            className="pb-3 mb-4 border-b border-dashed"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <h2 className="text-lg font-bold">{t('account.changePassTitle')}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t('account.changePassSub')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="old-pass" className="block text-sm font-semibold mb-1.5">
                {t('account.oldPassLabel')}
              </label>
              <input
                id="old-pass"
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full min-h-11 px-3.5 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <div>
              <label htmlFor="new-pass" className="block text-sm font-semibold mb-1.5">
                {t('account.newPassLabel')}
              </label>
              <input
                id="new-pass"
                type="password"
                required
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full min-h-11 px-3.5 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <div>
              <label htmlFor="confirm-pass" className="block text-sm font-semibold mb-1.5">
                {t('account.confirmPassLabel')}
              </label>
              <input
                id="confirm-pass"
                type="password"
                required
                minLength={10}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-11 px-3.5 py-2 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <Button type="submit" disabled={submitting} className="gap-2">
              <KeyRound className="size-4" aria-hidden="true" />
              <span>{t('account.savePassBtn')}</span>
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
