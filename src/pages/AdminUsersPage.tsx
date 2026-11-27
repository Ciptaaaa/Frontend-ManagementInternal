import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { ModalDialog } from '../components/molecules/ModalDialog';
import { PageHeader } from '../components/molecules/PageHeader';
import { PaginationBar } from '../components/molecules/PaginationBar';
import { api, extractApiError } from '../lib/api';
import { formatDateId } from '../lib/format';
import type { APIResponse, PaginationMeta, Role, UserResponse } from '../types/api';

export function AdminUsersPage() {
  const { t } = useTranslation();

  const [users, setUsers] = useState<UserResponse[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [joinDate, setJoinDate] = useState('');
  const [creating, setCreating] = useState(false);

  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<Role>('EMPLOYEE');
  const [editPosition, setEditPosition] = useState('');
  const [editDept, setEditDept] = useState('');
  const [resetPassValue, setResetPassValue] = useState('');
  const [modalBusy, setModalBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);

      const res = await api.get<APIResponse<UserResponse[]>>(`/users?${params.toString()}`);
      setUsers(res.data.data ?? []);
      setMeta(res.data.meta ?? null);
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/users', {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        position: position.trim() || null,
        department: department.trim() || null,
        join_date: joinDate || null,
      });
      setName('');
      setEmail('');
      setPassword('');
      setPosition('');
      setDepartment('');
      setJoinDate('');
      toast.success(t('toast.userCreated'));
      await loadUsers();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (u: UserResponse) => {
    setEditUser(u);
    setEditName(u.name);
    setEditRole(u.role);
    setEditPosition(u.position || '');
    setEditDept(u.department || '');
    setResetPassValue('');
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setModalBusy(true);
    try {
      await api.patch(`/users/${editUser.id}`, {
        name: editName.trim(),
        role: editRole,
        position: editPosition.trim() || null,
        department: editDept.trim() || null,
      });
      toast.success(t('toast.userUpdated'));
      setEditUser(null);
      await loadUsers();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setModalBusy(false);
    }
  };

  const handleToggleStatus = async (u: UserResponse) => {
    try {
      await api.patch(`/users/${u.id}/status`, { is_active: !u.is_active });
      toast.success(u.is_active ? t('common.inactive') : t('common.active'));
      await loadUsers();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser || resetPassValue.length < 10) return;
    setModalBusy(true);
    try {
      await api.post(`/users/${editUser.id}/reset-password`, {
        new_password: resetPassValue,
      });
      toast.success(t('toast.passwordResetSuccess'));
      setResetPassValue('');
      setEditUser(null);
      await loadUsers();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setModalBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader tag={t('admin.usersTag')} title={t('admin.usersTitle')} />

      <section
        className="rounded-lg border p-5 sm:p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
      >
        <h2
          className="text-lg font-bold pb-3 mb-4 border-b border-dashed"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          {t('admin.registerUserTitle')}
        </h2>
        <form
          onSubmit={handleCreateUser}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm"
        >
          <div>
            <label htmlFor="u-name" className="block text-xs font-semibold mb-1">
              {t('account.fullName')}
            </label>
            <input
              id="u-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div>
            <label htmlFor="u-email" className="block text-xs font-semibold mb-1">
              {t('login.emailLabel')}
            </label>
            <input
              id="u-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border font-mono text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div>
            <label htmlFor="u-pass" className="block text-xs font-semibold mb-1">
              {t('login.passwordLabel')} (Min. 10)
            </label>
            <input
              id="u-pass"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div>
            <label htmlFor="u-role" className="block text-xs font-semibold mb-1">
              {t('account.systemRole')}
            </label>
            <select
              id="u-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <option value="EMPLOYEE">EMPLOYEE</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <div>
            <label htmlFor="u-dept" className="block text-xs font-semibold mb-1">
              {t('account.department')}
            </label>
            <input
              id="u-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div>
            <label htmlFor="u-pos" className="block text-xs font-semibold mb-1">
              {t('account.position')}
            </label>
            <input
              id="u-pos"
              type="text"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div>
            <label htmlFor="u-join" className="block text-xs font-semibold mb-1">
              {t('account.joinDate')}
            </label>
            <input
              id="u-join"
              type="date"
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-md border font-mono text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" size="sm" fullWidth disabled={creating} className="gap-1.5">
              <UserPlus className="size-3.5" aria-hidden="true" />
              <span>{t('admin.createUserBtn')}</span>
            </Button>
          </div>
        </form>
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
            <input
              type="search"
              aria-label={t('account.fullName')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('account.fullName')}
              className="min-h-11 px-3 py-1.5 rounded-md border text-xs"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            />

            <select
              aria-label={t('account.systemRole')}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-11 px-3 py-1.5 rounded-md border text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <option value="">ALL ROLES</option>
              <option value="EMPLOYEE">EMPLOYEE</option>
              <option value="ADMIN">ADMIN</option>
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

        {!loading && !errorMsg && users.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className="border-b text-xs uppercase font-mono"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                >
                  <th className="py-2.5 pr-4">{t('account.fullName')}</th>
                  <th className="py-2.5 px-3">{t('account.department')}</th>
                  <th className="py-2.5 px-3">{t('account.systemRole')}</th>
                  <th className="py-2.5 px-3">{t('account.joinDate')}</th>
                  <th className="py-2.5 px-3">{t('common.status')}</th>
                  <th className="py-2.5 pl-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {users.map((u) => (
                  <tr key={u.id} className={!u.is_active ? 'opacity-60' : ''}>
                    <td className="py-3 pr-4">
                      <div className="font-bold">{u.name}</div>
                      <div
                        className="text-xs font-mono"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {u.email}
                      </div>
                    </td>
                    <td className="p-3 text-xs">
                      <div className="font-semibold">{u.department || '-'}</div>
                      <div style={{ color: 'var(--text-secondary)' }}>{u.position || '-'}</div>
                    </td>
                    <td className="p-3 font-mono text-xs font-bold">{u.role}</td>
                    <td className="p-3 font-mono text-xs">{formatDateId(u.join_date)}</td>
                    <td className="p-3 text-xs font-mono">
                      {u.is_active ? t('common.active') : t('common.inactive')}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => openEditModal(u)}
                          className="gap-1"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant={u.is_active ? 'danger' : 'primary'}
                          size="sm"
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.is_active ? t('common.deactivate') : t('common.activate')}
                        </Button>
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
        isOpen={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title={editUser?.name || ''}
        subtitle={editUser?.email}
      >
        {editUser && (
          <div className="space-y-5 text-sm">
            <form onSubmit={handleUpdateUser} className="space-y-3">
              <div>
                <label htmlFor="edit-u-name" className="block text-xs font-bold mb-1">
                  {t('account.fullName')}
                </label>
                <input
                  id="edit-u-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-11 px-3 py-1.5 rounded-md border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-u-role" className="block text-xs font-bold mb-1">
                    {t('account.systemRole')}
                  </label>
                  <select
                    id="edit-u-role"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as Role)}
                    className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <option value="EMPLOYEE">EMPLOYEE</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-u-dept" className="block text-xs font-bold mb-1">
                    {t('account.department')}
                  </label>
                  <input
                    id="edit-u-dept"
                    type="text"
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                    }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="edit-u-pos" className="block text-xs font-bold mb-1">
                  {t('account.position')}
                </label>
                <input
                  id="edit-u-pos"
                  type="text"
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  className="w-full min-h-11 px-3 py-1.5 rounded-md border text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                  }}
                />
              </div>
              <Button type="submit" size="sm" disabled={modalBusy}>
                {t('common.save')}
              </Button>
            </form>

            <form
              onSubmit={handleResetPassword}
              className="pt-4 border-t border-dashed space-y-3"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <label htmlFor="reset-u-pass" className="block text-xs font-bold">
                Reset Password (Min. 10)
              </label>
              <input
                id="reset-u-pass"
                type="password"
                minLength={10}
                required
                value={resetPassValue}
                onChange={(e) => setResetPassValue(e.target.value)}
                className="w-full min-h-11 px-3 py-1.5 rounded-md border text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              />
              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={modalBusy || resetPassValue.length < 10}
              >
                Reset Password
              </Button>
            </form>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
