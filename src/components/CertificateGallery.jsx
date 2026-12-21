import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Award, ExternalLink, FileBadge } from 'lucide-react';
import RetroModal from './RetroModal';
import './css/certificateGallery.css';

const accents = ['blue', 'purple', 'green'];

function getCertificateImages(item) {
  if (!item) return [];
  if (Array.isArray(item.images) && item.images.length > 0) {
    return item.images.filter(Boolean);
  }
  if (Array.isArray(item.image)) {
    return item.image.filter(Boolean);
  }
  return item.image ? [item.image] : [];
}

function isPdfSource(src, item) {
  if (!src) return false;
  if (item?.format === 'pdf') return true;
  return typeof src === 'string' && /\.pdf(\?|#|$)/i.test(src);
}

export default function CertificateGallery({ items = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);
  const gridRef = useRef(null);
  const scrollRafRef = useRef(0);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;

    const handleWheel = (event) => {
      if (!event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      grid.scrollBy({ left: event.deltaY, behavior: 'smooth' });
    };

    grid.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      grid.removeEventListener('wheel', handleWheel);
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);

  const move = (direction) => {
    if (!items.length || !gridRef.current) return;
    const nextIndex = Math.max(0, Math.min(items.length - 1, activeIndex + direction));
    const track = gridRef.current.querySelector('.certificate-track');
    const nextCard = track?.children[nextIndex];
    if (!nextCard) return;

    gridRef.current.scrollTo({ left: nextCard.offsetLeft, behavior: 'smooth' });
  };

  const handleSliderScroll = (event) => {
    const grid = event.currentTarget;
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const track = grid.querySelector('.certificate-track');
      if (!track?.children.length) return;

      let closestIndex = 0;
      let closestDistance = Infinity;
      Array.from(track.children).forEach((card, index) => {
        const distance = Math.abs(card.offsetLeft - grid.scrollLeft);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      setActiveIndex((prev) => (prev === closestIndex ? prev : closestIndex));
    });
  };

  return (
    <section className="certificate-gallery" aria-labelledby="certificate-heading">
      <header className="certificate-heading">
        <div className="certificate-heading-icon" aria-hidden="true"><FileBadge size={30} /></div>
        <div className="certificate-heading-copy">
          <h3 id="certificate-heading">Certificates &amp; Activities</h3>
          <p>Proof that I actually showed up.</p>
        </div>
        <span className="certificate-heading-spark" aria-hidden="true">✳</span>
      </header>

      {items.length ? (
        <>
          <div
            className="certificate-grid"
            ref={gridRef}
            onScroll={handleSliderScroll}
            tabIndex={0}
            aria-label="Geser untuk melihat sertifikat"
          >
            <div className="certificate-track">
              {items.map((item, itemIndex) => {
                const itemImages = getCertificateImages(item);
                return (
                  <button
                    className={`certificate-card certificate-card--${accents[itemIndex % accents.length]}`}
                    key={`${item.title}-${itemIndex}`}
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    aria-label={`Lihat ${item.type?.toLowerCase() || 'sertifikat'}: ${item.title}`}
                  >
                    <span className="certificate-card-number">
                      <span>{String(itemIndex + 1).padStart(2, '0')}</span>
                      {itemImages.length > 1 && (
                        <small className="certificate-photo-count">{itemImages.length} Photo</small>
                      )}
                      <ArrowUpRight size={25} strokeWidth={2.5} />
                    </span>
                    <span className="certificate-card-content">
                      <span className="certificate-issuer">{item.issuer}</span>
                      <span className="certificate-title">{item.title}</span>
                      <span className="certificate-meta">
                        <span className="certificate-type">{item.type || 'Certificate'}</span>
                        {item.year && <span className="certificate-year">{item.year}</span>}
                      </span>
                      <span className="certificate-view">
                        <ExternalLink size={16} />
                        <span>View {item.type?.toLowerCase() || 'certificate'}</span>
                        <ArrowRight size={19} />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <footer className="certificate-controls">
            <span className="certificate-count">
              <strong>{String(activeIndex + 1).padStart(2, '0')}</strong>
              <span>/ {String(items.length).padStart(2, '0')}</span>
            </span>
            <div className="certificate-arrows">
              <button type="button" onClick={() => move(-1)} aria-label="Sertifikat sebelumnya">
                <ArrowLeft size={19} />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="Sertifikat berikutnya">
                <ArrowRight size={19} />
              </button>
            </div>
            <span className="certificate-controls-caption">SCROLL TO EXPLORE</span>
          </footer>
        </>
      ) : (
        <div className="certificate-empty">
          <Award size={28} aria-hidden="true" />
          <div>
            <strong>Belum ada sertifikat atau aktivitas.</strong>
            <p>Tambahkan data dan gambar sertifikat pada daftar <code>certificates</code> di <code>src/data/portfolioConfig.js</code>.</p>
          </div>
        </div>
      )}

      <RetroModal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem ? `${selectedItem.type || 'Certificate'} - Preview` : 'Certificate - Preview'}
        className="certificate-preview-modal"
      >
        {selectedItem && (
          <CertificatePreview
            key={`${selectedItem.title}-${selectedItem.issuer}`}
            item={selectedItem}
            onClose={() => setSelectedItem(null)}
          />
        )}
      </RetroModal>
    </section>
  );
}

function CertificatePreview({ item, onClose }) {
  const slides = getCertificateImages(item).map((src) => ({
    src,
    isPdf: isPdfSource(src, item),
  }));
  const slideCount = slides.length;
  const hasMultipleSlides = slideCount > 1;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [imageRatios, setImageRatios] = useState({});
  const touchStartRef = useRef(null);
  const touchAxisRef = useRef(null);

  const goPrev = useCallback(() => {
    if (slideCount <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const goNext = useCallback(() => {
    if (slideCount <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (!hasMultipleSlides) return;
      if (event.key === 'ArrowLeft') goPrev();
      if (event.key === 'ArrowRight') goNext();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, hasMultipleSlides, goPrev, goNext]);

  const handleTouchStart = (event) => {
    if (!hasMultipleSlides) return;
    touchStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
    touchAxisRef.current = null;
  };

  const handleTouchMove = (event) => {
    if (!hasMultipleSlides || !touchStartRef.current) return;
    const deltaX = event.touches[0].clientX - touchStartRef.current.x;
    const deltaY = event.touches[0].clientY - touchStartRef.current.y;

    if (!touchAxisRef.current) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      if (Math.abs(deltaY) >= Math.abs(deltaX)) {
        touchAxisRef.current = 'y';
        return;
      }
      touchAxisRef.current = 'x';
      setIsDragging(true);
    }

    if (touchAxisRef.current === 'x') {
      setDragOffset(deltaX);
    }
  };

  const handleTouchEnd = (event) => {
    if (!hasMultipleSlides || !touchStartRef.current) return;
    const deltaX = event.changedTouches[0].clientX - touchStartRef.current.x;
    const wasHorizontal = touchAxisRef.current === 'x';
    touchStartRef.current = null;
    touchAxisRef.current = null;
    if (!wasHorizontal) return;
    setIsDragging(false);
    setDragOffset(0);
    if (deltaX > 45) goPrev();
    else if (deltaX < -45) goNext();
  };

  const currentSlide = slides[currentIndex] || null;
  const activeRatio = currentSlide && !currentSlide.isPdf ? imageRatios[currentIndex] : null;

  const handleSlideImageLoad = (index, event) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const ratio = naturalWidth / naturalHeight;
    setImageRatios((prev) => {
      if (prev[index] && Math.abs(prev[index] - ratio) < 0.0001) return prev;
      return { ...prev, [index]: ratio };
    });
  };

  return (
    <div className="certificate-preview">
      <div className="certificate-preview-heading">
        <div className="certificate-preview-heading-copy">
          <span>{item.issuer}</span>
          <strong>{item.title}</strong>
          {item.year && <small>{item.year}</small>}
        </div>
        {currentSlide && (
          currentSlide.isPdf ? (
            <a className="certificate-open-image certificate-open-pdf" href={currentSlide.src} target="_blank" rel="noopener noreferrer">
              Buka PDF di tab baru <ExternalLink size={15} />
            </a>
          ) : (
            <a className="certificate-open-image" href={currentSlide.src} target="_blank" rel="noopener noreferrer">
              Open full image <ExternalLink size={15} />
            </a>
          )
        )}
      </div>

      {slideCount ? (
        hasMultipleSlides ? (
          <div
            className={`certificate-preview-slider${activeRatio ? ' has-ratio' : ''}`}
            style={activeRatio ? { '--certificate-ratio': activeRatio } : undefined}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="certificate-preview-viewport">
              <div
                className={`certificate-preview-track ${isDragging ? 'dragging' : ''}`}
                style={{
                  transform: `translate3d(calc(-${currentIndex * 100}% + ${dragOffset}px), 0, 0)`,
                }}
              >
                {slides.map((slide, idx) => (
                  <div className="certificate-preview-slide" key={idx}>
                    {slide.isPdf ? (
                      <iframe
                        src={slide.src}
                        title={`${item.title} certificate ${idx + 1}`}
                      />
                    ) : (
                      <img
                        src={slide.src}
                        alt={`${item.title} certificate (${idx + 1}/${slideCount})`}
                        draggable={false}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={(event) => handleSlideImageLoad(idx, event)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="certificate-preview-controls">
              <button
                type="button"
                className="certificate-preview-nav"
                onClick={goPrev}
                aria-label="Foto sebelumnya"
                title="Sebelumnya (←)"
              >
                <ArrowLeft size={17} />
              </button>
              <div className="certificate-preview-dots" role="tablist" aria-label="Pilih foto">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === currentIndex}
                    aria-label={`Foto ${idx + 1} dari ${slideCount}`}
                    className={`certificate-preview-dot ${idx === currentIndex ? 'active' : ''}`}
                    onClick={() => setCurrentIndex(idx)}
                  />
                ))}
              </div>
              <span className="certificate-preview-counter">
                {currentIndex + 1} / {slideCount}
              </span>
              <button
                type="button"
                className="certificate-preview-nav"
                onClick={goNext}
                aria-label="Foto berikutnya"
                title="Berikutnya (→)"
              >
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        ) : currentSlide.isPdf ? (
          <iframe
            className="certificate-preview-pdf"
            src={currentSlide.src}
            title={`${item.title} certificate`}
          />
        ) : (
          <img src={currentSlide.src} alt={`${item.title} certificate`} decoding="async" />
        )
      ) : (
        <div className="certificate-image-missing">
          <FileBadge size={34} />
          <p>Gambar sertifikat belum ditambahkan.</p>
          <small>Isi properti <code>image</code> atau <code>images</code> pada data sertifikat di <code>src/data/portfolioConfig.js</code>.</small>
        </div>
      )}

      {currentSlide?.isPdf && (
        <div className="certificate-mobile-pdf-fallback">
          <FileBadge size={32} aria-hidden="true" />
          <p>Pratinjau PDF mungkin tidak tersedia di browser mobile.</p>
          <a href={currentSlide.src} target="_blank" rel="noopener noreferrer">
            Buka PDF <ExternalLink size={16} />
          </a>
        </div>
      )}
    </div>
  );
}
