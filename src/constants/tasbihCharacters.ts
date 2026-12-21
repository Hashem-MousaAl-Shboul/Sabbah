export type TasbihCharacterId =
  | 'traveler'
  | 'sheikh'
  | 'youth'
  | 'scholar'
  | 'sister'
  | 'child';

export interface TasbihCharacterPalette {
  skinHighlight: string;
  skinBase: string;
  skinShadow: string;
  robeHighlight: string;
  robeBase: string;
  robeShadow: string;
  robeRim: string;
  sashFill: string;
  sashTrim: string;
  headwearBase: string;
  headwearShadow: string;
  headwearBand: string;
  trouserBase: string;
  trouserShadow: string;
  sandalFill: string;
  hairColor: string;
  cloakFill?: string;
  cloakTrim?: string;
  cheekTint: string;
}

export interface TasbihCharacterPreset {
  id: TasbihCharacterId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  isFemale?: boolean;
  hasAbaya?: boolean;
  paletteLight: TasbihCharacterPalette;
  paletteDark: TasbihCharacterPalette;
}

export const DEFAULT_TASBIH_CHARACTER_ID: TasbihCharacterId = 'traveler';

export const TASBIH_CHARACTERS: readonly TasbihCharacterPreset[] = [
  {
    id: 'traveler',
    nameAr: 'المسبّح الكلاسيكي',
    nameEn: 'Classic Traveler',
    subtitleAr: 'طاقية بيضاء وثوب تقليدي',
    subtitleEn: 'Kufi cap & classic tunic',
    paletteLight: {
      skinHighlight: '#E7B18A',
      skinBase: '#C88B61',
      skinShadow: '#8B5434',
      robeHighlight: '#FFF9F0',
      robeBase: '#EFE0CC',
      robeShadow: '#B99979',
      robeRim: 'rgba(255, 255, 255, 0.72)',
      sashFill: '#9B4621',
      sashTrim: '#D4A853',
      headwearBase: '#FFFBF4',
      headwearShadow: '#D7C2A8',
      headwearBand: '#B95729',
      trouserBase: '#3A1F14',
      trouserShadow: '#24120B',
      sandalFill: '#783B1F',
      hairColor: '#2B1810',
      cheekTint: 'rgba(217, 95, 67, 0.3)',
    },
    paletteDark: {
      skinHighlight: '#F6CCA8',
      skinBase: '#DFAA82',
      skinShadow: '#9B6B4D',
      robeHighlight: '#F7EFE4',
      robeBase: '#D9CBB9',
      robeShadow: '#8B7D6D',
      robeRim: 'rgba(255, 249, 240, 0.52)',
      sashFill: '#9B5636',
      sashTrim: '#E89B6C',
      headwearBase: '#FFF7EE',
      headwearShadow: '#B8A896',
      headwearBand: '#D4A853',
      trouserBase: '#3B2B25',
      trouserShadow: '#231915',
      sandalFill: '#8C5237',
      hairColor: '#241711',
      cheekTint: 'rgba(232, 118, 96, 0.34)',
    },
  },
  {
    id: 'sheikh',
    nameAr: 'الشيخ الوقور',
    nameEn: 'Venerable Elder',
    subtitleAr: 'عمامة ولحية بيضاء وبشت',
    subtitleEn: 'Turban, white beard & bisht',
    paletteLight: {
      skinHighlight: '#E8B792',
      skinBase: '#CC9169',
      skinShadow: '#8E5839',
      robeHighlight: '#FBF6EC',
      robeBase: '#E7DAC2',
      robeShadow: '#AD9878',
      robeRim: 'rgba(255, 250, 238, 0.75)',
      sashFill: '#1E5B45',
      sashTrim: '#E2B44F',
      headwearBase: '#FFFDF8',
      headwearShadow: '#CFC6B6',
      headwearBand: '#D4A853',
      trouserBase: '#28362F',
      trouserShadow: '#17201B',
      sandalFill: '#6D4322',
      hairColor: '#ECEFF4',
      cloakFill: '#1B5E46',
      cloakTrim: '#E7BA56',
      cheekTint: 'rgba(217, 102, 76, 0.25)',
    },
    paletteDark: {
      skinHighlight: '#F4CEAF',
      skinBase: '#DDA983',
      skinShadow: '#996A4D',
      robeHighlight: '#F6EFE1',
      robeBase: '#D5C7AE',
      robeShadow: '#887A65',
      robeRim: 'rgba(255, 247, 224, 0.55)',
      sashFill: '#246B51',
      sashTrim: '#F5C451',
      headwearBase: '#FAF6EE',
      headwearShadow: '#B9B0A0',
      headwearBand: '#F5C451',
      trouserBase: '#24352D',
      trouserShadow: '#15201B',
      sandalFill: '#7D4E2A',
      hairColor: '#F3F5F9',
      cloakFill: '#1F6A4F',
      cloakTrim: '#F5C451',
      cheekTint: 'rgba(230, 120, 96, 0.28)',
    },
  },
  {
    id: 'youth',
    nameAr: 'الشاب المسبّح',
    nameEn: 'Young Believer',
    subtitleAr: 'إطلالة عصرية هادئة',
    subtitleEn: 'Styled hair & navy vest',
    paletteLight: {
      skinHighlight: '#EDB994',
      skinBase: '#D19369',
      skinShadow: '#935B3A',
      robeHighlight: '#EEF5FC',
      robeBase: '#C8D9EC',
      robeShadow: '#7D95B2',
      robeRim: 'rgba(255, 255, 255, 0.72)',
      sashFill: '#274368',
      sashTrim: '#63A8DF',
      headwearBase: '#274368',
      headwearShadow: '#1A2D47',
      headwearBand: '#63A8DF',
      trouserBase: '#24344B',
      trouserShadow: '#162030',
      sandalFill: '#5F4332',
      hairColor: '#3A2318',
      cloakFill: '#28456A',
      cloakTrim: '#7FB9EA',
      cheekTint: 'rgba(222, 102, 74, 0.28)',
    },
    paletteDark: {
      skinHighlight: '#F7CFAF',
      skinBase: '#E1AD86',
      skinShadow: '#9F6D4F',
      robeHighlight: '#E6F0FA',
      robeBase: '#B7CCE3',
      robeShadow: '#6E85A3',
      robeRim: 'rgba(235, 246, 255, 0.56)',
      sashFill: '#2E517D',
      sashTrim: '#7EC0F2',
      headwearBase: '#2E517D',
      headwearShadow: '#1B314E',
      headwearBand: '#7EC0F2',
      trouserBase: '#1F3047',
      trouserShadow: '#121C2B',
      sandalFill: '#74533F',
      hairColor: '#382217',
      cloakFill: '#2F527E',
      cloakTrim: '#8BC5F4',
      cheekTint: 'rgba(232, 118, 96, 0.32)',
    },
  },
  {
    id: 'scholar',
    nameAr: 'صاحب الغترة',
    nameEn: 'Desert Scholar',
    subtitleAr: 'غترة وعقال ولحية قصيرة',
    subtitleEn: 'Ghutra, agal & trimmed beard',
    paletteLight: {
      skinHighlight: '#E4AC82',
      skinBase: '#C4855A',
      skinShadow: '#854E2D',
      robeHighlight: '#FCF6EC',
      robeBase: '#EADAC4',
      robeShadow: '#AF9779',
      robeRim: 'rgba(255, 252, 244, 0.72)',
      sashFill: '#8C3128',
      sashTrim: '#DFAC54',
      headwearBase: '#FFF9F4',
      headwearShadow: '#D7C4BA',
      headwearBand: '#9B2D26',
      trouserBase: '#3A241C',
      trouserShadow: '#23140F',
      sandalFill: '#6B341B',
      hairColor: '#251712',
      cheekTint: 'rgba(214, 92, 65, 0.26)',
    },
    paletteDark: {
      skinHighlight: '#F1C5A0',
      skinBase: '#D9A178',
      skinShadow: '#946344',
      robeHighlight: '#F7EFE3',
      robeBase: '#D9C8B2',
      robeShadow: '#8B7963',
      robeRim: 'rgba(255, 247, 232, 0.55)',
      sashFill: '#9E382E',
      sashTrim: '#F0BE62',
      headwearBase: '#FCF4EE',
      headwearShadow: '#CBB6AC',
      headwearBand: '#B83830',
      trouserBase: '#34221C',
      trouserShadow: '#1F130F',
      sandalFill: '#7B3E22',
      hairColor: '#211510',
      cheekTint: 'rgba(226, 110, 86, 0.3)',
    },
  },
  {
    id: 'sister',
    nameAr: 'الأخت المسبّحة',
    nameEn: 'Modest Sister',
    subtitleAr: 'حجاب وعباءة أنيقة هادئة',
    subtitleEn: 'Graceful hijab & flowing abaya',
    isFemale: true,
    hasAbaya: true,
    paletteLight: {
      skinHighlight: '#F2C5A5',
      skinBase: '#DA9F7B',
      skinShadow: '#9B6547',
      robeHighlight: '#EDE7F6',
      robeBase: '#C8BBE2',
      robeShadow: '#7E6CA3',
      robeRim: 'rgba(255, 250, 255, 0.72)',
      sashFill: '#764B7E',
      sashTrim: '#E8B878',
      headwearBase: '#F2D8DF',
      headwearShadow: '#BD8F9E',
      headwearBand: '#8C4E67',
      trouserBase: '#5D4C7A',
      trouserShadow: '#3D3054',
      sandalFill: '#7A4F5F',
      hairColor: '#2C1B18',
      cloakFill: '#8E536B',
      cloakTrim: '#E9BC82',
      cheekTint: 'rgba(232, 114, 122, 0.36)',
    },
    paletteDark: {
      skinHighlight: '#F8D4B7',
      skinBase: '#E3B08D',
      skinShadow: '#A67254',
      robeHighlight: '#E4DCF2',
      robeBase: '#B6A6D4',
      robeShadow: '#6D5C8E',
      robeRim: 'rgba(246, 238, 255, 0.56)',
      sashFill: '#875690',
      sashTrim: '#F4C982',
      headwearBase: '#EED0D9',
      headwearShadow: '#AD7B8B',
      headwearBand: '#A35E79',
      trouserBase: '#51416B',
      trouserShadow: '#332847',
      sandalFill: '#8E5D70',
      hairColor: '#291916',
      cloakFill: '#9B5D76',
      cloakTrim: '#F4C982',
      cheekTint: 'rgba(238, 124, 134, 0.38)',
    },
  },
  {
    id: 'child',
    nameAr: 'البرعم الصغير',
    nameEn: 'Young Sprout',
    subtitleAr: 'طاقية ملونة وثوب مبهج',
    subtitleEn: 'Teal embroidered cap & bright tunic',
    paletteLight: {
      skinHighlight: '#F2C39E',
      skinBase: '#D99E74',
      skinShadow: '#9B6442',
      robeHighlight: '#E2F5F1',
      robeBase: '#A8DDD2',
      robeShadow: '#4E9487',
      robeRim: 'rgba(255, 255, 255, 0.75)',
      sashFill: '#D47B2B',
      sashTrim: '#FFE08A',
      headwearBase: '#2B8E80',
      headwearShadow: '#1A5E54',
      headwearBand: '#F5C451',
      trouserBase: '#244A47',
      trouserShadow: '#142B29',
      sandalFill: '#8A4E24',
      hairColor: '#2F1D14',
      cheekTint: 'rgba(235, 112, 86, 0.42)',
    },
    paletteDark: {
      skinHighlight: '#F9D3B2',
      skinBase: '#E4B188',
      skinShadow: '#A36F4D',
      robeHighlight: '#DCF3EE',
      robeBase: '#93D1C4',
      robeShadow: '#428477',
      robeRim: 'rgba(234, 255, 250, 0.58)',
      sashFill: '#DF8736',
      sashTrim: '#FFE496',
      headwearBase: '#339E8E',
      headwearShadow: '#1D6B5F',
      headwearBand: '#FFD166',
      trouserBase: '#1F423F',
      trouserShadow: '#112624',
      sandalFill: '#9C592A',
      hairColor: '#2D1B12',
      cheekTint: 'rgba(240, 124, 98, 0.44)',
    },
  },
];

const CHARACTER_BY_ID = new Map<TasbihCharacterId, TasbihCharacterPreset>(
  TASBIH_CHARACTERS.map((char) => [char.id, char])
);

export function isValidTasbihCharacterId(value: unknown): value is TasbihCharacterId {
  return typeof value === 'string' && CHARACTER_BY_ID.has(value as TasbihCharacterId);
}

export function getTasbihCharacter(id?: TasbihCharacterId | string): TasbihCharacterPreset {
  if (id && CHARACTER_BY_ID.has(id as TasbihCharacterId)) {
    return CHARACTER_BY_ID.get(id as TasbihCharacterId)!;
  }
  return CHARACTER_BY_ID.get(DEFAULT_TASBIH_CHARACTER_ID)!;
}
