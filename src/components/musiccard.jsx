// MusicCard.jsx
import { useRef, useState, useEffect } from 'react';
import './css/musiccard.css';
//cover
import Abcover from '@cover/CoverAB.jpg';
import ThgCvr from '@cover/The Night Still Young.jpeg';
import WithEaseCvr from '@cover/with ease.jpeg';
import BadboyCvr from '@cover/Bad boy.jpeg';
//mp3
import Multo from '@mp3/Multo.mp3';
import Ab from '@mp3/AboutYou.mp3';
import Thngt from '@mp3/The Night Still Young.mp3';
import WithEase from '@mp3/With ease.mp3';
import Badboy from '@mp3/Bad boy.mp3';



const playlist = [
    {
        title: 'Multo',
        artist: 'Cup Of Joe',
        cover: 'https://i.scdn.co/image/ab67616d0000b273394048503e3be0e65e962638',
        src: Multo,
    },
    {
        title: 'About You',
        artist: 'The 1975',
        cover: Abcover,
        src: Ab,
    },
    {
        title: 'The Night Still Young',
        artist: 'Nicki Minaj',
        cover: ThgCvr,
        src: Thngt,
    },
    {
        title: 'With Ease',
        artist: 'Joon',
        cover: WithEaseCvr,
        src: WithEase,
    },
    {
        title: 'Bad Boy',
        artist: 'Marwa Loud',
        cover: BadboyCvr,
        src: Badboy,
    }
];

export default function MusicCard() {
    const clamp = (v) => Math.min(Math.max(v, 0), 100);
    const audioRef = useRef(null);
    const barRef = useRef(null);
    const wasPlayingRef = useRef(false);
    const draggingRef = useRef(false);
    const seekPercentRef = useRef(0);
    const pendingSeekPercentRef = useRef(null);
    const isSeekPendingRef = useRef(false);
    const [index, setIndex] = useState(() =>
        Math.floor(Math.random() * playlist.length)
    );
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isShuffle, setIsShuffle] = useState(false);
    const [isRepeat, setIsRepeat] = useState(false);
    const lastLoadedIndexRef = useRef(index);

    // Mobile floating states
    const [isOpen, setIsOpen] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const dragStart = useRef({ x: 0, y: 0 });
    const pointerStart = useRef({ x: 0, y: 0 });
    const isDragging = useRef(false);

    const current = playlist[index];

    useEffect(() => {
        if (!isOpen) return undefined;
        document.body.classList.add('modal-open');
        return () => document.body.classList.remove('modal-open');
    }, [isOpen]);

    const getSeekPercentByClientX = (clientX) => {
        const bar = barRef.current;
        if (!bar) return null;

        const rect = bar.getBoundingClientRect();
        if (!rect.width) return null;
        return clamp(((clientX - rect.left) / rect.width) * 100);
    };

    const updateSeekPreview = (clientX) => {
        const percent = getSeekPercentByClientX(clientX);
        if (percent === null) return;

        seekPercentRef.current = percent;
        setProgress(percent);
    };

    const seekToPercent = (percent) => {
        const audio = audioRef.current;
        if (!audio) return;

        if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
            pendingSeekPercentRef.current = percent;
            if (audio.readyState === 0) {
                audio.preload = 'metadata';
                audio.load();
            }
            return;
        }

        const targetTime = (percent / 100) * audio.duration;
        pendingSeekPercentRef.current = null;
        if (Math.abs(audio.currentTime - targetTime) < 0.05) {
            isSeekPendingRef.current = false;
            setProgress((audio.currentTime / audio.duration) * 100);
            return;
        }

        isSeekPendingRef.current = true;
        try {
            audio.currentTime = targetTime;
        } catch {
            isSeekPendingRef.current = false;
            setProgress((audio.currentTime / audio.duration) * 100);
        }
    };

    const finishSeek = (clientX) => {
        if (typeof clientX === 'number') updateSeekPreview(clientX);

        seekToPercent(seekPercentRef.current);
        draggingRef.current = false;
    };

    const handleLoadedMetadata = () => {
        if (pendingSeekPercentRef.current !== null) {
            seekToPercent(pendingSeekPercentRef.current);
        }
    };

    const handleSeeked = () => {
        const audio = audioRef.current;
        isSeekPendingRef.current = false;
        pendingSeekPercentRef.current = null;
        if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
            setProgress((audio.currentTime / audio.duration) * 100);
        }
    };

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        if (lastLoadedIndexRef.current === index) return;
        lastLoadedIndexRef.current = index;

        pendingSeekPercentRef.current = null;
        isSeekPendingRef.current = false;
        audio.load();

        if (wasPlayingRef.current) {
            audio.play().catch(() => setPlaying(false));
        }
    }, [index]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        if (playing) {
            audio.play().catch(() => { });
        } else {
            audio.pause();
        }
    }, [playing]);

    const togglePlay = async () => {
        const audio = audioRef.current;
        if (!audio) return;

        if (audio.paused) {
            try {
                await audio.play();
                setPlaying(true);
            } catch {
                setPlaying(false);
            }
        } else {
            audio.pause();
            setPlaying(false);
        }
    };

    const next = () => {
        wasPlayingRef.current = playing;

        if (isShuffle) {
            let nextIndex = Math.floor(Math.random() * playlist.length);
            if (playlist.length > 1) {
                while (nextIndex === index) {
                    nextIndex = Math.floor(Math.random() * playlist.length);
                }
            }
            setIndex(nextIndex);
        } else {
            setIndex((i) => (i + 1) % playlist.length);
        }
    };

    const prev = () => {
        wasPlayingRef.current = playing;

        if (isShuffle) {
            let prevIndex = Math.floor(Math.random() * playlist.length);
            if (playlist.length > 1) {
                while (prevIndex === index) {
                    prevIndex = Math.floor(Math.random() * playlist.length);
                }
            }
            setIndex(prevIndex);
        } else {
            setIndex((i) => (i - 1 + playlist.length) % playlist.length);
        }
    };

    const handleEnded = () => {
        if (isRepeat) {
            const audio = audioRef.current;
            if (audio) {
                audio.currentTime = 0;
                audio.play().catch(() => { });
            }
        } else {
            next();
        }
    };

    useEffect(() => {
        if (!playing) return undefined;
        const updateProgress = () => {
            const audio = audioRef.current;
            if (
                !draggingRef.current &&
                !isSeekPendingRef.current &&
                pendingSeekPercentRef.current === null &&
                audio &&
                audio.duration
            ) {
                const nextProgress = (audio.currentTime / audio.duration) * 100;
                setProgress((prev) => (Math.abs(prev - nextProgress) < 0.02 ? prev : nextProgress));
            }
        };

        // 4 updates per second is plenty for a progress bar and avoids
        // re-rendering the card on every animation frame.
        updateProgress();
        const timer = window.setInterval(updateProgress, 250);
        return () => window.clearInterval(timer);
    }, [playing]);

    // Pointer-events Drag Logic (mobile & desktop friendly)
    const handlePointerDown = (e) => {
        dragStart.current = { x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y };
        pointerStart.current = { x: e.clientX, y: e.clientY };
        isDragging.current = false;

        const handlePointerMove = (moveEvent) => {
            const dx = moveEvent.clientX - pointerStart.current.x;
            const dy = moveEvent.clientY - pointerStart.current.y;

            // 5px drag threshold to distinguish tap from drag
            if (Math.hypot(dx, dy) > 5) {
                isDragging.current = true;
            }

            if (isDragging.current) {
                const newX = moveEvent.clientX - dragStart.current.x;
                const newY = moveEvent.clientY - dragStart.current.y;
                setDragOffset({ x: newX, y: newY });
            }
        };

        const handlePointerUp = () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
    };

    const handleTriggerClick = (e) => {
        if (isDragging.current) {
            e.preventDefault();
            return;
        }
        setIsOpen(!isOpen);
    };

    return (
        <>
            {/* 1. Main Music Card */}
            <div className={`music-card ${isOpen ? 'modal-open' : ''}`}>
                <button className="close-modal-btn" onClick={() => setIsOpen(false)} title="Close player">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                    </svg>
                </button>

                <div className="music-cover">
                    <img src={current.cover} alt={current.title} loading="lazy" decoding="async" />
                </div>

                <div className="music-info">
                    <h4>{current.title}</h4>
                    <span>{current.artist}</span>
                </div>

                <div
                    className="progress-bar"
                    ref={barRef}
                    onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        draggingRef.current = true;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        updateSeekPreview(e.clientX);
                    }}
                    onPointerMove={(e) => {
                        if (draggingRef.current) updateSeekPreview(e.clientX);
                    }}
                    onPointerUp={(e) => finishSeek(e.clientX)}
                    onPointerCancel={() => finishSeek()}
                >
                    <div className="progress" style={{ width: `${progress}%` }}>
                        <span className="dot" />
                    </div>
                </div>

                <div className="music-controls">
                    <button
                        className={`control-btn shuffle-btn ${isShuffle ? 'active' : ''}`}
                        onClick={() => setIsShuffle(!isShuffle)}
                        title="Shuffle"
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.38 10.17l-1.41 1.41 3.5 3.51L20 17v-5.5h-5.5l2.04 2.04-3.66 3.63z" />
                        </svg>
                    </button>
                    <button className="control-btn" onClick={prev} title="Previous">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 19h2V5H6v14zm3.5-7L18 5v14l-8.5-7z" />
                        </svg>
                    </button>
                    <button className={`play-btn ${playing ? 'playing' : ''}`} onClick={togglePlay} title={playing ? 'Pause' : 'Play'}>
                        {playing ? (
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                        )}
                    </button>
                    <button className="control-btn" onClick={next} title="Next">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 5v14l8.5-7L6 5zm10 0v14h2V5h-2z" />
                        </svg>
                    </button>
                    <button
                        className={`control-btn repeat-btn ${isRepeat ? 'active' : ''}`}
                        onClick={() => setIsRepeat(!isRepeat)}
                        title="Repeat"
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                        </svg>
                    </button>
                </div>

                <p className="music-attribution">
                    Music and cover art © their respective rights holders. Displayed for portfolio purposes.
                </p>

                <audio
                    ref={audioRef}
                    src={current.src}
                    preload="none"
                    onLoadStart={() => setProgress(0)}
                    onLoadedMetadata={handleLoadedMetadata}
                    onDurationChange={handleLoadedMetadata}
                    onSeeked={handleSeeked}
                    onEnded={handleEnded}
                />
            </div>

            {/* 2. Floating Action Button Trigger (Mobile Only) */}
            <div
                className={`floating-music-trigger ${playing ? 'playing' : ''}`}
                style={{
                    transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)`
                }}
                onPointerDown={handlePointerDown}
                onClick={handleTriggerClick}
            >
                <div className="vinyl-disk">
                    <img src={current.cover} alt="Vinyl Cover" loading="lazy" decoding="async" />
                    <div className="vinyl-center" />
                </div>
                <div className="music-note-icon">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                    </svg>
                </div>
            </div>

            {/* 3. Modal Backdrop for Mobile */}
            {isOpen && <div className="music-modal-backdrop" onClick={() => setIsOpen(false)} />}
        </>
    );
}
