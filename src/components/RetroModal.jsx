import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import './css/modal.css';

export default function RetroModal({ isOpen, onClose, title, children, className = '' }) {
  // Lets the WebGL background know a dialog is covering the screen so it can
  // skip rendering frames behind the modal.
  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="retro-modal-overlay" onClick={onClose}>
      <div className={`retro-modal-window neobrutal-card ${className}`.trim()} onClick={(e) => e.stopPropagation()}>
        {/* Title Bar */}
        <div className="window-header">
          <div className="window-dots">
            <span className="dot red" onClick={onClose} title="Close window"></span>
            <span className="dot yellow"></span>
            <span className="dot green"></span>
          </div>
          <div className="window-title">{title}</div>
          <button className="window-close-x" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        {/* Body content */}
        <div className="window-body">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
