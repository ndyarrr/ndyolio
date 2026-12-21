import { useEffect, useState } from 'react';
import './css/visitorFooter.css';

let visitorCountPromise = null;

function fetchVisitorCount() {
  if (!visitorCountPromise) {
    visitorCountPromise = fetch('/api/visitors', {
      headers: { Accept: 'application/json' },
    })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to load visitor count.');
        return response.json();
      })
      .then((data) => {
        const value = Number(data?.count);
        if (!Number.isFinite(value)) throw new Error('Invalid visitor count.');
        return value;
      })
      .catch((error) => {
        // Allow a later mount to retry if the request failed.
        visitorCountPromise = null;
        throw error;
      });
  }
  return visitorCountPromise;
}

export default function VisitorFooter() {
  const [count, setCount] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let idleId;
    let timerId;

    const loadCount = () => {
      fetchVisitorCount()
        .then((value) => {
          if (active) setCount(value);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    };

    // Defer the request so the visitor count does not compete with initial paint.
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(loadCount, { timeout: 1200 });
    } else {
      timerId = window.setTimeout(loadCount, 250);
    }

    return () => {
      active = false;
      if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, []);

  return (
    <footer className="visitor-footer" aria-label="Total pengunjung">
      <div className="visitor-footer__badge">
        <span className="visitor-footer__label">Total Pengunjung</span>
        <strong
          className="visitor-footer__count"
          aria-live="polite"
          aria-busy={count === null && !failed}
        >
          {count !== null ? count.toLocaleString('id-ID') : failed ? '—' : '…'}
        </strong>
      </div>
    </footer>
  );
}
