import communesData from '@/data/algeria-communes.json';
import type { Locale } from '@/i18n/config';

/**
 * Algeria's 58 wilayas (official numbering) with Arabic, French and English names.
 * Commune lists come from `src/data/algeria-communes.json` (see README for the source).
 */
const WILAYA_NAMES: Record<string, { ar: string; fr: string; en: string }> = {
  '01': { ar: 'أدرار', fr: 'Adrar', en: 'Adrar' },
  '02': { ar: 'الشلف', fr: 'Chlef', en: 'Chlef' },
  '03': { ar: 'الأغواط', fr: 'Laghouat', en: 'Laghouat' },
  '04': { ar: 'أم البواقي', fr: 'Oum El Bouaghi', en: 'Oum El Bouaghi' },
  '05': { ar: 'باتنة', fr: 'Batna', en: 'Batna' },
  '06': { ar: 'بجاية', fr: 'Béjaïa', en: 'Béjaïa' },
  '07': { ar: 'بسكرة', fr: 'Biskra', en: 'Biskra' },
  '08': { ar: 'بشار', fr: 'Béchar', en: 'Béchar' },
  '09': { ar: 'البليدة', fr: 'Blida', en: 'Blida' },
  '10': { ar: 'البويرة', fr: 'Bouira', en: 'Bouira' },
  '11': { ar: 'تمنراست', fr: 'Tamanrasset', en: 'Tamanrasset' },
  '12': { ar: 'تبسة', fr: 'Tébessa', en: 'Tébessa' },
  '13': { ar: 'تلمسان', fr: 'Tlemcen', en: 'Tlemcen' },
  '14': { ar: 'تيارت', fr: 'Tiaret', en: 'Tiaret' },
  '15': { ar: 'تيزي وزو', fr: 'Tizi Ouzou', en: 'Tizi Ouzou' },
  '16': { ar: 'الجزائر', fr: 'Alger', en: 'Algiers' },
  '17': { ar: 'الجلفة', fr: 'Djelfa', en: 'Djelfa' },
  '18': { ar: 'جيجل', fr: 'Jijel', en: 'Jijel' },
  '19': { ar: 'سطيف', fr: 'Sétif', en: 'Sétif' },
  '20': { ar: 'سعيدة', fr: 'Saïda', en: 'Saïda' },
  '21': { ar: 'سكيكدة', fr: 'Skikda', en: 'Skikda' },
  '22': { ar: 'سيدي بلعباس', fr: 'Sidi Bel Abbès', en: 'Sidi Bel Abbès' },
  '23': { ar: 'عنابة', fr: 'Annaba', en: 'Annaba' },
  '24': { ar: 'قالمة', fr: 'Guelma', en: 'Guelma' },
  '25': { ar: 'قسنطينة', fr: 'Constantine', en: 'Constantine' },
  '26': { ar: 'المدية', fr: 'Médéa', en: 'Médéa' },
  '27': { ar: 'مستغانم', fr: 'Mostaganem', en: 'Mostaganem' },
  '28': { ar: 'المسيلة', fr: "M'Sila", en: "M'Sila" },
  '29': { ar: 'معسكر', fr: 'Mascara', en: 'Mascara' },
  '30': { ar: 'ورقلة', fr: 'Ouargla', en: 'Ouargla' },
  '31': { ar: 'وهران', fr: 'Oran', en: 'Oran' },
  '32': { ar: 'البيض', fr: 'El Bayadh', en: 'El Bayadh' },
  '33': { ar: 'إليزي', fr: 'Illizi', en: 'Illizi' },
  '34': { ar: 'برج بوعريريج', fr: 'Bordj Bou Arréridj', en: 'Bordj Bou Arréridj' },
  '35': { ar: 'بومرداس', fr: 'Boumerdès', en: 'Boumerdès' },
  '36': { ar: 'الطارف', fr: 'El Tarf', en: 'El Tarf' },
  '37': { ar: 'تندوف', fr: 'Tindouf', en: 'Tindouf' },
  '38': { ar: 'تيسمسيلت', fr: 'Tissemsilt', en: 'Tissemsilt' },
  '39': { ar: 'الوادي', fr: 'El Oued', en: 'El Oued' },
  '40': { ar: 'خنشلة', fr: 'Khenchela', en: 'Khenchela' },
  '41': { ar: 'سوق أهراس', fr: 'Souk Ahras', en: 'Souk Ahras' },
  '42': { ar: 'تيبازة', fr: 'Tipaza', en: 'Tipaza' },
  '43': { ar: 'ميلة', fr: 'Mila', en: 'Mila' },
  '44': { ar: 'عين الدفلى', fr: 'Aïn Defla', en: 'Aïn Defla' },
  '45': { ar: 'النعامة', fr: 'Naâma', en: 'Naâma' },
  '46': { ar: 'عين تموشنت', fr: 'Aïn Témouchent', en: 'Aïn Témouchent' },
  '47': { ar: 'غرداية', fr: 'Ghardaïa', en: 'Ghardaïa' },
  '48': { ar: 'غليزان', fr: 'Relizane', en: 'Relizane' },
  '49': { ar: 'تيميمون', fr: 'Timimoun', en: 'Timimoun' },
  '50': { ar: 'برج باجي مختار', fr: 'Bordj Badji Mokhtar', en: 'Bordj Badji Mokhtar' },
  '51': { ar: 'أولاد جلال', fr: 'Ouled Djellal', en: 'Ouled Djellal' },
  '52': { ar: 'بني عباس', fr: 'Béni Abbès', en: 'Béni Abbès' },
  '53': { ar: 'عين صالح', fr: 'In Salah', en: 'In Salah' },
  '54': { ar: 'عين قزام', fr: 'In Guezzam', en: 'In Guezzam' },
  '55': { ar: 'تقرت', fr: 'Touggourt', en: 'Touggourt' },
  '56': { ar: 'جانت', fr: 'Djanet', en: 'Djanet' },
  '57': { ar: 'المغير', fr: "El M'Ghair", en: "El M'Ghair" },
  '58': { ar: 'المنيعة', fr: 'El Meniaa', en: 'El Meniaa' },
};

export type Commune = { latin: string; ar: string };
export type WilayaInfo = {
  code: string;
  ar: string;
  fr: string;
  en: string;
  communes: Commune[];
};

const raw = communesData as unknown as Record<string, { communes: [string, string][] }>;

export const wilayas: WilayaInfo[] = Object.keys(WILAYA_NAMES)
  .sort()
  .map((code) => ({
    code,
    ...WILAYA_NAMES[code],
    communes: (raw[code]?.communes ?? []).map(([latin, ar]) => ({ latin, ar })),
  }));

export function getWilaya(code: string): WilayaInfo | undefined {
  return wilayas.find((w) => w.code === code);
}

export function getWilayaName(code: string, locale: Locale): string {
  const wilaya = getWilaya(code);
  if (!wilaya) return code;
  return wilaya[locale];
}

/** "16 - الجزائر" style label used in the admin and on invoices. */
export function getWilayaLabel(code: string, locale: Locale): string {
  const wilaya = getWilaya(code);
  if (!wilaya) return code;
  return `${code} - ${wilaya[locale]}`;
}
