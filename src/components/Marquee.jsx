import { useEffect, useRef, useState } from 'react';
import './css/marquee.css';

export default function Marquee() {
  const [isPaused, setIsPaused] = useState(false);
  const marqueeRef = useRef(null);

  useEffect(() => {
    const node = marqueeRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsPaused(!entry.isIntersecting),
      { threshold: 0.01 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const items = [
    "✦ FE + BE DEVELOPER", 
    "✦ VITE", 
    "✦ REACT", 
    "✦ NODE.JS", 
    "✦ PHP", 
    "✦ Linux",  
    "✦ AVAILABLE FOR HIRE ◆", 
    "✦ MySql ★",
    "✦ LEARN ☆"
  ];
  
  // Triple-duplicate for seamless looping animation
  const repeatedItems = [...items, ...items, ...items];

  return (
    <div ref={marqueeRef} className={`neobrutal-marquee${isPaused ? ' is-paused' : ''}`}>
      <div className="marquee-content">
        {repeatedItems.map((text, i) => (
          <span key={i} className="marquee-item">{text}</span>
        ))}
      </div>
    </div>
  );
}
