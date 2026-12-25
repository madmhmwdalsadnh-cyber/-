import type { WordCategoryId, WordEntry } from './types';

export const WORD_CATEGORIES: Array<{
  id: WordCategoryId;
  label: string;
}> = [
  { id: 'all', label: 'الكل' },
  { id: 'animals', label: 'حيوانات' },
  { id: 'food', label: 'طعام' },
  { id: 'objects', label: 'أشياء' },
  { id: 'nature', label: 'طبيعة' },
  { id: 'places', label: 'أماكن' },
  { id: 'sports', label: 'رياضة' },
  { id: 'jobs', label: 'مهن' },
];

export const ARABIC_WORDS: WordEntry[] = [
  // حيوانات (Animals)
  { word: 'قطة', category: 'animals', difficulty: 'easy' },
  { word: 'كلب', category: 'animals', difficulty: 'easy' },
  { word: 'أسد', category: 'animals', difficulty: 'easy' },
  { word: 'فيل', category: 'animals', difficulty: 'easy' },
  { word: 'زرافة', category: 'animals', difficulty: 'easy' },
  { word: 'جمل', category: 'animals', difficulty: 'easy' },
  { word: 'سمكة', category: 'animals', difficulty: 'easy' },
  { word: 'أرنب', category: 'animals', difficulty: 'easy' },
  { word: 'حصان', category: 'animals', difficulty: 'easy' },
  { word: 'فراشة', category: 'animals', difficulty: 'easy' },
  { word: 'نحلة', category: 'animals', difficulty: 'easy' },
  { word: 'سلحفاة', category: 'animals', difficulty: 'medium' },
  { word: 'بطريق', category: 'animals', difficulty: 'medium' },
  { word: 'بومة', category: 'animals', difficulty: 'medium' },
  { word: 'أخطبوط', category: 'animals', difficulty: 'medium' },
  { word: 'تمساح', category: 'animals', difficulty: 'medium' },
  { word: 'دولفين', category: 'animals', difficulty: 'medium' },
  { word: 'قنفذ', category: 'animals', difficulty: 'hard' },
  { word: 'طاووس', category: 'animals', difficulty: 'hard' },
  { word: 'كنغر', category: 'animals', difficulty: 'medium' },
  { word: 'باندا', category: 'animals', difficulty: 'easy' },
  { word: 'قرش', category: 'animals', difficulty: 'medium' },
  { word: 'غزال', category: 'animals', difficulty: 'medium' },
  { word: 'عقرب', category: 'animals', difficulty: 'hard' },

  // طعام (Food)
  { word: 'تفاحة', category: 'food', difficulty: 'easy' },
  { word: 'موزة', category: 'food', difficulty: 'easy' },
  { word: 'بيتزا', category: 'food', difficulty: 'easy' },
  { word: 'برجر', category: 'food', difficulty: 'easy' },
  { word: 'كيكة', category: 'food', difficulty: 'easy' },
  { word: 'بطيخ', category: 'food', difficulty: 'easy' },
  { word: 'فراولة', category: 'food', difficulty: 'easy' },
  { word: 'قهوة', category: 'food', difficulty: 'easy' },
  { word: 'خبز', category: 'food', difficulty: 'easy' },
  { word: 'جبنة', category: 'food', difficulty: 'easy' },
  { word: 'بيض', category: 'food', difficulty: 'easy' },
  { word: 'بطاطا', category: 'food', difficulty: 'easy' },
  { word: 'جزر', category: 'food', difficulty: 'easy' },
  { word: 'فلفل', category: 'food', difficulty: 'medium' },
  { word: 'دونات', category: 'food', difficulty: 'easy' },
  { word: 'شاورما', category: 'food', difficulty: 'medium' },
  { word: 'فلافل', category: 'food', difficulty: 'medium' },
  { word: 'كنافة', category: 'food', difficulty: 'hard' },
  { word: 'آيس كريم', category: 'food', difficulty: 'easy' },
  { word: 'ذرة', category: 'food', difficulty: 'medium' },
  { word: 'أناناس', category: 'food', difficulty: 'medium' },
  { word: 'عنب', category: 'food', difficulty: 'easy' },
  { word: 'ليمون', category: 'food', difficulty: 'easy' },
  { word: 'عسل', category: 'food', difficulty: 'medium' },

  // أشياء (Objects)
  { word: 'سيارة', category: 'objects', difficulty: 'easy' },
  { word: 'طائرة', category: 'objects', difficulty: 'easy' },
  { word: 'ساعة', category: 'objects', difficulty: 'easy' },
  { word: 'مفتاح', category: 'objects', difficulty: 'easy' },
  { word: 'هاتف', category: 'objects', difficulty: 'easy' },
  { word: 'كتاب', category: 'objects', difficulty: 'easy' },
  { word: 'قلم', category: 'objects', difficulty: 'easy' },
  { word: 'نظارة', category: 'objects', difficulty: 'easy' },
  { word: 'مظلة', category: 'objects', difficulty: 'easy' },
  { word: 'كرسي', category: 'objects', difficulty: 'easy' },
  { word: 'سرير', category: 'objects', difficulty: 'easy' },
  { word: 'مقص', category: 'objects', difficulty: 'easy' },
  { word: 'شمعة', category: 'objects', difficulty: 'easy' },
  { word: 'كاميرا', category: 'objects', difficulty: 'medium' },
  { word: 'سماعة', category: 'objects', difficulty: 'medium' },
  { word: 'دراجة', category: 'objects', difficulty: 'easy' },
  { word: 'سفينة', category: 'objects', difficulty: 'medium' },
  { word: 'تاج', category: 'objects', difficulty: 'easy' },
  { word: 'خاتم', category: 'objects', difficulty: 'easy' },
  { word: 'حقيبة', category: 'objects', difficulty: 'medium' },
  { word: 'مصباح', category: 'objects', difficulty: 'easy' },
  { word: 'مرآة', category: 'objects', difficulty: 'medium' },
  { word: 'بوصلة', category: 'objects', difficulty: 'hard' },
  { word: 'صاروخ', category: 'objects', difficulty: 'medium' },
  { word: 'كمبيوتر', category: 'objects', difficulty: 'easy' },
  { word: 'غيتار', category: 'objects', difficulty: 'medium' },
  { word: 'درع', category: 'objects', difficulty: 'medium' },
  { word: 'فانوس', category: 'objects', difficulty: 'medium' },
  { word: 'منظار', category: 'objects', difficulty: 'hard' },
  { word: 'طبل', category: 'objects', difficulty: 'medium' },

  // طبيعة (Nature)
  { word: 'شمس', category: 'nature', difficulty: 'easy' },
  { word: 'قمر', category: 'nature', difficulty: 'easy' },
  { word: 'نجمة', category: 'nature', difficulty: 'easy' },
  { word: 'سحابة', category: 'nature', difficulty: 'easy' },
  { word: 'شجرة', category: 'nature', difficulty: 'easy' },
  { word: 'وردة', category: 'nature', difficulty: 'easy' },
  { word: 'جبل', category: 'nature', difficulty: 'easy' },
  { word: 'بحر', category: 'nature', difficulty: 'easy' },
  { word: 'بركان', category: 'nature', difficulty: 'medium' },
  { word: 'نخلة', category: 'nature', difficulty: 'easy' },
  { word: 'قوس قزح', category: 'nature', difficulty: 'easy' },
  { word: 'مطر', category: 'nature', difficulty: 'easy' },
  { word: 'برق', category: 'nature', difficulty: 'easy' },
  { word: 'شلال', category: 'nature', difficulty: 'medium' },
  { word: 'جزيرة', category: 'nature', difficulty: 'medium' },
  { word: 'صبار', category: 'nature', difficulty: 'easy' },
  { word: 'ثلج', category: 'nature', difficulty: 'easy' },
  { word: 'ورقة شجر', category: 'nature', difficulty: 'easy' },
  { word: 'صدفة', category: 'nature', difficulty: 'medium' },
  { word: 'كهف', category: 'nature', difficulty: 'hard' },

  // أماكن (Places)
  { word: 'بيت', category: 'places', difficulty: 'easy' },
  { word: 'مسجد', category: 'places', difficulty: 'easy' },
  { word: 'مدرسة', category: 'places', difficulty: 'medium' },
  { word: 'مستشفى', category: 'places', difficulty: 'medium' },
  { word: 'قلعة', category: 'places', difficulty: 'medium' },
  { word: 'هرم', category: 'places', difficulty: 'easy' },
  { word: 'خيمة', category: 'places', difficulty: 'easy' },
  { word: 'مطار', category: 'places', difficulty: 'hard' },
  { word: 'جسر', category: 'places', difficulty: 'medium' },
  { word: 'منارة', category: 'places', difficulty: 'medium' },
  { word: 'ملعب', category: 'places', difficulty: 'medium' },
  { word: 'مكتبة', category: 'places', difficulty: 'hard' },
  { word: 'شاطئ', category: 'places', difficulty: 'medium' },
  { word: 'صحراء', category: 'places', difficulty: 'medium' },
  { word: 'حديقة', category: 'places', difficulty: 'medium' },
  { word: 'مخبز', category: 'places', difficulty: 'hard' },

  // رياضة (Sports)
  { word: 'كرة قدم', category: 'sports', difficulty: 'easy' },
  { word: 'كرة سلة', category: 'sports', difficulty: 'easy' },
  { word: 'تنس', category: 'sports', difficulty: 'medium' },
  { word: 'سباحة', category: 'sports', difficulty: 'medium' },
  { word: 'ملاكمة', category: 'sports', difficulty: 'medium' },
  { word: 'شطرنج', category: 'sports', difficulty: 'medium' },
  { word: 'رماية', category: 'sports', difficulty: 'hard' },
  { word: 'تزلج', category: 'sports', difficulty: 'hard' },
  { word: 'غولف', category: 'sports', difficulty: 'medium' },
  { word: 'كأس', category: 'sports', difficulty: 'easy' },
  { word: 'ميدالية', category: 'sports', difficulty: 'easy' },
  { word: 'صافرة', category: 'sports', difficulty: 'medium' },
  { word: 'مرمى', category: 'sports', difficulty: 'easy' },
  { word: 'بولينج', category: 'sports', difficulty: 'medium' },

  // مهن (Jobs)
  { word: 'طبيب', category: 'jobs', difficulty: 'easy' },
  { word: 'طباخ', category: 'jobs', difficulty: 'easy' },
  { word: 'شرطي', category: 'jobs', difficulty: 'medium' },
  { word: 'رائد فضاء', category: 'jobs', difficulty: 'medium' },
  { word: 'رسام', category: 'jobs', difficulty: 'easy' },
  { word: 'نجار', category: 'jobs', difficulty: 'medium' },
  { word: 'طيار', category: 'jobs', difficulty: 'medium' },
  { word: 'إطفائي', category: 'jobs', difficulty: 'medium' },
  { word: 'مزارع', category: 'jobs', difficulty: 'medium' },
  { word: 'مهندس', category: 'jobs', difficulty: 'hard' },
  { word: 'صياد', category: 'jobs', difficulty: 'medium' },
  { word: 'حلاق', category: 'jobs', difficulty: 'hard' },
  { word: 'معلم', category: 'jobs', difficulty: 'medium' },
  { word: 'ساحر', category: 'jobs', difficulty: 'medium' },
];

export function pickWordChoices(
  category: WordCategoryId,
  excludeWords: Set<string>,
  count = 3,
): string[] {
  const pool = ARABIC_WORDS.filter((item) => {
    const matchCategory = category === 'all' || item.category === category;
    return matchCategory && !excludeWords.has(item.word);
  });

  const fallbackPool =
    pool.length >= count
      ? pool
      : ARABIC_WORDS.filter(
          (item) => category === 'all' || item.category === category,
        );

  const source = fallbackPool.length >= count ? [...fallbackPool] : [...ARABIC_WORDS];

  // Fisher-Yates shuffle
  for (let i = source.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }

  return source.slice(0, count).map((item) => item.word);
}

export function getCategoryLabel(category: WordCategoryId): string {
  return WORD_CATEGORIES.find((c) => c.id === category)?.label ?? 'الكل';
}
