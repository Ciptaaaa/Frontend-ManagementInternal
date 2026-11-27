import React from 'react';

interface PageHeaderProps {
  tag: string;
  title: string;
  actions?: React.ReactNode;
}

export function PageHeader({ tag, title, actions }: PageHeaderProps) {
  return (
    <div
      className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b"
      style={{ borderColor: 'var(--border-strong)' }}
    >
      <div>
        <span
          className="text-xs font-mono uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          {tag}
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
