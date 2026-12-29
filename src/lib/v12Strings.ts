import type { Locale } from '../types/finance';

export interface V12Strings {
  repeatCountLabel: string;
  repeatUnlimited: string;
  repeatPreviewFinite: string;
  repeatPreviewUnlimited: string;
  unlabeledOther: string;
  topOtherIncludes: string;
}

const V12_DICT: Record<Locale, V12Strings> = {
  'pt-BR': {
    repeatCountLabel: 'Quantas vezes repetir?',
    repeatUnlimited: 'Sem limite',
    repeatPreviewFinite: '{n} meses ({from} → {to})',
    repeatPreviewUnlimited: 'Repete nos meses seguintes a partir de {from}',
    unlabeledOther: 'Sem especificação',
    topOtherIncludes: 'Detalhamento:',
  },
  'en-US': {
    repeatCountLabel: 'Repeat how many times?',
    repeatUnlimited: 'Unlimited',
    repeatPreviewFinite: '{n} months ({from} → {to})',
    repeatPreviewUnlimited: 'Repeats in following months from {from}',
    unlabeledOther: 'Unspecified',
    topOtherIncludes: 'Includes:',
  },
  'es-ES': {
    repeatCountLabel: '¿Cuántas veces repetir?',
    repeatUnlimited: 'Sin límite',
    repeatPreviewFinite: '{n} meses ({from} → {to})',
    repeatPreviewUnlimited: 'Se repite en los meses siguientes desde {from}',
    unlabeledOther: 'Sin especificar',
    topOtherIncludes: 'Detalle:',
  },
  'fr-FR': {
    repeatCountLabel: 'Répéter combien de fois ?',
    repeatUnlimited: 'Illimité',
    repeatPreviewFinite: '{n} mois ({from} → {to})',
    repeatPreviewUnlimited: 'Se répète les mois suivants à partir de {from}',
    unlabeledOther: 'Non précisé',
    topOtherIncludes: 'Détail :',
  },
  'de-DE': {
    repeatCountLabel: 'Wie oft wiederholen?',
    repeatUnlimited: 'Unbegrenzt',
    repeatPreviewFinite: '{n} Monate ({from} → {to})',
    repeatPreviewUnlimited: 'Wiederholt sich in den Folgemonaten ab {from}',
    unlabeledOther: 'Nicht angegeben',
    topOtherIncludes: 'Aufschlüsselung:',
  },
  'ja-JP': {
    repeatCountLabel: '何回繰り返しますか？',
    repeatUnlimited: '無制限',
    repeatPreviewFinite: '{n}か月（{from} → {to}）',
    repeatPreviewUnlimited: '{from}以降、翌月以降に自動繰り返し',
    unlabeledOther: '未指定',
    topOtherIncludes: '内訳:',
  },
  'hi-IN': {
    repeatCountLabel: 'कितनी बार दोहराना है?',
    repeatUnlimited: 'असीमित',
    repeatPreviewFinite: '{n} महीने ({from} → {to})',
    repeatPreviewUnlimited: '{from} से आगे के महीनों में दोहराएगा',
    unlabeledOther: 'अनिर्दिष्ट',
    topOtherIncludes: 'विवरण:',
  },
  'ar-SA': {
    repeatCountLabel: 'كم مرة يتكرر؟',
    repeatUnlimited: 'بلا حد',
    repeatPreviewFinite: '{n} أشهر ({from} ← {to})',
    repeatPreviewUnlimited: 'يتكرر في الأشهر التالية بدءًا من {from}',
    unlabeledOther: 'غير محدد',
    topOtherIncludes: 'التفاصيل:',
  },
  'ru-RU': {
    repeatCountLabel: 'Сколько раз повторять?',
    repeatUnlimited: 'Без ограничений',
    repeatPreviewFinite: '{n} мес. ({from} → {to})',
    repeatPreviewUnlimited: 'Повторяется в последующих месяцах с {from}',
    unlabeledOther: 'Без уточнения',
    topOtherIncludes: 'Состав:',
  },
};

export function getV12Strings(locale: Locale): V12Strings {
  return V12_DICT[locale] ?? V12_DICT['en-US'];
}
