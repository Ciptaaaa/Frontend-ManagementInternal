import React, { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShellTemplate } from './components/templates/AppShellTemplate';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const LeavePage = lazy(() =>
  import('./pages/LeavePage').then((m) => ({ default: m.LeavePage }))
);
const ReimbursementPage = lazy(() =>
  import('./pages/ReimbursementPage').then((m) => ({ default: m.ReimbursementPage }))
);
const HolidaysPage = lazy(() =>
  import('./pages/HolidaysPage').then((m) => ({ default: m.HolidaysPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AdminLeavePage = lazy(() =>
  import('./pages/AdminLeavePage').then((m) => ({ default: m.AdminLeavePage }))
);
const AdminReimbursementPage = lazy(() =>
  import('./pages/AdminReimbursementPage').then((m) => ({ default: m.AdminReimbursementPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminSystemPage = lazy(() =>
  import('./pages/AdminSystemPage').then((m) => ({ default: m.AdminSystemPage }))
);

function RouteLoadingFallback() {
  const { t } = useTranslation();
  return (
    <div
      className="py-12 text-center"
      style={{ color: 'var(--text-primary)' }}
      role="status"
    >
      <p className="font-semibold text-sm">{t('common.loading')}</p>
    </div>
  );
}

function ProtectedGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div
        className="min-h-dvh flex items-center justify-center p-6"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
        role="status"
      >
        <div className="text-center">
          <p className="font-bold text-base">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function PublicOnlyLogin() {
  const { user, isLoading } = useAuth();
  if (!isLoading && user) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

function AppToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="top-right"
      theme={theme}
      richColors
      closeButton
      toastOptions={{
        className: 'font-sans text-sm',
      }}
    />
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppToaster />
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/login" element={<PublicOnlyLogin />} />

              <Route
                element={
                  <ProtectedGuard>
                    <AppShellTemplate />
                  </ProtectedGuard>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/leave" element={<LeavePage />} />
                <Route path="/reimbursements" element={<ReimbursementPage />} />
                <Route path="/holidays" element={<HolidaysPage />} />
                <Route path="/account" element={<AccountPage />} />

                <Route
                  path="/admin/leave"
                  element={
                    <AdminGuard>
                      <AdminLeavePage />
                    </AdminGuard>
                  }
                />
                <Route
                  path="/admin/reimbursements"
                  element={
                    <AdminGuard>
                      <AdminReimbursementPage />
                    </AdminGuard>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <AdminGuard>
                      <AdminUsersPage />
                    </AdminGuard>
                  }
                />
                <Route
                  path="/admin/system"
                  element={
                    <AdminGuard>
                      <AdminSystemPage />
                    </AdminGuard>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
