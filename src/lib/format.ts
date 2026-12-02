import { localeIntl, type Locale } from '@/i18n/config';
import { appTimeZone } from './env';
import { toNumber } from './utils';

export type CurrencyConfig = {
  code: string;
  symbolAr: string;
  symbolLatin: string;
};

export const defaultCurrency: CurrencyConfig = {
  code: 'DZD',
  symbolAr: 'د.ج',
  symbolLatin: 'DA',
};

export function formatMoney(
  amount: number | string | null | undefined,
  locale: Locale,
  currency: CurrencyConfig = defaultCurrency,
): string {
  const value = toNumber(amount);
  const symbol = locale === 'ar' ? currency.symbolAr : currency.symbolLatin;
  const number = new Intl.NumberFormat(localeIntl[locale], {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
  return `${number} ${symbol}`;
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(localeIntl[locale]).format(value);
}

export function formatDate(
  date: Date | string | null | undefined,
  locale: Locale,
  style: 'long' | 'medium' | 'short' = 'long',
): string {
  if (!date) return '';
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return '';
  return new Intl.DateTimeFormat(localeIntl[locale], {
    dateStyle: style,
    timeZone: appTimeZone,
  }).format(value);
}

export function formatDateTime(date: Date | string | null | undefined, locale: Locale): string {
  if (!date) return '';
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return '';
  return new Intl.DateTimeFormat(localeIntl[locale], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: appTimeZone,
  }).format(value);
}

/** ISO date (YYYY-MM-DD) for `<input type="date">` values. */
export function toDateInput(date: Date | string | null | undefined): string {
  if (!date) return '';
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return '';
  return value.toISOString().slice(0, 10);
}

/** ISO date-time (YYYY-MM-DDTHH:mm) for `<input type="datetime-local">` values. */
export function toDateTimeInput(date: Date | string | null | undefined): string {
  if (!date) return '';
  const value = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return '';
  return value.toISOString().slice(0, 16);
}
