import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import './css/collaborativeBuildIntro.css';

// How many collaborators may place pieces at the same time.
const MAX_ACTIVE = 3;

const CURSORS = [
  { name: 'Fandy', color: '#e8795d', x: 0.17, y: 0.35 },
  { name: 'Designer', color: '#7588c9', x: 0.83, y: 0.28 },
  { name: 'Developer', color: '#4e9c7d', x: 0.78, y: 0.7 },
  { name: 'UI Expert', color: '#c18b43', x: 0.22, y: 0.74 },
  { name: 'Motion', color: '#9b6fd0', x: 0.62, y: 0.18 },
  { name: 'QA', color: '#d4698f', x: 0.38, y: 0.82 },
];

/**
 * Pieces are the actual portfolio nodes. Each one is hidden on mount and then
 * placed by a collaborator cursor once it becomes visible in the viewport.
 * Adjacent pieces use different cursors so they can be built in parallel.
 */
const BUILD_PIECES = [
  // Navigation
  { selector: '.top-nav', label: 'Navigation', cursor: 0, auto: true },
  { selector: '.top-nav > span', label: 'Nav links', cursor: 4, auto: true, multiple: true },
  { selector: '.theme-toggle-btn', label: 'Theme toggle', cursor: 2, auto: true },

  // Hero
  { selector: '.desktop-shortcut', label: 'Shortcuts', cursor: 5, auto: true, multiple: true },
  { selector: '.text-me .shape', label: 'Eyebrow', cursor: 1, auto: true },
  { selector: '.text-me .ndy', label: 'Heading', cursor: 3, auto: true },
  { selector: '.text-me .name-me', label: 'Live typing', cursor: 0, auto: true },
  { selector: '.text-me .desc', label: 'Description', cursor: 1, auto: true },
  { selector: '.profile-card-container > div', label: 'Profile card', cursor: 2, auto: true },
  { selector: '.logo-item', label: 'Social icons', cursor: 5, auto: true, multiple: true },

  // Marquee
  { selector: '.neobrutal-marquee', label: 'Ticker', cursor: 4, noTransform: true },

  // About
  { selector: '.sticker-about', label: 'Sticker', cursor: 0 },
  { selector: '.about-card', label: 'About card', cursor: 3 },
  { selector: '.certificate-gallery', label: 'Certificates', cursor: 4 },
  { selector: '.about-bottom .custom-card', label: 'Education', cursor: 1 },
  { selector: '.quotes-card', label: 'Quote', cursor: 5 },
  { selector: '.music-card', label: 'Music player', cursor: 2 },

  // Project
  { selector: '.project-header', label: 'Project header', cursor: 0 },
  { selector: '.project-path-bar', label: 'Path bar', cursor: 3 },
  { selector: '.project-window', label: 'Explorer window', cursor: 1 },

  // Contact
  { selector: '.contact-sticker', label: 'Contact sticker', cursor: 2 },
  { selector: '.contact-window', label: 'Contact form', cursor: 4 },
  { selector: '.flame-support', label: 'Support flame', cursor: 0 },
  { selector: '.socials-container', label: 'Social links', cursor: 3 },
];

function CollaboratorCursor({ id, name, color }) {
  return (
    <div
      ref={(node) => { if (node) node.dataset.cursorId = id; }}
      className="build-cursor"
      style={{ '--cursor-color': color }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 30" fill="none">
        <path d="M3 2.5L20.5 17.2L12.1 17.6L8.4 25.4L3 2.5Z" fill={color} stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <span>{name}</span>
    </div>
  );
}

function SelectionBox({ id }) {
  return (
    <div
      ref={(node) => { if (node) node.dataset.selectionId = id; }}
      className="build-selection"
      aria-hidden="true"
    >
      <span className="build-selection-label">Section</span>
      <i /><i /><i /><i />
    </div>
  );
}

export default function CollaborativeBuildIntro() {
  // Replays on every page load. Only reduced-motion users skip it.
  const [enabled] = useState(() => typeof window !== 'undefined'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const layerRef = useRef(null);

  useLayoutEffect(() => {
    if (!enabled) return undefined;

    const layer = layerRef.current;
    if (!layer) return undefined;

    const cursors = CURSORS.map((_, index) => layer.querySelector(`[data-cursor-id="${index}"]`));
    const selections = CURSORS.map((_, index) => layer.querySelector(`[data-selection-id="${index}"]`));
    const selectionLabels = selections.map((box) => box?.querySelector('.build-selection-label'));
    if (cursors.some((cursor) => !cursor) || selections.some((box) => !box)) return undefined;

    // Collect the real DOM nodes, in top-to-bottom order. Repeated nodes that
    // share one selector (nav links, shortcuts, socials) are grouped into a
    // single piece so they drop in together instead of one by one.
    const pieces = [];
    BUILD_PIECES.forEach((config) => {
      const nodes = config.multiple
        ? Array.from(document.querySelectorAll(config.selector))
        : [document.querySelector(config.selector)].filter(Boolean);
      if (!nodes.length) return;
      pieces.push({
        el: nodes[0],
        els: nodes,
        label: config.label,
        cursor: config.cursor,
        auto: Boolean(config.auto),
        noTransform: Boolean(config.noTransform),
        built: false,
        reserved: false,
      });
    });
    if (!pieces.length) return undefined;

    let context;
    let rafId = 0;
    let revealTimer = 0;
    let selectionSyncId = 0;
    let finishCall;
    const releaseTimers = new Set();
    let finished = false;
    let activeCount = 0;
    let hasScrolled = window.scrollY > 0;

    const clamp = gsap.utils.clamp;
    const activeCursors = new Set();
    const trackedEls = CURSORS.map(() => null);

    // Elements inside a `position: fixed` ancestor (the navbar) need a fixed
    // selection box; everything else is placed in page coordinates so the
    // browser scrolls the box together with the content, with no JS lag.
    const isFixedElement = (el) => {
      for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        if (window.getComputedStyle(node).position === 'fixed') return true;
      }
      return false;
    };

    const measureRect = (els) => {
      const boxes = els.map((node) => node.getBoundingClientRect());
      const left = Math.min(...boxes.map((box) => box.left));
      const top = Math.min(...boxes.map((box) => box.top));
      const right = Math.max(...boxes.map((box) => box.right));
      const bottom = Math.max(...boxes.map((box) => box.bottom));
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    };

    const placeSelection = (index, rect, fixed) => {
      const box = selections[index];
      if (!box) return;
      gsap.set(box, {
        position: fixed ? 'fixed' : 'absolute',
        x: fixed ? rect.left - 8 : rect.left + window.scrollX - 8,
        y: fixed ? rect.top - 8 : rect.top + window.scrollY - 8,
        width: Math.max(rect.width + 16, 26),
        height: Math.max(rect.height + 16, 26),
      });
      box.classList.toggle('is-edge-top', rect.top < 24);
    };

    // Only needed while the element itself is being dragged into place. Once
    // the piece is built, the box is page-anchored and scrolls natively.
    const syncSelections = () => {
      let active = false;
      trackedEls.forEach((tracked, index) => {
        if (!tracked) return;
        active = true;
        placeSelection(index, measureRect(tracked.els), tracked.fixed);
      });
      selectionSyncId = active ? window.requestAnimationFrame(syncSelections) : 0;
    };

    const startSelectionSync = () => {
      if (!selectionSyncId) selectionSyncId = window.requestAnimationFrame(syncSelections);
    };

    const stopSelectionSync = () => {
      if (selectionSyncId) window.cancelAnimationFrame(selectionSyncId);
      selectionSyncId = 0;
      trackedEls.fill(null);
    };

    const setCursorHome = () => {
      cursors.forEach((cursor, index) => {
        if (!cursor) return;
        gsap.set(cursor, {
          x: window.innerWidth * CURSORS[index].x,
          y: window.innerHeight * CURSORS[index].y,
          scale: 1,
          autoAlpha: 0,
        });
      });
    };

    const refreshCursors = () => {
      cursors.forEach((cursor, index) => {
        if (!cursor) return;
        const active = activeCursors.has(index);
        gsap.to(cursor, {
          scale: active ? 1 : 0.82,
          autoAlpha: active ? 1 : 0.42,
          duration: 0.22,
          overwrite: 'auto',
        });
      });
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      finishCall = gsap.delayedCall(0.9, () => {
        stopSelectionSync();
        gsap.to([...cursors, ...selections], { autoAlpha: 0, duration: 0.5, stagger: 0.04, overwrite: true });
        gsap.to(layer, { autoAlpha: 0, duration: 0.45, delay: 0.2, overwrite: true });
      });
    };

    const hidePiece = (piece) => {
      gsap.set(piece.els, { autoAlpha: 0 });
    };

    const revealPieceInstantly = (piece) => {
      if (piece.built) return;
      piece.built = true;
      piece.reserved = false;
      gsap.set(piece.els, { clearProps: 'transform,opacity,visibility,willChange' });
    };

    const clearPiece = (piece) => {
      piece.built = true;
      piece.reserved = false;
      gsap.set(piece.els, { clearProps: 'transform,opacity,visibility,willChange' });
    };

    const hideSelection = (cursorIndex) => {
      trackedEls[cursorIndex] = null;
      const box = selections[cursorIndex];
      if (box) gsap.to(box, { autoAlpha: 0, duration: 0.14, overwrite: true });
    };

    const animateSelectionIn = (els, cursorIndex, label) => {
      const box = selections[cursorIndex];
      const labelEl = selectionLabels[cursorIndex];
      if (!box || !labelEl) return;
      const rect = measureRect(els);
      const fixed = isFixedElement(els[0]);
      gsap.set(box, { '--build-color': CURSORS[cursorIndex].color });
      labelEl.textContent = `${label} · ${Math.round(rect.width)} × ${Math.round(rect.height)}`;
      placeSelection(cursorIndex, rect, fixed);
      trackedEls[cursorIndex] = { els, fixed };
      startSelectionSync();
      gsap.to(box, { autoAlpha: 1, duration: 0.18, overwrite: true });
    };

    const revealPiece = (piece) => {
      if (piece.built || piece.reserved || finished) return;

      const cursor = cursors[piece.cursor];
      if (!cursor) {
        clearPiece(piece);
        return;
      }

      piece.reserved = true;
      activeCount += 1;
      activeCursors.add(piece.cursor);
      refreshCursors();

      const els = piece.els;
      const rect = measureRect(els);

      const targetX = clamp(24, window.innerWidth - 108, rect.left + rect.width * 0.56);
      const targetY = clamp(56, window.innerHeight - 52, rect.top + Math.min(rect.height * 0.42, 110));

      // If the next piece is far away (the visitor jumped to another section),
      // let the cursor enter near it instead of streaking through the page.
      const cursorX = Number(gsap.getProperty(cursor, 'x')) || 0;
      const cursorY = Number(gsap.getProperty(cursor, 'y')) || 0;
      const farAway = Math.hypot(targetX - cursorX, targetY - cursorY) > window.innerHeight * 1.15;
      if (farAway) {
        gsap.set(cursor, { x: targetX - 150, y: targetY - 90 });
      }

      const currentX = Number(gsap.getProperty(cursor, 'x')) || 0;
      const dragFromLeft = currentX < rect.left + rect.width / 2;
      const dragX = piece.noTransform ? 0 : (dragFromLeft ? -22 : 22);
      const dragY = piece.noTransform ? 0 : 20;

      hideSelection(piece.cursor);

      const timeline = gsap.timeline({
        defaults: { ease: 'power2.out' },
        onComplete: () => {
          clearPiece(piece);
          activeCount = Math.max(0, activeCount - 1);
          activeCursors.delete(piece.cursor);
          refreshCursors();

          // Snap the box to the element's final position and stop tracking; from
          // here the page-anchored box follows scrolling without any JS.
          if (trackedEls[piece.cursor]?.els === els) {
            placeSelection(piece.cursor, measureRect(els), isFixedElement(els[0]));
            trackedEls[piece.cursor] = null;
          }

          // Let the finished selection linger for a beat, then release it so
          // the page does not end up covered in resize handles.
          const releaseTimer = window.setTimeout(() => {
            releaseTimers.delete(releaseTimer);
            hideSelection(piece.cursor);
          }, 520);
          releaseTimers.add(releaseTimer);

          scheduleNext(40);
        },
      });

      timeline
        .to(cursor, {
          x: targetX - 10,
          y: targetY - 6,
          duration: 0.24,
          ease: 'power2.inOut',
          overwrite: 'auto',
        }, 0)
        .call(() => animateSelectionIn(els, piece.cursor, piece.label), null, 0.12)
        .fromTo(els,
          { autoAlpha: 0, x: dragX, y: dragY, scale: piece.noTransform ? 1 : 0.975 },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.32,
            stagger: 0.05,
            ease: 'power3.out',
            willChange: 'transform, opacity',
          },
          0.13,
        )
        .to(cursor, {
          x: targetX + 10,
          y: targetY + 2,
          duration: 0.22,
          ease: 'power1.inOut',
        }, 0.18)
        .to(cursor, { scale: 0.86, duration: 0.07, yoyo: true, repeat: 1 }, 0.42);
    };

    const nextPending = () => pieces.find((piece) => !piece.built && !piece.reserved);

    const pump = () => {
      if (finished) return;

      let started = false;
      while (activeCount < MAX_ACTIVE) {
        const piece = nextPending();
        if (!piece) break;

        // One collaborator cannot place two pieces at once.
        if (activeCursors.has(piece.cursor)) break;

        const rect = piece.el.getBoundingClientRect();
        if (rect.bottom < 0) {
          revealPieceInstantly(piece);
          continue;
        }
        if (rect.top > window.innerHeight * 0.92) break;
        if (!piece.auto && !hasScrolled) break;

        revealPiece(piece);
        started = true;
        break;
      }

      if (!nextPending() && activeCount === 0) {
        if (!finished) finish();
        return;
      }

      // Let the next collaborator join shortly after this one, so a few pieces
      // go up in parallel without all cursors moving in lockstep.
      if (started && activeCount < MAX_ACTIVE) scheduleNext(110);
    };

    const scheduleNext = (delay) => {
      window.clearTimeout(revealTimer);
      revealTimer = window.setTimeout(pump, delay);
    };

    const requestPump = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        pump();
      });
    };

    const onScroll = () => {
      if (finished) return;
      hasScrolled = true;
      requestPump();
    };

    const onResize = () => {
      requestPump();
    };

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (event) => {
      if (!event.matches) return;
      stopSelectionSync();
      pieces.forEach((piece) => {
        if (!piece.built) {
          piece.built = true;
          piece.reserved = false;
          gsap.set(piece.els, { clearProps: 'transform,opacity,visibility,willChange' });
        }
      });
      gsap.set([...cursors, ...selections, layer], { autoAlpha: 0 });
      finished = true;
    };

    context = gsap.context(() => {
      // Hide the real UI nodes before first paint. Opacity/visibility only, so
      // the layout and scroll positions stay accurate while waiting to build.
      pieces.forEach(hidePiece);

      setCursorHome();

      gsap.to(cursors, {
        autoAlpha: (index) => (index === 0 ? 1 : 0.45),
        duration: 0.35,
        stagger: 0.08,
        delay: 0.15,
      });

      gsap.fromTo(cursors, {
        scale: 0.85,
      }, {
        scale: 1,
        duration: 0.35,
        stagger: 0.08,
        delay: 0.15,
        ease: 'back.out(1.7)',
      });

      scheduleNext(420);
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    motionQuery.addEventListener?.('change', onMotionChange);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      motionQuery.removeEventListener?.('change', onMotionChange);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(revealTimer);
      releaseTimers.forEach((timer) => window.clearTimeout(timer));
      releaseTimers.clear();
      stopSelectionSync();
      finishCall?.kill();
      gsap.killTweensOf([
        ...cursors,
        ...selections,
        layer,
        ...pieces.flatMap((piece) => piece.els),
      ]);
      pieces.forEach((piece) => {
        gsap.set(piece.els, { clearProps: 'transform,opacity,visibility,willChange' });
      });
      context?.revert();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={layerRef} className="portfolio-build-layer" aria-hidden="true">
      {CURSORS.map((cursor, index) => (
        <CollaboratorCursor key={cursor.name} id={index} {...cursor} />
      ))}
      {CURSORS.map((cursor, index) => (
        <SelectionBox key={`selection-${cursor.name}`} id={index} />
      ))}
    </div>
  );
}
