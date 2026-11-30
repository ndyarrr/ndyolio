import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Award, ExternalLink, FileBadge } from 'lucide-react';
import RetroModal from './RetroModal';
import './css/certificateGallery.css';

const accents = ['blue', 'purple', 'green'];

export default function CertificateGallery({ items = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);
  const gridRef = useRef(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;

    const handleWheel = (event) => {
      if (!event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      grid.scrollBy({ left: event.deltaY, behavior: 'smooth' });
    };

    grid.addEventListener('wheel', handleWheel, { passive: false });
    return () => grid.removeEventListener('wheel', handleWheel);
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
    setActiveIndex(closestIndex);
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
              {items.map((item, itemIndex) => (
                <button
                  className={`certificate-card certificate-card--${accents[itemIndex % accents.length]}`}
                  key={`${item.title}-${itemIndex}`}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  aria-label={`Lihat ${item.type?.toLowerCase() || 'sertifikat'}: ${item.title}`}
                >
                  <span className="certificate-card-number">
                    <span>{String(itemIndex + 1).padStart(2, '0')}</span>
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
              ))}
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
            <p>Tambahkan data dan gambar sertifikat pada daftar <code>certificates</code> di <code>src/App.jsx</code>.</p>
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
          <div className="certificate-preview">
            <div className="certificate-preview-heading">
              <span>{selectedItem.issuer}</span>
              <strong>{selectedItem.title}</strong>
              {selectedItem.year && <small>{selectedItem.year}</small>}
            </div>
            {selectedItem.image ? (
              selectedItem.format === 'pdf' ? (
                <iframe
                  className="certificate-preview-pdf"
                  src={selectedItem.image}
                  title={`${selectedItem.title} certificate`}
                />
              ) : (
                <img src={selectedItem.image} alt={`${selectedItem.title} certificate`} />
              )
            ) : (
              <div className="certificate-image-missing">
                <FileBadge size={34} />
                <p>Gambar sertifikat belum ditambahkan.</p>
                <small>Isi properti <code>image</code> pada data sertifikat di <code>src/App.jsx</code>.</small>
              </div>
            )}
            {selectedItem.image && (
              selectedItem.format === 'pdf' ? (
                <a className="certificate-open-image certificate-open-pdf" href={selectedItem.image} target="_blank" rel="noopener noreferrer">
                  Buka PDF di tab baru <ExternalLink size={15} />
                </a>
              ) : (
                <a className="certificate-open-image" href={selectedItem.image} target="_blank" rel="noopener noreferrer">
                  Buka gambar asli <ExternalLink size={15} />
                </a>
              )
            )}
            {selectedItem.format === 'pdf' && (
              <div className="certificate-mobile-pdf-fallback">
                <FileBadge size={32} aria-hidden="true" />
                <p>Pratinjau PDF mungkin tidak tersedia di browser mobile.</p>
                <a href={selectedItem.image} target="_blank" rel="noopener noreferrer">
                  Buka PDF <ExternalLink size={16} />
                </a>
              </div>
            )}
          </div>
        )}
      </RetroModal>
    </section>
  );
}
