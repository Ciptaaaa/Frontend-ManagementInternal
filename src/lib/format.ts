import { format, parseISO, isValid } from 'date-fns';
import { enUS, id as localeId } from 'date-fns/locale';
import i18n from '../i18n';

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return 'Rp 0';
  return idrFormatter.format(amount);
}

export function formatDateId(dateStr: string | null | undefined, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return i18n.t('common.notRecorded');
  try {
    const parsed = parseISO(dateStr);
    if (!isValid(parsed)) return dateStr;
    const isEn = i18n.language?.startsWith('en');
    return format(parsed, pattern, { locale: isEn ? enUS : localeId });
  } catch {
    return dateStr;
  }
}

export function formatDateTimeId(dateStr: string | null | undefined): string {
  return formatDateId(dateStr, 'dd MMM yyyy, HH:mm');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function todayIsoDate(): string {
  return format(new Date(), 'yyyy-MM-dd');
}
