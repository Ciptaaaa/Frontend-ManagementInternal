import { useTranslation } from 'react-i18next';
import type { PaginationMeta } from '../../types/api';

interface PaginationBarProps {
  meta: PaginationMeta | null;
  onPageChange: (nextPage: number) => void;
}

export function PaginationBar({ meta, onPageChange }: PaginationBarProps) {
  const { t } = useTranslation();
  if (!meta || meta.total_pages <= 1) return null;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <p className="text-xs sm:text-sm font-mono" style={{ color: 'var(--text-secondary)' }}>
        {t('common.pageInfo', {
          page: meta.page,
          totalPages: meta.total_pages,
          total: meta.total,
        })}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          className="min-h-11 px-3 py-1.5 rounded-md border text-xs sm:text-sm font-semibold transition-colors"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          {t('common.prev')}
        </button>
        <button
          type="button"
          disabled={meta.page >= meta.total_pages}
          onClick={() => onPageChange(meta.page + 1)}
          className="min-h-11 px-3 py-1.5 rounded-md border text-xs sm:text-sm font-semibold transition-colors"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          {t('common.next')}
        </button>
      </div>
    </div>
  );
}
