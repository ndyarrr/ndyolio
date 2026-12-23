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
  { selector: '.text-me .cv-button', label: 'Download CV', cursor: 5, auto: true },
  { selector: '.profile-card-container > div', label: 'Profile card', cursor: 2, auto: true },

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
  { selector: '.visitor-footer__badge', label: 'Visitor count', cursor: 5 },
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
      const visibleNodes = nodes.filter((node) => node.getClientRects().length > 0);
      if (!visibleNodes.length) return;
      pieces.push({
        el: visibleNodes[0],
        els: visibleNodes,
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
    let orbitStartTimer = 0;
    let selectionSyncId = 0;
    let finishCall;
    const releaseTimers = new Set();
    let finished = false;
    let activeCount = 0;
    let hasScrolled = window.scrollY > 0;
    let introReady = false;
    let orbitTime = 0;
    const exitState = { progress: 0 };
    let exitTween;
    let viewportWidth = window.innerWidth;
    let viewportHeight = window.innerHeight;
    let scrollX = window.scrollX;
    let scrollY = window.scrollY;
    const orbitSeeds = CURSORS.map((_, index) => {
      const baseAngle = (index / CURSORS.length) * Math.PI * 2;
      return {
        speed: 0.55 + Math.random() * 0.22,
        freqY: 0.94 + Math.random() * 0.14,
        wobbleFreq: 0.45 + Math.random() * 0.35,
        phaseX: baseAngle + (Math.random() - 0.5) * 0.35,
        phaseY: baseAngle + (Math.random() - 0.5) * 0.35,
        radiusScale: 0.88 + Math.random() * 0.22,
      };
    });

    const clamp = gsap.utils.clamp;
    const activeCursors = new Set();
    const trackedEls = CURSORS.map(() => null);
    const cursorPos = CURSORS.map((cursor) => ({
      x: viewportWidth * cursor.x,
      y: viewportHeight * cursor.y,
    }));
    const cursorSetX = cursors.map((cursor) => gsap.quickSetter(cursor, 'x', 'px'));
    const cursorSetY = cursors.map((cursor) => gsap.quickSetter(cursor, 'y', 'px'));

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

    const placeSelection = (index, rect, fixed, includeSize = true) => {
      const box = selections[index];
      if (!box) return;
      const props = {
        position: fixed ? 'fixed' : 'absolute',
        x: fixed ? rect.left - 8 : rect.left + scrollX - 8,
        y: fixed ? rect.top - 8 : rect.top + scrollY - 8,
      };
      if (includeSize) {
        props.width = Math.max(rect.width + 16, 26);
        props.height = Math.max(rect.height + 16, 26);
      }
      gsap.set(box, props);
      box.classList.toggle('is-edge-top', rect.top < 24);
    };

    // Batch all DOM reads before writes so parallel builds never trigger
    // forced synchronous reflows (read-write-read-write thrashing).
    const syncSelections = () => {
      const measurements = [];
      trackedEls.forEach((tracked, index) => {
        if (!tracked) return;
        measurements.push({
          index,
          rect: measureRect(tracked.els),
          fixed: tracked.fixed,
        });
      });

      if (!measurements.length) {
        selectionSyncId = 0;
        return;
      }

      measurements.forEach(({ index, rect, fixed }) => {
        placeSelection(index, rect, fixed, false);
      });
      selectionSyncId = window.requestAnimationFrame(syncSelections);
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
        const x = viewportWidth * CURSORS[index].x;
        const y = viewportHeight * CURSORS[index].y;
        cursorPos[index].x = x;
        cursorPos[index].y = y;
        gsap.set(cursor, {
          x,
          y,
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

    const updateIdleOrbit = (_time, deltaTime) => {
      if (!introReady) return;
      const dt = Math.min(deltaTime || 16.67, 50) / 1000;
      const spiral = exitState.progress;
      orbitTime += dt * (1 + spiral * 1.15);

      const cx = viewportWidth * 0.5;
      const cy = viewportHeight * 0.5;
      const radiusBoost = 1 + spiral * 1.85;
      const rx = Math.min(viewportWidth * 0.43, 640) * radiusBoost;
      const ry = Math.min(viewportHeight * 0.38, 380) * radiusBoost;
      const lerp = 1 - Math.exp(-dt * (4.2 + spiral * 3.5));

      for (let index = 0; index < cursors.length; index += 1) {
        if (!cursors[index] || activeCursors.has(index)) continue;
        const seed = orbitSeeds[index];
        const rawX =
          cx +
          Math.cos(orbitTime * seed.speed + seed.phaseX) * rx * seed.radiusScale +
          Math.sin(orbitTime * seed.wobbleFreq + seed.phaseY) * (rx * 0.24);
        const rawY =
          cy +
          Math.sin(orbitTime * seed.speed * seed.freqY + seed.phaseY) * ry * seed.radiusScale +
          Math.cos(orbitTime * seed.wobbleFreq * 0.85 + seed.phaseX) * (ry * 0.26);

        const targetX = spiral > 0 ? rawX : clamp(24, viewportWidth - 96, rawX);
        const targetY = spiral > 0 ? rawY : clamp(44, viewportHeight - 48, rawY);
        const pos = cursorPos[index];
        pos.x += (targetX - pos.x) * lerp;
        pos.y += (targetY - pos.y) * lerp;

        cursorSetX[index](pos.x);
        cursorSetY[index](pos.y);
      }
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      activeCursors.clear();
      gsap.to(cursors, {
        autoAlpha: 1,
        scale: 1,
        duration: 0.35,
        overwrite: 'auto',
      });

      finishCall = gsap.delayedCall(1.0, () => {
        stopSelectionSync();
        gsap.to(selections, { autoAlpha: 0, duration: 0.35, stagger: 0.03, overwrite: true });

        exitTween = gsap.to(exitState, {
          progress: 1,
          duration: 1.4,
          ease: 'power2.in',
        });

        gsap.to(cursors, {
          scale: 0.72,
          autoAlpha: 0,
          duration: 0.95,
          delay: 0.35,
          stagger: 0.06,
          ease: 'power2.in',
          overwrite: 'auto',
        });

        gsap.to(layer, {
          autoAlpha: 0,
          duration: 0.4,
          delay: 1.25,
          overwrite: true,
          onComplete: () => {
            gsap.ticker.remove(updateIdleOrbit);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
            // Layer ini berisi selection box absolut di koordinat lama. Kalau
            // cuma disembunyikan (visibility:hidden), box-nya masih memperpanjang
            // scroll height dan bisa meninggalkan ruang kosong di bawah halaman.
            gsap.set(layer, { display: 'none' });
          },
        });
      });
    };

    const hidePiece = (piece) => {
      gsap.set(piece.els, { autoAlpha: 0, willChange: 'transform, opacity' });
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

    const animateSelectionIn = (els, cursorIndex, label, initialRect, fixed) => {
      const box = selections[cursorIndex];
      const labelEl = selectionLabels[cursorIndex];
      if (!box || !labelEl) return;
      gsap.set(box, { '--build-color': CURSORS[cursorIndex].color });
      labelEl.textContent = `${label} · ${Math.round(initialRect.width)} × ${Math.round(initialRect.height)}`;
      placeSelection(cursorIndex, initialRect, fixed, true);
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
      const fixed = isFixedElement(els[0]);

      const targetX = clamp(24, viewportWidth - 108, rect.left + rect.width * 0.56);
      const targetY = clamp(56, viewportHeight - 52, rect.top + Math.min(rect.height * 0.42, 110));

      // If the next piece is far away (the visitor jumped to another section),
      // let the cursor enter near it instead of streaking through the page.
      const pos = cursorPos[piece.cursor];
      const farAway = Math.hypot(targetX - pos.x, targetY - pos.y) > viewportHeight * 1.15;
      if (farAway) {
        pos.x = targetX - 150;
        pos.y = targetY - 90;
        cursorSetX[piece.cursor](pos.x);
        cursorSetY[piece.cursor](pos.y);
      }

      const dragFromLeft = pos.x < rect.left + rect.width / 2;
      const dragX = piece.noTransform ? 0 : (dragFromLeft ? -22 : 22);
      const dragY = piece.noTransform ? 0 : 20;

      hideSelection(piece.cursor);

      const timeline = gsap.timeline({
        defaults: { ease: 'power2.out' },
        onComplete: () => {
          clearPiece(piece);
          activeCount = Math.max(0, activeCount - 1);
          pos.x = targetX + 10;
          pos.y = targetY + 2;
          activeCursors.delete(piece.cursor);
          refreshCursors();

          // Snap the box to the element's final position and stop tracking; from
          // here the page-anchored box follows scrolling without any JS.
          if (trackedEls[piece.cursor]?.els === els) {
            placeSelection(piece.cursor, measureRect(els), fixed, true);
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
        .call(() => animateSelectionIn(els, piece.cursor, piece.label, rect, fixed), null, 0.12)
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
            force3D: true,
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

    const hasPending = () => pieces.some((piece) => !piece.built && !piece.reserved);

    const pump = () => {
      if (finished) return;

      const triggerBottom = viewportHeight * 0.98;
      let started = false;
      let deferredForCursor = false;

      for (let i = 0; i < pieces.length; i += 1) {
        const piece = pieces[i];
        if (piece.built || piece.reserved) continue;

        const rect = piece.el.getBoundingClientRect();
        // Skip nodes that became hidden dynamically (e.g. responsive CSS changes).
        if (rect.width === 0 && rect.height === 0) {
          revealPieceInstantly(piece);
          continue;
        }
        if (rect.bottom < 0) {
          revealPieceInstantly(piece);
          continue;
        }
        if (rect.top > triggerBottom) continue;
        if (!piece.auto && !hasScrolled) continue;

        if (activeCount >= MAX_ACTIVE) break;
        // One collaborator cannot place two pieces at once; let other
        // collaborators continue placing visible pieces in parallel.
        if (activeCursors.has(piece.cursor)) {
          deferredForCursor = true;
          continue;
        }

        revealPiece(piece);
        started = true;
        break;
      }

      if (!hasPending() && activeCount === 0) {
        if (!finished) finish();
        return;
      }

      // Let the next collaborator join shortly after this one, or retry once
      // a busy collaborator becomes available.
      if ((started && activeCount < MAX_ACTIVE) || (deferredForCursor && activeCount > 0)) {
        scheduleNext(110);
      }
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
      scrollX = window.scrollX;
      scrollY = window.scrollY;
      if (finished) return;
      hasScrolled = true;
      requestPump();
    };

    const onResize = () => {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      scrollX = window.scrollX;
      scrollY = window.scrollY;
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
      gsap.set(layer, { display: 'none' });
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

      gsap.ticker.add(updateIdleOrbit);
      // Keep this timer separate from revealTimer: scheduleNext() clears and
      // reuses revealTimer, which previously cancelled the orbit start when the
      // page load/scroll event triggered pump() before 420ms had elapsed.
      orbitStartTimer = window.setTimeout(() => {
        orbitStartTimer = 0;
        introReady = true;
        pump();
      }, 420);
    });

    const onLoad = () => {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      scrollX = window.scrollX;
      scrollY = window.scrollY;
      requestPump();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('load', onLoad, { once: true });
    motionQuery.addEventListener?.('change', onMotionChange);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onLoad);
      motionQuery.removeEventListener?.('change', onMotionChange);
      gsap.ticker.remove(updateIdleOrbit);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(revealTimer);
      window.clearTimeout(orbitStartTimer);
      releaseTimers.forEach((timer) => window.clearTimeout(timer));
      releaseTimers.clear();
      stopSelectionSync();
      finishCall?.kill();
      exitTween?.kill();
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
