import React from 'react';
import {
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  FileCheck2,
  ReceiptText,
  ScrollText,
  UserCheck,
  Users,
  WalletCards,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

export interface NavItemConfig {
  to: string;
  labelKey: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export const employeeNavItems: NavItemConfig[] = [
  {
    to: '/',
    labelKey: 'nav.dashboard',
    Icon: BookOpenCheck,
  },
  {
    to: '/leave',
    labelKey: 'nav.leave',
    Icon: CalendarDays,
  },
  {
    to: '/reimbursements',
    labelKey: 'nav.reimbursements',
    Icon: ReceiptText,
  },
  {
    to: '/holidays',
    labelKey: 'nav.holidays',
    Icon: CalendarClock,
  },
  {
    to: '/account',
    labelKey: 'nav.account',
    Icon: UserCheck,
  },
];

export const adminNavItems: NavItemConfig[] = [
  {
    to: '/admin/leave',
    labelKey: 'nav.adminLeave',
    Icon: FileCheck2,
  },
  {
    to: '/admin/reimbursements',
    labelKey: 'nav.adminReimb',
    Icon: WalletCards,
  },
  {
    to: '/admin/users',
    labelKey: 'nav.adminUsers',
    Icon: Users,
  },
  {
    to: '/admin/system',
    labelKey: 'nav.adminSystem',
    Icon: ScrollText,
  },
];

interface NavigationRailProps {
  isAdmin: boolean;
  collapsed: boolean;
}

export function NavigationRail({ isAdmin, collapsed }: NavigationRailProps) {
  const { t } = useTranslation();

  const renderItem = (item: NavItemConfig) => {
    const label = t(item.labelKey);
    const IconComp = item.Icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.to === '/'}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        className={({ isActive }) =>
          `group flex items-center ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-3'
          } min-h-11 py-2 rounded-md border text-sm transition-colors ${
            isActive ? 'font-bold' : 'font-medium'
          }`
        }
        style={({ isActive }) => ({
          backgroundColor: isActive ? 'var(--brand-tint)' : 'transparent',
          color: isActive ? 'var(--brand-tint-text)' : 'var(--text-primary)',
          borderColor: isActive ? 'var(--brand-primary)' : 'transparent',
        })}
      >
        <IconComp className="size-4 shrink-0" aria-hidden={true} />
        {!collapsed && (
          <span className="flex-1 leading-snug">{label}</span>
        )}
      </NavLink>
    );
  };

  return (
    <nav aria-label={t('common.menu')} className="space-y-1">
      {!collapsed && (
        <div
          className="px-2 py-1 text-xs font-bold uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          {t('nav.employeeGroup')}
        </div>
      )}
      {employeeNavItems.map(renderItem)}

      {isAdmin && (
        <div
          className="mt-5 pt-4 border-t border-dashed space-y-1"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          {!collapsed && (
            <div
              className="px-2 py-1 text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t('nav.adminGroup')}
            </div>
          )}
          {adminNavItems.map(renderItem)}
        </div>
      )}
    </nav>
  );
}
