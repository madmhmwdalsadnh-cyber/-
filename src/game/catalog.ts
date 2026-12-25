import type { CosmeticSlot, EquippedStyles } from './types';

export interface ShopItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  price: number;
  rarity: 'أساسي' | 'مميز' | 'نادر' | 'أسطوري';
  previewBg?: string;
  bannerImage?: string;
  borderClass?: string;
  bubbleBg?: string;
  bubbleText?: string;
  bubbleBorder?: string;
  ringColor?: string;
  brushMode?: 'standard' | 'ink' | 'chalk' | 'neon' | 'rainbow' | 'gold';
  avatarGlyph?: string;
  avatarBg?: string;
}

export const STARTER_COINS = 150;

export const DEFAULT_EQUIPPED: EquippedStyles = {
  avatar: 'av_brush',
  frame: 'fr_paper',
  banner: 'bn_linen',
  bubble: 'bb_classic',
  title: 'tt_beginner',
  brush: 'br_standard',
};

export const DEFAULT_OWNED_ITEMS = Object.values(DEFAULT_EQUIPPED);

export const SLOT_LABELS: Record<CosmeticSlot, string> = {
  avatar: 'الصور الرمزية',
  frame: 'إطارات الصورة',
  banner: 'خلفيات البطاقة',
  bubble: 'ألوان الدردشة',
  title: 'الألقاب',
  brush: 'فرش خاصة',
};

export const SHOP_CATALOG: ShopItem[] = [
  // Avatars
  {
    id: 'av_brush',
    slot: 'avatar',
    name: 'ريشة الورق',
    description: 'شعار المرسم الأساسي لكل رسام جديد.',
    price: 0,
    rarity: 'أساسي',
    avatarGlyph: 'brush',
    avatarBg: '#1C2434',
  },
  {
    id: 'av_palette',
    slot: 'avatar',
    name: 'لوحة الألوان',
    description: 'لمسة فنية غنية بألوان الغواش الدافئة.',
    price: 60,
    rarity: 'مميز',
    avatarGlyph: 'palette',
    avatarBg: '#D9482E',
  },
  {
    id: 'av_feather',
    slot: 'avatar',
    name: 'ريشة الحبر',
    description: 'لأصحاب الخطوط العربية الواثقة.',
    price: 90,
    rarity: 'مميز',
    avatarGlyph: 'feather',
    avatarBg: '#0E8275',
  },
  {
    id: 'av_crown',
    slot: 'avatar',
    name: 'تاج الفائز',
    description: 'رمز صدارة لوحة النقاط.',
    price: 180,
    rarity: 'نادر',
    avatarGlyph: 'crown',
    avatarBg: '#B47612',
  },
  {
    id: 'av_star',
    slot: 'avatar',
    name: 'نجمة الليل',
    description: 'للمبدعين أصحاب الخيال الواسع.',
    price: 140,
    rarity: 'نادر',
    avatarGlyph: 'compass',
    avatarBg: '#273A5E',
  },
  {
    id: 'av_flame',
    slot: 'avatar',
    name: 'شرارة التخمين',
    description: 'لأسرع من يلتقط الكلمة الصحيحة.',
    price: 220,
    rarity: 'أسطوري',
    avatarGlyph: 'zap',
    avatarBg: '#8E2F42',
  },

  // Frames
  {
    id: 'fr_paper',
    slot: 'frame',
    name: 'إطار ورقي',
    description: 'حافة بسيطة بلون الورق الطبيعي.',
    price: 0,
    rarity: 'أساسي',
    ringColor: '#D9D0BE',
    borderClass: 'ring-2 ring-[#D9D0BE]',
  },
  {
    id: 'fr_coral',
    slot: 'frame',
    name: 'مرجان دافئ',
    description: 'إطار حيوي بلون المرجان المرسوم.',
    price: 75,
    rarity: 'مميز',
    ringColor: '#D9482E',
    borderClass: 'ring-[3px] ring-[#D9482E] ring-offset-2 ring-offset-white',
  },
  {
    id: 'fr_teal',
    slot: 'frame',
    name: 'زمرد البحر',
    description: 'إطار هادئ بدرجة الفيروز العميق.',
    price: 95,
    rarity: 'مميز',
    ringColor: '#0E8275',
    borderClass: 'ring-[3px] ring-[#0E8275] ring-offset-2 ring-offset-white',
  },
  {
    id: 'fr_gold',
    slot: 'frame',
    name: 'الإطار الذهبي',
    description: 'بريق الذهب المعتّق للأبطال.',
    price: 160,
    rarity: 'نادر',
    ringColor: '#C98A18',
    borderClass: 'ring-[3px] ring-[#C98A18] ring-offset-2 ring-offset-[#FFF7E2]',
  },
  {
    id: 'fr_royal',
    slot: 'frame',
    name: 'حبر الليل الملكي',
    description: 'إطار نادر بلون الحبر النيلي العميق مع لمعة ذهبية.',
    price: 260,
    rarity: 'أسطوري',
    ringColor: '#1C2434',
    borderClass: 'ring-[3px] ring-[#1C2434] ring-offset-2 ring-offset-[#F4C45A]',
  },

  // Banners (using our 3 generated bespoke gouache artworks!)
  {
    id: 'bn_linen',
    slot: 'banner',
    name: 'كتان المرسم',
    description: 'خلفية ورق الكتان الدافئ الأساسية.',
    price: 0,
    rarity: 'أساسي',
    previewBg: 'linear-gradient(135deg, #EFE9DC 0%, #E5DCC9 100%)',
  },
  {
    id: 'bn_desert',
    slot: 'banner',
    name: 'غروب الصحراء',
    description: 'لوحة غواش لكثبان ذهبية تحت هلال المساء.',
    price: 110,
    rarity: 'مميز',
    bannerImage: '/src/assets/images/banner_desert_dusk_1798196453851.jpg',
    previewBg: 'linear-gradient(135deg, #3F4B63 0%, #D49C5E 100%)',
  },
  {
    id: 'bn_coastal',
    slot: 'banner',
    name: 'نسيم الساحل',
    description: 'لوحة غواش لأمواج تركوازية وأقواس بيضاء بعيدة.',
    price: 130,
    rarity: 'نادر',
    bannerImage: '/src/assets/images/banner_coastal_teal_1798196454802.jpg',
    previewBg: 'linear-gradient(135deg, #BBE4E2 0%, #3E9CA3 100%)',
  },
  {
    id: 'bn_starry',
    slot: 'banner',
    name: 'سماء الحبر والنجوم',
    description: 'لوحة غواش لليل نيلي مزين بالنجوم الذهبية والهلال.',
    price: 210,
    rarity: 'أسطوري',
    bannerImage: '/src/assets/images/banner_starry_ink_1798196455300.jpg',
    previewBg: 'linear-gradient(135deg, #101E36 0%, #2B3F60 100%)',
  },

  // Chat Bubble Styles
  {
    id: 'bb_classic',
    slot: 'bubble',
    name: 'حبر كلاسيكي',
    description: 'فقاعة دردشة نظيفة بخلفية عاجية.',
    price: 0,
    rarity: 'أساسي',
    bubbleBg: '#F6F2EA',
    bubbleText: '#1C2434',
    bubbleBorder: '#DED6C6',
  },
  {
    id: 'bb_coral',
    slot: 'bubble',
    name: 'لمسة مرجانية',
    description: 'خلفية مرجانية ناعمة تبرز تخميناتك في الدردشة.',
    price: 65,
    rarity: 'مميز',
    bubbleBg: '#FCEBE7',
    bubbleText: '#7D2314',
    bubbleBorder: '#EBB7AC',
  },
  {
    id: 'bb_teal',
    slot: 'bubble',
    name: 'نعناع البحر',
    description: 'رسائل هادئة بلون البحر الفاتح.',
    price: 80,
    rarity: 'مميز',
    bubbleBg: '#E6F4F2',
    bubbleText: '#0A554C',
    bubbleBorder: '#A9D6CF',
  },
  {
    id: 'bb_amber',
    slot: 'bubble',
    name: 'ورق العسل',
    description: 'درجة عنبرية دافئة مستوحاة من المخطوطات.',
    price: 110,
    rarity: 'نادر',
    bubbleBg: '#FCF2DC',
    bubbleText: '#6F4908',
    bubbleBorder: '#E8CB8B',
  },
  {
    id: 'bb_ink',
    slot: 'bubble',
    name: 'الحبر الليلي',
    description: 'فقاعة داكنة أنيقة بكتابة عاجية واضحة.',
    price: 170,
    rarity: 'أسطوري',
    bubbleBg: '#1C2434',
    bubbleText: '#F7F3EB',
    bubbleBorder: '#323E56',
  },

  // Titles
  {
    id: 'tt_beginner',
    slot: 'title',
    name: 'رسّام ناشئ',
    description: 'بداية الرحلة داخل المرسم.',
    price: 0,
    rarity: 'أساسي',
  },
  {
    id: 'tt_eagle',
    slot: 'title',
    name: 'عين الصقر',
    description: 'للمخمن الذي يعرف الرسمة من أول خط.',
    price: 90,
    rarity: 'مميز',
  },
  {
    id: 'tt_lines',
    slot: 'title',
    name: 'سيد الخطوط',
    description: 'لقب يليق بمن يرسم بوضوح وأناقة.',
    price: 120,
    rarity: 'مميز',
  },
  {
    id: 'tt_fast',
    slot: 'title',
    name: 'الأسرع تخميناً',
    description: 'لمحترفي المركز الأول.',
    price: 160,
    rarity: 'نادر',
  },
  {
    id: 'tt_legend',
    slot: 'title',
    name: 'أسطورة المرسم',
    description: 'أرقى لقب يمكن امتلاكه في ريشة.',
    price: 300,
    rarity: 'أسطوري',
  },

  // Brushes
  {
    id: 'br_standard',
    slot: 'brush',
    name: 'قلم قياسي',
    description: 'خط ناعم وثابت لجميع الرسومات.',
    price: 0,
    rarity: 'أساسي',
    brushMode: 'standard',
  },
  {
    id: 'br_ink',
    slot: 'brush',
    name: 'ريشة خطاط',
    description: 'تأثير حبر كلاسيكي بحواف فنية غنية.',
    price: 85,
    rarity: 'مميز',
    brushMode: 'ink',
  },
  {
    id: 'br_chalk',
    slot: 'brush',
    name: 'طباشير ناعم',
    description: 'ملمس جاف وناعم شبيه بلوحات الباستيل.',
    price: 120,
    rarity: 'نادر',
    brushMode: 'chalk',
  },
  {
    id: 'br_rainbow',
    slot: 'brush',
    name: 'طيف الألوان',
    description: 'يتدرج اللون تلقائياً أثناء حركة يدك!',
    price: 190,
    rarity: 'أسطوري',
    brushMode: 'rainbow',
  },
  {
    id: 'br_gold',
    slot: 'brush',
    name: 'حبر الذهب',
    description: 'خطوط ذهبية لامعة مخصصة لأبطال المتجر.',
    price: 250,
    rarity: 'أسطوري',
    brushMode: 'gold',
  },
];

export function getShopItem(id: string | undefined): ShopItem | undefined {
  if (!id) return undefined;
  return SHOP_CATALOG.find((item) => item.id === id);
}

export function getShopItemOrDefault(id: string | undefined, slot: CosmeticSlot): ShopItem {
  const found = getShopItem(id);
  if (found && found.slot === slot) return found;
  const defId = DEFAULT_EQUIPPED[slot];
  return SHOP_CATALOG.find((i) => i.id === defId) ?? SHOP_CATALOG[0];
}
