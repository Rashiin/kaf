/* Everything a studio would change lives here. */
export const DEMO = true;
export const STUDIO = { name: 'Studio Kaf', whatsapp: '', currency: 'USD' }; // whatsapp: digits with country code, for example 15550100
export const PAINT = '#ffc400';
/* Parts of the car that can be wrapped: price for clear film, hours of work */
export const PANELS = {
  front: { price: 1150, h: 10, en: 'Bonnet and bumper', fa: 'کاپوت و سپر جلو' },
  pillars: { price: 520, h: 6, en: 'Wings and pillars', fa: 'گلگیر و ستون‌ها' },
  doorL: { price: 380, h: 4, en: 'Left door', fa: 'در چپ' },
  doorR: { price: 380, h: 4, en: 'Right door', fa: 'در راست' },
  mirrors: { price: 140, h: 1, en: 'Mirrors', fa: 'آینه‌ها' },
  roof: { price: 360, h: 3, en: 'Roof', fa: 'سقف' },
  rear: { price: 980, h: 9, en: 'Rear and haunches', fa: 'عقب و گلگیر عقب' },
  sills: { price: 420, h: 4, en: 'Sills and lower trim', fa: 'رکاب و قطعات پایین' },
};
export const PACKS = [
  { en: 'Front', fa: 'جلو', parts: ['front', 'mirrors'] },
  { en: 'Daily', fa: 'روزمره', parts: ['front', 'mirrors', 'pillars', 'sills'] },
  { en: 'Whole car', fa: 'کل ماشین', parts: Object.keys(PANELS) },
];
/* rate multiplies the panel price */
export const FILMS = {
  clear: { rate: 1, en: 'Clear', fa: 'شفاف', note: { en: 'Invisible, and stones hit the film first.', fa: 'دیده نمی‌شه و سنگ‌ریزه اول به فیلم می‌خوره.' } },
  satin: { rate: 1.1, en: 'Satin', fa: 'ساتن', note: { en: 'Turns gloss paint into a soft sheen.', fa: 'رنگ براق رو نیمه‌مات می‌کنه.' } },
  colour: { rate: 1.25, en: 'Colour', fa: 'رنگی', note: { en: 'A new colour that peels off when you sell.', fa: 'رنگ تازه‌ای که موقع فروش برداشته می‌شه.' } },
};
export const COLOURS = { '#e8291c': ['Red', 'قرمز'], '#0d7a4f': ['Green', 'سبز'], '#f4f1ea': ['Bone', 'استخوانی'], '#16171a': ['Black', 'مشکی'], '#8d5cf6': ['Violet', 'بنفش'], '#ff7a1a': ['Orange', 'نارنجی'] };
export const EXTRAS = {
  ceramic: { price: 650, h: 8, en: 'Ceramic coat', fa: 'پوشش سرامیک' },
  tint: { price: 320, h: 3, en: 'Window tint', fa: 'دودی شیشه' },
  wheels: { price: 280, h: 3, en: 'Black wheels', fa: 'رینگ مشکی' },
};
export const WORDS = {
  en: {
    wash: 'Wipe off the foam', washHow: 'Drag across the car. Drag beside it to walk around.', clean: (n) => `${n}% clean`, rinse: 'Rinse the rest',
    shop: 'Now protect it', shopHow: 'Tap the panels you want covered.', film: 'Film', also: 'Also', total: 'Total', days: (n) => `about ${n} ${n === 1 ? 'day' : 'days'}`, none: 'Nothing picked yet',
    book: 'Send on WhatsApp', again: 'Foam it again', other: 'فارسی', load: 'Rolling the car in', fail: 'The 3D car could not load on this device.', demo: 'Sample studio and prices.', model: '3D car:',
    msg: (s, list, film, extra, total, days) => `Hello ${s}, I'd like a quote.\n\nFilm: ${film}\n${list.map((l) => '- ' + l).join('\n') || '- no panels'}${extra.length ? `\nAlso: ${extra.join(', ')}` : ''}\n\nTotal on the site: ${total}\nTime: about ${days} ${days === 1 ? 'day' : 'days'}\n\nMy car: \nBest day to drop it off: `,
  },
  fa: {
    wash: 'کف رو پاک کن', washHow: 'روی ماشین بکش. کنارش بکشی، دورش می‌چرخی.', clean: (n) => `${n}٪ تمیز`, rinse: 'بقیه‌ش رو آب بگیر',
    shop: 'حالا ازش محافظت کن', shopHow: 'هر قطعه‌ای که می‌خوای پوشش بگیره لمس کن.', film: 'فیلم', also: 'اضافه', total: 'جمع', days: (n) => `حدود ${n} روز کار`, none: 'هنوز چیزی انتخاب نشده',
    book: 'فرستادن با واتساپ', again: 'دوباره کف بزن', other: 'English', load: 'ماشین داره میاد تو', fail: 'ماشین سه‌بعدی روی این دستگاه باز نشد.', demo: 'استودیو و قیمت‌ها نمونه‌ان.', model: 'مدل سه‌بعدی:',
    msg: (s, list, film, extra, total, days) => `سلام ${s}، قیمت می‌خواستم.\n\nفیلم: ${film}\n${list.map((l) => '- ' + l).join('\n') || '- بدون قطعه'}${extra.length ? `\nاضافه: ${extra.join('، ')}` : ''}\n\nجمع توی سایت: ${total}\nزمان: حدود ${days} روز\n\nماشین من: \nبهترین روز برای آوردن: `,
  },
};
