import { useEffect, useRef, useState } from 'react';
import './css/flameSupport.css';

const getFlameTier = (count) => {
  if (count >= 120) return 'purple';
  if (count >= 11) return 'red';
  return 'yellow';
};

export default function FlameSupport() {
  const [count, setCount] = useState(0);
  const [hasSupported, setHasSupported] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSupported, setJustSupported] = useState(false);
  const [error, setError] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [shouldFetch, setShouldFetch] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const rootRef = useRef(null);
  const igniteTimerRef = useRef(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPaused(!entry.isIntersecting);
        // Start loading the count shortly before the section scrolls in.
        if (entry.isIntersecting) setShouldFetch(true);
      },
      { threshold: 0.01, rootMargin: '200px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldFetch) return undefined;
    let isMounted = true;
    const controller = new AbortController();

    fetch('/api/flames', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to load the number of fires.');
        return response.json();
      })
      .then((data) => {
        if (!isMounted) return;
        setCount(data.count);
        setHasSupported(data.hasSupported);
      })
      .catch((err) => {
        if (isMounted && err?.name !== 'AbortError') {
          setError('The fire could not be loaded. Please try again in a moment.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [shouldFetch]);

  useEffect(() => () => {
    if (igniteTimerRef.current) window.clearTimeout(igniteTimerRef.current);
  }, []);

  const giveSupport = async () => {
    if (hasSupported || isSubmitting) return;

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/flames', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to add the fire.');

      setCount(data.count);
      setHasSupported(data.hasSupported);
      setJustSupported(true);
      if (igniteTimerRef.current) window.clearTimeout(igniteTimerRef.current);
      igniteTimerRef.current = window.setTimeout(() => {
        igniteTimerRef.current = null;
        setJustSupported(false);
      }, 900);
    } catch {
      setError('Not successful. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const tier = getFlameTier(count);

  return (
    <section
      ref={rootRef}
      className={`flame-support flame-support--${tier}${justSupported ? ' is-ignited' : ''}${isPaused ? ' is-paused' : ''}`}
      aria-label="Berikan semangat"
    >
      <div className="flame-support__flame-group">
        <div className="flame-support__visual" aria-hidden="true">
          <span className="flame-support__spark flame-support__spark--one" />
          <span className="flame-support__spark flame-support__spark--two" />
          <span className="flame-support__spark flame-support__spark--three" />
          <svg className="flame-support__art" viewBox="0 0 64 76" aria-hidden="true">
            <path className="flame-support__shape flame-support__shape--back" d="M31.9 72.5C20.2 72.5 10 64.7 10 53.1c0-7.2 4.1-13 10.6-20.3-.4 7.6 1.5 11.2 4 10.7 3.4-.7 1.5-6.9 2.8-13.4 1-5 3.4-10.1 5.1-19.4 2 9.1 8 14 8.7 21.2 2.6-2 4-5.2 4.2-8.3 8.2 8.9 11.3 16.5 9.1 26.8-2 9.6-10.8 22.1-22.6 22.1Z" />
            <path className="flame-support__shape flame-support__shape--left" d="M30.8 70.8C20 70.5 12.5 64.1 12.1 54.8c-.3-6.3 2.9-11.9 7.3-17.5-.5 8.8 1.6 11.7 4.2 10.5 2.4-1.1 1.8-5 2.7-8.6 2.9 6.4 5.4 12.1 4.5 18.4-.6 4.4-1.8 8.8 0 13.2Z" />
            <path className="flame-support__shape flame-support__shape--right" d="M33 71.2c9.3-2.3 15.7-8.4 16-17.5.2-5.4-1.7-10.2-5.3-15.6.1 7.1-2.5 10.5-4.9 9.2-2.1-1.1-1.2-4.7-2.1-8.2-3.7 6.2-5.7 12.2-5.4 18.1.2 5.1 2 9.5 1.7 14Z" />
            <path className="flame-support__shape flame-support__shape--core" d="M32.1 66.5c-6.7 0-11.5-4.3-11.5-10.5 0-4.2 2.5-7.8 6.1-11.7-.1 4.9 1.1 7.1 2.8 6.5 2.1-.7.9-4.4 1.7-7.8.6-2.6 1.8-5.2 2.8-9.9 1.2 5 4.5 7.5 4.9 11.5.3 2.4-.1 4.4-1 6.3 2.2-1.2 3.6-3.1 4.3-5.1 2.6 4 3.7 7.5 2.8 11.8-1 5.3-5.4 8.9-12.9 8.9Z" />
          </svg>
        </div>

        <div className="flame-support__count-wrap" aria-live="polite" aria-atomic="true">
          <strong className="flame-support__count">{isLoading ? '…' : count.toLocaleString('id-ID')}</strong>
          <span className="flame-support__label">semangat</span>
        </div>

      </div>

      <button
        className={`flame-support__button ${hasSupported ? 'is-thanked' : ''}`}
        type="button"
        onClick={giveSupport}
        disabled={isLoading || isSubmitting || hasSupported}
        aria-label={hasSupported ? 'Thank you, you have provided encouragement.' : 'Give me some encouragement'}
      >
        <span>{hasSupported ? 'Thanks!' : isSubmitting ? 'Sending encouragement…' : 'Give me some encouragement'}</span>
        {!hasSupported && !isSubmitting && <span className="flame-support__arrow" aria-hidden="true">↗</span>}
      </button>

      {error && <span className="flame-support__error" role="status">{error}</span>}
    </section>
  );
}
