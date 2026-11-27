import React from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShellTemplate } from './components/templates/AppShellTemplate';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AccountPage } from './pages/AccountPage';
import { AdminLeavePage } from './pages/AdminLeavePage';
import { AdminReimbursementPage } from './pages/AdminReimbursementPage';
import { AdminSystemPage } from './pages/AdminSystemPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { DashboardPage } from './pages/DashboardPage';
import { HolidaysPage } from './pages/HolidaysPage';
import { LeavePage } from './pages/LeavePage';
import { LoginPage } from './pages/LoginPage';
import { ReimbursementPage } from './pages/ReimbursementPage';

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
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
