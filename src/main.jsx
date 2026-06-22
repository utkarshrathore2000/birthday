import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import cakeImage from './assets/cake.avif';
import {
  YEARS,
  CHAPTER_THEMES,
  photosByYear,
  galleryIntroPhoto,
  getPhotosForYear,
  isGalleryIntroPhoto,
  getChapterCaption,
  loadPhotoSrc,
  allPhotosFlat,
} from './photos';

const introCards = [
  {
    id: 'en-1',
    title: 'Happy Birthday',
    text: 'Priyanshi, may your day be filled with joy, calm, and the kind of smiles that stay for a long time.',
  },
  {
    id: 'hi-1',
    title: 'Birthday Blessings',
    text: 'Priyanshi, you are very lovely, very beautiful, and very special. May every day be full of light for you.',
  },
  {
    id: 'en-2',
    title: 'A Loving Note',
    text: 'You are gentle, beautiful, thoughtful, and one of the sweetest people to celebrate. Priyanshi, that is why this page is made with care.',
  },
  {
    id: 'hi-2',
    title: 'A Loving Prayer',
    text: 'Stay happy, keep smiling, and always hold on to the spark that makes you stand out.',
  },
  {
    id: 'en-3',
    title: 'Beautiful Soul',
    text: 'Jhilmil, you have a rare kind of beauty: soft on the outside, strong in the middle, and unforgettable in the way you make people feel.',
  },
  {
    id: 'hi-3',
    title: 'A Beautiful Heart',
    text: 'Your smile is beautiful, but your heart is even more beautiful, Priyanshi. That is what makes you so special.',
  },
  {
    id: 'en-4',
    title: 'To the Sweetest Girl',
    text: 'Priyanshi, you deserve warm hugs, kind words, happy surprises, and a birthday that feels as lovely as you are.',
  },
  {
    id: 'hi-4',
    title: 'Special Wishes',
    text: 'Always be happy, always be loved, and let every new day bring a fresh sparkle into your life, Priyanshi.',
  },
];

const wishes = [
  'May your smile stay bright all year.',
  'May your heart feel loved in every season.',
  'May this year bring peaceful days and big reasons to celebrate.',
  'May every wish you make come closer to reality.',
];

const gifts = [
  'A cake full of sweetness and good memories.',
  'A gift box full of tiny surprises and warm feelings.',
  'A promise of more laughter, more photos, more moments.',
];

const birthdayRevealText = 'On 24th June 2002, a little princess came on the earth.';

const OPENING_SENTENCES = [
  'This picture carries more than a scene. It keeps the feeling of that day, the easy comfort in the air, and the kind of smile that does not need a reason. Some memories are loud, but the best ones are often quiet. They stay because they felt warm, honest, and complete in the moment. This is one of those memories, the kind that still feels close every time it opens again.',
  'A photo like this does not just show what happened. It brings back the small details around it: the mood, the laughter, the quiet pause between moments, and the soft way time seemed to move. That is why it matters. It is not only about the image itself, but about everything it was able to keep safe for later.',
  'Some memories do their best work when they are simple. No big stage, no perfect pose, just a real moment that feels alive every time you see it. This picture has that kind of strength. It reminds you that the sweetest parts of life are often the ones you almost forget until a photo brings them back.',
  'This one feels like a page from a story you never want to lose. It holds the energy of a real moment and the softness that comes with remembering it later. When you open it, you are not just looking at a picture. You are stepping back into a little piece of time that still matters.',
  'There is something special about a memory that can still make you pause. It may be a small thing to the world, but it is not small to the person who lived it. This photo carries that feeling exactly. It keeps the light, the emotion, and the gentle reminder that some moments grow more valuable every year.',
  'Every time this opens, it brings back a little more than expected. The image has its own shape, but the feeling around it is what stays longest. That is the mark of a good memory. It does not need to be dramatic to matter. It just needs to be real, and this one definitely is.',
  'A beautiful memory is not always the most polished one. Sometimes it is the candid frame, the natural expression, or the quiet scene that ends up meaning the most. This picture has that kind of honesty. It feels lived-in, personal, and worth returning to whenever you want to remember what really mattered.',
  'This memory still feels warm because it was made from a real moment, not a manufactured one. It carries the easy feeling of being there, the kind of detail your mind would keep even without a camera. A photo like this becomes important because it helps a day last longer than it was supposed to.',
];

function useReveal(threshold = 0.12, rootMargin = '0px 0px -40px 0px') {
  const ref = React.useRef(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return [ref, visible];
}

function useLazyImage(photo, enabled = true, priority = false) {
  const [ref, inView] = useReveal(0.01, priority ? '0px' : '280px 0px 280px 0px');
  const [src, setSrc] = React.useState(null);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    if (!enabled || !inView || src) return undefined;

    let cancelled = false;
    loadPhotoSrc(photo).then((url) => {
      if (!cancelled && url) setSrc(url);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, inView, photo, src]);

  React.useEffect(() => {
    if (priority && enabled && photo) {
      loadPhotoSrc(photo).then((url) => {
        if (url) setSrc(url);
      });
    }
  }, [priority, enabled, photo]);

  return { ref, src, loaded, setLoaded, inView };
}

function MemoryPhoto({ photo, index, layout, yearMotion, onOpen, enabled }) {
  const { ref, src, loaded, setLoaded } = useLazyImage(photo, enabled);

  return (
    <button
      type="button"
      ref={ref}
      className={[
        'memory-card',
        `memory-card--${layout}`,
        `memory-card--year-motion-${yearMotion}`,
        `memory-card--tilt-${index % 6}`,
        `memory-card--motion-${index % 4}`,
        loaded && 'memory-card--visible',
        photo.isBirthday && 'memory-card--birthday',
        photo.isScreenshot && 'memory-card--screenshot',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => onOpen(photo)}
      aria-label={`Open memory from ${photo.year}`}
    >
      <div
        className={[
          'memory-card-frame',
          `memory-card-frame--year-motion-${yearMotion}`,
          loaded && 'memory-card-frame--loaded',
          photo.rotation && `memory-card-frame--rotate-${photo.rotation}`,
          `memory-card-frame--motion-${index % 4}`,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {src ? (
          <img
            src={src}
            alt=""
            decoding="async"
            className={photo.rotation ? `photo-rotate-${photo.rotation}` : undefined}
            onLoad={() => setLoaded(true)}
          />
        ) : (
          <div className="memory-card-skeleton" aria-hidden="true" />
        )}
        {photo.isBirthday ? <span className="birthday-sparkle" aria-hidden="true">✨</span> : null}
      </div>
    </button>
  );
}

function YearChapter({ year, photos, index, onOpen }) {
  const theme = CHAPTER_THEMES[year];
  const [ref, visible] = useReveal(0.05, '320px 0px 320px 0px');
  const isFinale = year === '2026';
  const motionIndex = Number(year) % 5;
  const template = theme.template || 'classic';
  const leadPhoto = photos[0] || null;
  const galleryPhotos = template === 'hero' ? photos.slice(1) : photos;

  return (
    <section
      ref={ref}
      id={`year-${year}`}
      className={[
        'year-chapter',
        `year-chapter--${theme.mood}`,
        `year-chapter--${theme.layout}`,
        `year-chapter--template-${template}`,
        `year-chapter--motion-${motionIndex}`,
        visible && 'year-chapter--visible',
        isFinale && 'year-chapter--finale',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="year-chapter-header">
        <div className="year-chapter-top">
          <p className="year-label">{year}</p>
        </div>
        <h2>{theme.title}</h2>
        <p className="year-subtitle">{theme.subtitle}</p>
      </div>
      {template === 'hero' && leadPhoto ? (
        <div className="year-hero-preview">
          <MemoryPhoto
            photo={leadPhoto}
            index={0}
            layout={theme.layout}
            yearMotion={motionIndex}
            onOpen={onOpen}
            enabled={visible}
          />
        </div>
      ) : null}
      {visible ? (
        <div className={`year-scroll-wrap year-scroll-wrap--${template}`}>
          <p className="year-scroll-hint" aria-hidden="true">← Swipe to browse →</p>
          <div className={`year-gallery year-gallery--${theme.layout} year-gallery--template-${template}`}>
          {galleryPhotos.map((photo, photoIndex) => (
            <MemoryPhoto
              key={photo.id}
              photo={photo}
              index={photoIndex}
              layout={theme.layout}
              yearMotion={motionIndex}
              onOpen={onOpen}
              enabled={visible}
            />
          ))}
          </div>
        </div>
      ) : (
        <div className="year-gallery-placeholder" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
      {isFinale ? (
        <div className="year-finale-glow" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              style={{
                '--i': i,
                background: ['#ff6fa6', '#ffd166', '#8c7cf8', '#62d2a2'][i % 4],
              }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function GalleryIntroFeature({ photo, onOpen }) {
  const [ref, visible] = useReveal(0.15);
  const { src, loaded, setLoaded } = useLazyImage(photo, Boolean(photo), true);

  if (!photo) return null;

  return (
    <button
      type="button"
      ref={ref}
      className={`gallery-intro-feature ${visible ? 'gallery-intro-feature--visible' : ''}`}
      onClick={() => onOpen(photo)}
      aria-label="Open featured memory"
    >
      <div className={`gallery-intro-frame ${loaded ? 'gallery-intro-frame--loaded' : ''}`}>
        {src ? (
          <img
            src={src}
            alt="A precious everyday moment with family"
            decoding="async"
            fetchPriority="high"
            onLoad={() => setLoaded(true)}
          />
        ) : (
          <div className="gallery-intro-skeleton" aria-hidden="true" />
        )}
        <div className="gallery-intro-veil" />
        <span className="gallery-intro-open">Tap to open</span>
      </div>
    </button>
  );
}

function LightboxImage({ photo, isScreenshot }) {
  const [src, setSrc] = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;
    loadPhotoSrc(photo).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [photo]);

  if (!src) {
    return <div className="lightbox-skeleton" aria-hidden="true" />;
  }

  const rotationClass = photo.rotation ? `lightbox-img--rotate-${photo.rotation}` : '';

  return (
    <img
      src={src}
      alt={`Memory from ${photo.year}`}
      className={[
        'lightbox-img',
        isScreenshot && 'lightbox-img--screenshot',
        rotationClass,
      ]
        .filter(Boolean)
        .join(' ')}
      decoding="async"
    />
  );
}

function Lightbox({ photo, photos, onClose, onChange, openingSentence }) {
  const touchStartX = React.useRef(null);
  const currentIndex = photos.findIndex((item) => item.id === photo.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex > -1 && currentIndex < photos.length - 1;

  const goPrev = React.useCallback(() => {
    if (currentIndex > 0) onChange(photos[currentIndex - 1]);
  }, [currentIndex, onChange, photos]);

  const goNext = React.useCallback(() => {
    if (currentIndex > -1 && currentIndex < photos.length - 1) {
      onChange(photos[currentIndex + 1]);
    }
  }, [currentIndex, onChange, photos]);

  React.useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  React.useEffect(() => {
    if (hasPrev) loadPhotoSrc(photos[currentIndex - 1]);
    if (hasNext) loadPhotoSrc(photos[currentIndex + 1]);
  }, [currentIndex, hasNext, hasPrev, photos]);

  React.useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') goPrev();
      if (event.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onClose]);

  const onTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const onTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 48) {
      if (delta > 0) goPrev();
      else goNext();
    }
    touchStartX.current = null;
  };

  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="lightbox-panel" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="close-button" onClick={onClose} aria-label="Close photo">
          ×
        </button>

        <div className="lightbox-toolbar">
          <span className="lightbox-counter">
            {currentIndex + 1} / {photos.length}
          </span>
          <span className="lightbox-hint">Swipe or tap arrows to browse</span>
        </div>

        <div className="lightbox-stage">
          <button
            type="button"
            className="lightbox-nav lightbox-nav--prev"
            onClick={goPrev}
            disabled={!hasPrev}
            aria-label="Previous photo"
          >
            ‹
          </button>

          <div
            className="lightbox-image-wrap"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <LightboxImage photo={photo} isScreenshot={photo.isScreenshot} />
          </div>

          <button
            type="button"
            className="lightbox-nav lightbox-nav--next"
            onClick={goNext}
            disabled={!hasNext}
            aria-label="Next photo"
          >
            ›
          </button>
        </div>

        <div className="lightbox-mobile-nav">
          <button type="button" onClick={goPrev} disabled={!hasPrev}>
            ← Previous
          </button>
          <button type="button" onClick={goNext} disabled={!hasNext}>
            Next →
          </button>
        </div>

        <div className="lightbox-copy">
          <p className="eyebrow">{photo.year}</p>
          <h3>A moment worth keeping</h3>
          <p>
            {photo.isBirthday
              ? 'Some celebrations glow a little brighter than the rest.'
              : 'Small moments became memories — and this one stayed.'}
          </p>
          {openingSentence ? <p className="lightbox-random-sentence">{openingSentence}</p> : null}
        </div>
      </div>
    </div>
  );
}

function App() {
  const [stage, setStage] = React.useState('box');
  const [activeMoment, setActiveMoment] = React.useState(null);
  const [openingSentence, setOpeningSentence] = React.useState('');
  const [cakeOpened, setCakeOpened] = React.useState(false);
  const [fireworks, setFireworks] = React.useState(false);
  const celebrationRef = React.useRef(null);
  const galleryRef = React.useRef(null);

  const openMoment = React.useCallback((photo) => {
    setOpeningSentence(
      OPENING_SENTENCES[Math.floor(Math.random() * OPENING_SENTENCES.length)],
    );
    setActiveMoment(photo);
  }, []);

  React.useEffect(() => {
    if (stage === 'gifts' && celebrationRef.current) {
      celebrationRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (stage === 'photos' && galleryRef.current) {
      galleryRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [stage]);

  React.useEffect(() => {
    if (!fireworks) return undefined;
    const timeout = window.setTimeout(() => setFireworks(false), 2200);
    return () => window.clearTimeout(timeout);
  }, [fireworks]);

  const showCelebration = stage !== 'box';
  const showGallery = stage === 'photos';

  const lightboxPhotos =
    activeMoment && isGalleryIntroPhoto(activeMoment) ? [activeMoment] : allPhotosFlat;

  React.useEffect(() => {
    if (stage !== 'photos' && stage !== 'gifts') return;
    if (galleryIntroPhoto) loadPhotoSrc(galleryIntroPhoto);
  }, [stage]);

  return (
    <main className="page">
      <div className="bg-float bg-float-a" aria-hidden="true" />
      <div className="bg-float bg-float-b" aria-hidden="true" />
      <div className="bg-float bg-float-c" aria-hidden="true" />
      <div className="bg-float bg-float-d" aria-hidden="true" />
      <div className="bg-float bg-float-e" aria-hidden="true" />

      {showCelebration ? (
        <div className="confetti-layer" aria-hidden="true">
          {Array.from({ length: 70 }, (_, index) => (
            <span
              key={index}
              style={{
                left: `${(index * 11) % 100}%`,
                animationDelay: `${(index % 16) * 0.08}s`,
                animationDuration: `${4.8 + (index % 7) * 0.3}s`,
                background: ['#ff6fa6', '#ffd166', '#8c7cf8', '#62d2a2', '#f97316'][index % 5],
              }}
            />
          ))}
        </div>
      ) : null}

      {activeMoment ? (
        <Lightbox
          photo={activeMoment}
          photos={lightboxPhotos}
          onClose={() => {
            setActiveMoment(null);
            setOpeningSentence('');
          }}
          onChange={setActiveMoment}
          openingSentence={openingSentence}
        />
      ) : null}

      <section className="welcome-stage">
        <p className="hero-title">For Priyanshi ✨</p>
        <p className="hero-subtitle">A journey through moments, not just years</p>
        {stage === 'box' ? (
          <button
            type="button"
            className="birthday-box"
            onClick={() => setStage('cards')}
            aria-label="Open birthday box"
          >
            <span className="box-label">Birthday Box</span>
            <strong>Open the surprise</strong>
            <em>Tap to reveal the birthday message</em>
          </button>
        ) : null}
        {stage !== 'box' ? (
          <div className="birthday-reveal">
            <p className="birthday-reveal-date">24th June 2002</p>
            <h2>A little princess came on the earth</h2>
            <p>{birthdayRevealText}</p>
          </div>
        ) : null}
        <div className="message-card">
          <p>
            Priyanshi, this page starts with words first because your birthday should feel
            personal before anything else. You are sweet, beautiful, kind, and one of the
            loveliest people to celebrate.
          </p>
        </div>
        <div className="wish-grid">
          {introCards.map((card) => (
            <article className="wish-card" key={card.id}>
              <p className="wish-card-title">{card.title}</p>
              <p>{card.text}</p>
            </article>
          ))}
        </div>
        <div className="wish-strip">
          {wishes.map((wish) => (
            <div key={wish} className="wish-pill">
              {wish}
            </div>
          ))}
        </div>
        {stage === 'cards' ? (
          <button type="button" className="surprise-button" onClick={() => setStage('gifts')}>
            Start Surprise
          </button>
        ) : null}
      </section>

      {fireworks ? (
        <div className="fireworks-layer" aria-hidden="true">
          {Array.from({ length: 36 }, (_, index) => (
            <span
              key={index}
              style={{
                left: `${10 + (index * 17) % 80}%`,
                top: `${12 + (index * 9) % 60}%`,
                background: ['#ff4f9a', '#ffd166', '#8c7cf8', '#62d2a2', '#ff7a59'][index % 5],
                animationDelay: `${(index % 9) * 0.04}s`,
              }}
            />
          ))}
        </div>
      ) : null}

      {showCelebration ? (
        <section className="celebration-stage" ref={celebrationRef}>
          <div className="stage-head">
            <p className="eyebrow">Next Surprise</p>
            <h2>Cakes and gifts first, Priyanshi</h2>
            <p>
              Open the cake and gift cards before the photos appear. That makes the reveal
              feel like a story.
            </p>
            <p className="stage-status">
              Current step: {stage === 'gifts' ? 'Open a cake or gift card' : 'Photos unlocked'}
            </p>
          </div>

          <div className="gift-row">
            <button
              type="button"
              className="gift-card cake-card"
              onClick={() => {
                setCakeOpened(true);
                setFireworks(true);
                window.setTimeout(() => setStage('photos'), 1200);
              }}
            >
              <span className="card-label">Cake Card</span>
              <strong>Open the cake</strong>
              <em>Tap to reveal the photo memories</em>
            </button>

            <button
              type="button"
              className="gift-card present-card"
              onClick={() => setStage('photos')}
            >
              <span className="card-label">Gift Card</span>
              <strong>Open the gift</strong>
              <em>There is a surprise waiting inside</em>
            </button>
          </div>

          <div className="showcase-grid">
            <div className="cake-showcase">
              {!cakeOpened ? (
                <>
                  <div className="cake">
                    <div className="cake-top" />
                    <div className="cake-middle" />
                    <div className="cake-base" />
                    <div className="candles">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                  <p>Cake for Priyanshi</p>
                </>
              ) : (
                <div className="revealed-cake-card">
                  <div className="cake-photo-wrap">
                    <img className="cake-photo" src={cakeImage} alt="Chocolate birthday cake with berries" />
                    <div className="cake-photo-overlay">
                      <div className="cake-icing-band">
                        <span className="cake-reveal-name">Priyanshi</span>
                      </div>
                    </div>
                  </div>
                  <p>A beautiful cake opened for Priyanshi</p>
                </div>
              )}
            </div>

            <div className="gift-showcase">
              <div className="gift-box">
                <div className="gift-ribbon gift-ribbon-v" />
                <div className="gift-ribbon gift-ribbon-h" />
              </div>
              <p>A little gift full of love for Priyanshi</p>
            </div>
          </div>

          <div className="gift-notes">
            {gifts.map((gift) => (
              <div className="gift-note" key={gift}>
                {gift}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {showGallery ? (
        <section className="gallery-section" ref={galleryRef}>
          <div className="gallery-intro">
            <div className="section-heading">
              <p className="eyebrow">Memory lane</p>
              <h2>2002 → 2026</h2>
              <p className="gallery-intro-copy">
                Not every photo is a birthday — most are the everyday moments that became
                something precious over time.
              </p>
            </div>

            <GalleryIntroFeature photo={galleryIntroPhoto} onOpen={openMoment} />
          </div>

          <nav className="year-jump-nav" aria-label="Jump to year">
            {YEARS.map((year) => (
              <a key={year} href={`#year-${year}`} className="year-jump-pill">
                {year}
              </a>
            ))}
          </nav>

          <div className="memory-journey">
            {YEARS.map((year, index) => (
              <YearChapter
                key={year}
                year={year}
                photos={getPhotosForYear(year)}
                index={index}
                onOpen={openMoment}
              />
            ))}
          </div>
        </section>
      ) : null}

      {showGallery ? (
        <section className="closing-card closing-card--finale">
          <p className="eyebrow">With all my love</p>
          <h2 className="closing-title">Happy Birthday Priyanshi 🎂✨</h2>
          <p>
            Through every chapter — the quiet days, the loud laughs, the trips, the selfies,
            the random happy moments — you&apos;ve been someone worth celebrating.
            Here&apos;s to another beautiful year.
          </p>
        </section>
      ) : null}
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
