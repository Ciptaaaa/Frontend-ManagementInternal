import React, { useState } from 'react';
import {
  CalendarCheck2,
  Eye,
  EyeOff,
  FileHeart,
  LogIn,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/atoms/Button';
import { StatusStamp } from '../components/atoms/StatusStamp';
import { AuthLayoutTemplate } from '../components/templates/AuthLayoutTemplate';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../lib/api';

type PolicyTabKey = 'annual' | 'sick' | 'reimb';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<PolicyTabKey>('annual');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const policyTabs: {
    key: PolicyTabKey;
    label: string;
    code: string;
    title: string;
    desc: string;
    metaLeftLabel: string;
    metaLeftValue: string;
    metaRightLabel: string;
    metaRightValue: string;
    stamp: 'APPROVED' | 'VALID' | 'PAID';
    Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }[] = [
    {
      key: 'annual',
      label: t('login.tabAnnual'),
      code: 'ANNUAL · H-1',
      title: t('login.rule1Title'),
      desc: t('login.rule1Desc'),
      metaLeftLabel: t('login.simNoticeLabel'),
      metaLeftValue: 'Min. H-1 Workday',
      metaRightLabel: t('login.simMaxStreakLabel'),
      metaRightValue: '3 Workdays / Yr Quota 12d',
      stamp: 'APPROVED',
      Icon: CalendarCheck2,
    },
    {
      key: 'sick',
      label: t('login.tabSick'),
      code: 'SICK · H+1',
      title: t('login.rule2Title'),
      desc: t('login.rule2Desc'),
      metaLeftLabel: t('login.simCertGraceLabel'),
      metaLeftValue: 'H+1 · 23:59 WIB',
      metaRightLabel: t('login.simDeductionLabel'),
      metaRightValue: '0 Days (With Valid Cert)',
      stamp: 'VALID',
      Icon: FileHeart,
    },
    {
      key: 'reimb',
      label: t('login.tabReimb'),
      code: 'CLAIM · SHA-256',
      title: t('login.rule3Title'),
      desc: t('login.rule3Desc'),
      metaLeftLabel: t('login.simAttachmentsLabel'),
      metaLeftValue: '1 - 5 Receipt Files',
      metaRightLabel: t('login.simVerificationLabel'),
      metaRightValue: 'SHA-256 Duplicate Guard',
      stamp: 'PAID',
      Icon: ReceiptText,
    },
  ];

  const currentPolicy = policyTabs.find((p) => p.key === activeTab) || policyTabs[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const nextFieldErr: Record<string, string> = {};
    if (!email.trim()) nextFieldErr.email = t('login.emailRequired');
    if (!password) nextFieldErr.password = t('login.passwordRequired');
    if (Object.keys(nextFieldErr).length > 0) {
      setFieldErrors(nextFieldErr);
      return;
    }

    setSubmitting(true);
    try {
      const profile = await login(email.trim(), password);
      toast.success(t('toast.welcomeUser', { name: profile.name }));
      if (profile.must_change_password) {
        navigate('/account', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      const apiErr = extractApiError(err);
      toast.error(apiErr.message);
      if (apiErr.details) {
        const mapped: Record<string, string> = {};
        for (const d of apiErr.details) {
          mapped[d.field] = d.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const entryTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AuthLayoutTemplate>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Column: Interactive Policy Ledger & Slip Previewer (7 Cols) */}
        <motion.section
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={entryTransition}
          className="lg:col-span-7 rounded-lg border p-5 sm:p-7 flex flex-col justify-between"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t('login.rulesTag')}
              </span>
              <span
                className="text-xs font-mono font-semibold"
                style={{ color: 'var(--brand-primary)' }}
              >
                WIB (UTC+7)
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold mt-3 leading-tight">
              {t('login.rulesTitle')}
            </h1>
            <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
              {t('login.rulesDesc')}
            </p>

            {/* Interactive Policy Selector Tabs with Motion layoutId */}
            <div className="mt-6">
              <div
                className="text-xs font-mono uppercase mb-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('login.interactiveSimLabel')}
              </div>
              <div
                role="tablist"
                aria-label={t('login.rulesTag')}
                className="grid grid-cols-3 gap-1.5 p-1.5 rounded-md border"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                {policyTabs.map((tab) => {
                  const isActive = tab.key === activeTab;
                  const TabIcon = tab.Icon;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.key)}
                      className="relative min-h-11 px-2.5 py-2 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      style={{
                        color: isActive ? 'var(--brand-on-primary)' : 'var(--text-primary)',
                      }}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="login-policy-pill"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                          className="absolute inset-0 rounded"
                          style={{ backgroundColor: 'var(--brand-primary)' }}
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5 truncate">
                        <TabIcon className="size-3.5 shrink-0" aria-hidden={true} />
                        <span className="truncate">{tab.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Animated Slip Voucher Preview */}
            <div className="mt-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPolicy.key}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                  className="rounded-lg border p-4 sm:p-5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-dashed"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    <div>
                      <span
                        className="text-xs font-mono uppercase block"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {currentPolicy.code}
                      </span>
                      <h2 className="text-base font-bold mt-0.5">{currentPolicy.title}</h2>
                    </div>
                    <StatusStamp status={currentPolicy.stamp} />
                  </div>

                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {currentPolicy.desc}
                  </p>

                  <dl
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-dashed text-xs"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div
                      className="p-2.5 rounded border"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <dt style={{ color: 'var(--text-secondary)' }}>
                        {currentPolicy.metaLeftLabel}
                      </dt>
                      <dd className="font-mono font-bold text-sm mt-0.5">
                        {currentPolicy.metaLeftValue}
                      </dd>
                    </div>
                    <div
                      className="p-2.5 rounded border"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <dt style={{ color: 'var(--text-secondary)' }}>
                        {currentPolicy.metaRightLabel}
                      </dt>
                      <dd className="font-mono font-bold text-sm mt-0.5">
                        {currentPolicy.metaRightValue}
                      </dd>
                    </div>
                  </dl>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div
            className="mt-6 pt-4 border-t border-dashed flex items-center gap-2.5 text-xs"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
          >
            <ShieldCheck
              className="size-4 shrink-0"
              style={{ color: 'var(--brand-primary)' }}
              aria-hidden="true"
            />
            <span>{t('login.securityFootnote')}</span>
          </div>
        </motion.section>

        {/* Right Column: Animated Sign-In Voucher (5 Cols) */}
        <motion.section
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            ...entryTransition,
            delay: shouldReduceMotion ? 0 : 0.08,
          }}
          className="lg:col-span-5 rounded-lg border p-6 sm:p-7 flex flex-col justify-between"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div>
            <div
              className="pb-4 mb-5 border-b border-dashed flex items-start justify-between gap-2"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div>
                <span
                  className="text-xs font-mono uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('login.authTag')}
                </span>
                <h2 className="text-xl font-bold mt-0.5">{t('login.authTitle')}</h2>
              </div>
              <span
                className="px-2 py-0.5 text-xs font-mono font-bold rounded border"
                style={{
                  backgroundColor: 'var(--brand-tint)',
                  color: 'var(--brand-tint-text)',
                  borderColor: 'var(--brand-primary)',
                }}
              >
                JWT + HTTPOnly
              </span>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-semibold mb-1.5">
                  {t('login.emailLabel')}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('login.emailPlaceholder')}
                  className="w-full min-h-11 px-3.5 py-2 rounded-md border text-sm transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: fieldErrors.email
                      ? 'var(--status-rejected-border)'
                      : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                {fieldErrors.email && (
                  <p
                    className="text-xs font-semibold mt-1"
                    style={{ color: 'var(--status-rejected-text)' }}
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold mb-1.5">
                  {t('login.passwordLabel')}
                </label>
                <div className="relative flex items-center">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('login.passwordPlaceholder')}
                    className="w-full min-h-11 pl-3.5 pr-12 py-2 rounded-md border text-sm transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: fieldErrors.password
                        ? 'var(--status-rejected-border)'
                        : 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? t('login.hidePassword') : t('login.showPassword')
                    }
                    title={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                    className="absolute right-1 size-9 rounded inline-flex items-center justify-center transition-colors"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p
                    className="text-xs font-semibold mt-1"
                    style={{ color: 'var(--status-rejected-text)' }}
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button type="submit" disabled={submitting} fullWidth className="gap-2">
                  <LogIn className="size-4" aria-hidden="true" />
                  <span>{submitting ? t('login.submitting') : t('login.submitCta')}</span>
                </Button>
              </div>
            </form>
          </div>

          <div
            className="mt-6 pt-4 border-t border-dashed text-xs space-y-1"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              {t('login.roleAccessTitle')}
            </div>
            <p>{t('login.roleAccessDesc')}</p>
          </div>
        </motion.section>
      </div>
    </AuthLayoutTemplate>
  );
}
