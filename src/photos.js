const imageModules = import.meta.glob('./assets/images/**/*.{jpg,jpeg,png,webp,gif,JPG,JPEG,PNG,WEBP}');

const YEARS = ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];

const CHAPTER_CAPTIONS = [
  'Small moments became memories',
  'Some days stay forever',
  'Another chapter',
  'Time passed, memories stayed',
];

const CHAPTER_THEMES = {
  '2020': {
    title: 'The beginning',
    subtitle: 'Early laughs, first adventures',
    layout: 'stacked',
    mood: 'warm',
    template: 'masonry',
  },
  '2021': {
    title: 'Growing closer',
    subtitle: 'Selfies, school days, quiet joy',
    layout: 'polaroid',
    mood: 'soft',
    template: 'hero',
  },
  '2022': {
    title: 'New stories',
    subtitle: 'Trips, celebrations, candid chaos',
    layout: 'filmstrip',
    mood: 'vibrant',
    template: 'tiles',
  },
  '2023': {
    title: 'In between',
    subtitle: 'Everyday magic and golden afternoons',
    layout: 'masonry',
    mood: 'golden',
    template: 'timeline',
  },
  '2024': {
    title: 'Still writing',
    subtitle: 'Snapshots of who you were becoming',
    layout: 'scrapbook',
    mood: 'layered',
    template: 'masonry',
  },
  '2025': {
    title: 'Recent pages',
    subtitle: 'Fresh memories, familiar smiles',
    layout: 'cards',
    mood: 'fresh',
    template: 'tiles',
  },
  '2026': {
    title: 'This year',
    subtitle: 'And then — your day arrives',
    layout: 'spotlight',
    mood: 'celebration',
    template: 'hero',
  },
};

const srcCache = new Map();

/** CSS-only rotation fixes for photos stored sideways (degrees clockwise). */
const PHOTO_ROTATION = {
  'IMG-20220619-WA0004.jpg': 90,
};

function getPhotoRotation(filename) {
  return PHOTO_ROTATION[filename] ?? 0;
}

function isBirthdayPhoto(filename) {
  return /30621|06-21|0621/i.test(filename);
}

function isScreenshot(filename) {
  return /screenshot|pasted image/i.test(filename);
}

function buildPhoto(path) {
  const parts = path.split('/');
  const filename = parts[parts.length - 1];
  const yearMatch = path.match(/\/(\d{4})\//);
  const year = yearMatch ? yearMatch[1] : 'unknown';

  return {
    id: `${year}-${filename}`,
    path,
    filename,
    year,
    isBirthday: isBirthdayPhoto(filename),
    isScreenshot: isScreenshot(filename),
    rotation: getPhotoRotation(filename),
    load: () => {
      const cached = srcCache.get(path);
      if (cached) return Promise.resolve(cached);

      const loader = imageModules[path];
      if (!loader) return Promise.resolve('');

      return loader().then((mod) => {
        const src = mod.default;
        srcCache.set(path, src);
        return src;
      });
    },
  };
}

function sortPhotos(a, b) {
  if (a.isBirthday !== b.isBirthday) return a.isBirthday ? 1 : -1;
  return a.filename.localeCompare(b.filename);
}

const allPhotos = Object.keys(imageModules)
  .map((path) => buildPhoto(path))
  .sort(sortPhotos);

export const photosByYear = YEARS.reduce((acc, year) => {
  acc[year] = allPhotos.filter((p) => p.year === year);
  return acc;
}, {});

export const heroPhoto =
  photosByYear['2026']?.find((p) => p.isBirthday) ||
  photosByYear['2025']?.[0] ||
  allPhotos[0];

const GALLERY_INTRO_FILENAME = 'IMG_20250331_214445_238.jpg';

export function isGalleryIntroPhoto(photo) {
  return photo?.filename === GALLERY_INTRO_FILENAME;
}

function withoutIntroPhoto(photos) {
  return photos.filter((photo) => !isGalleryIntroPhoto(photo));
}

export const galleryIntroPhoto =
  allPhotos.find((p) => p.filename === GALLERY_INTRO_FILENAME) || null;

export function getPhotosForYear(year) {
  return withoutIntroPhoto(photosByYear[year] || []);
}

export const allPhotosFlat = YEARS.flatMap((year) => getPhotosForYear(year));

export function loadPhotoSrc(photo) {
  return photo?.load?.() ?? Promise.resolve('');
}

export function getChapterCaption(index) {
  return CHAPTER_CAPTIONS[index % CHAPTER_CAPTIONS.length];
}

export { YEARS, CHAPTER_THEMES, CHAPTER_CAPTIONS };
