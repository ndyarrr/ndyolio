import { useRef, useEffect, useLayoutEffect, useState, useCallback, useMemo } from "react";
import "./css/projectContainer.css";
import { projects as allProjects } from "../data/portfolioConfig";

function renderInlineLabel(text) {
    const colonIdx = text.indexOf(":");
    if (colonIdx > 0 && colonIdx <= 48) {
        return (
            <>
                <strong>{text.slice(0, colonIdx + 1)}</strong>
                {text.slice(colonIdx + 1)}
            </>
        );
    }
    return text;
}

function renderDescriptionBlocks(text) {
    const lines = text.split(/\r?\n/);
    const blocks = [];
    let listItems = [];

    const flushList = (keyPrefix) => {
        if (!listItems.length) return;
        blocks.push(
            <ul className="lightbox-desc-list" key={`${keyPrefix}-list`}>
                {listItems.map((item, idx) => (
                    <li key={idx}>
                        <span>{renderInlineLabel(item.text)}</span>
                        {item.subItems.length > 0 && (
                            <ul className="lightbox-desc-sublist">
                                {item.subItems.map((sub, subIdx) => (
                                    <li key={subIdx}>{renderInlineLabel(sub)}</li>
                                ))}
                            </ul>
                        )}
                    </li>
                ))}
            </ul>
        );
        listItems = [];
    };

    lines.forEach((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
            flushList(`empty-${idx}`);
            return;
        }

        if (/^•\s+/.test(trimmed)) {
            const subText = trimmed.replace(/^•\s+/, "");
            if (listItems.length > 0) {
                listItems[listItems.length - 1].subItems.push(subText);
            } else {
                listItems.push({ text: subText, subItems: [] });
            }
            return;
        }

        if (/^-\s+/.test(trimmed)) {
            listItems.push({ text: trimmed.replace(/^-\s+/, ""), subItems: [] });
            return;
        }

        flushList(`line-${idx}`);

        if (/^[A-Za-z0-9][^.:!?]{1,40}:$/.test(trimmed)) {
            blocks.push(
                <h5 className="lightbox-desc-heading" key={`h-${idx}`}>
                    {trimmed}
                </h5>
            );
            return;
        }

        blocks.push(
            <p className="lightbox-desc-paragraph" key={`p-${idx}`}>
                {trimmed}
            </p>
        );
    });

    flushList("end");
    return blocks;
}

function getProjectImages(project) {
    if (!project || project.type !== "image") return [];
    if (Array.isArray(project.images) && project.images.length > 0) {
        return project.images.filter(Boolean);
    }
    if (Array.isArray(project.src)) {
        return project.src.filter(Boolean);
    }
    return project.src ? [project.src] : [];
}

const CATEGORY_LABELS = {
    "app-web-game": "App/Web/Game",
};

function formatCategoryLabel(category) {
    if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
    return category
        .split(/[-_]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export default function ProjectSlider() {
    const scrollRef = useRef(null);
    const projectsPath = "/home/ndyar/projects";
    const [activeFolder, setActiveFolder] = useState("all");
    const [pathInput, setPathInput] = useState(projectsPath);
    const [pathError, setPathError] = useState("");
    const [lightboxProject, setLightboxProject] = useState(null);
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
    );
    const [mobilePage, setMobilePage] = useState(1);
    const MOBILE_PAGE_SIZE = 5;

    useEffect(() => {
        if (typeof window === "undefined") return;
        const mediaQuery = window.matchMedia("(max-width: 768px)");
        const handleChange = (event) => setIsMobile(event.matches);
        mediaQuery.addEventListener("change", handleChange);
        return () => mediaQuery.removeEventListener("change", handleChange);
    }, []);

    const categories = Array.from(
        new Set(allProjects.map((project) => project.category).filter(Boolean))
    );

    const directoryChildren = {
        "/": [{ name: "home", path: "/home" }],
        "/home": [{ name: "ndyar", path: "/home/ndyar" }],
        "/home/ndyar": [{ name: "projects", path: projectsPath }],
        [projectsPath]: categories.map((category) => ({
            name: category,
            path: `${projectsPath}/${category}`,
            category,
        })),
    };

    const categoryPaths = Object.fromEntries(
        categories.map((category) => [category, `${projectsPath}/${category}`])
    );

    const normalizePath = (path) => {
        const normalized = path.trim().replace(/\\/g, "/");
        return normalized === "/" ? "/" : normalized.replace(/\/+$/, "");
    };

    const isKnownPath = (path) => (
        path in directoryChildren || Object.values(categoryPaths).includes(path)
    );

    const navigateToPath = (path) => {
        const matchingCategory = Object.entries(categoryPaths).find(([, categoryPath]) => categoryPath === path);
        setActiveFolder(matchingCategory ? matchingCategory[0] : "all");
        setPathInput(path);
        setPathError("");
        setMobilePage(1);
    };

    const navigateToFolder = (folder) => {
        navigateToPath(folder === "all" ? "/home/ndyar/projects" : categoryPaths[folder]);
    };

    const handlePathSubmit = (event) => {
        event.preventDefault();
        const normalizedPath = normalizePath(pathInput);

        if (!isKnownPath(normalizedPath)) {
            setActiveFolder(null);
            setPathError("No such file or directory");
            return;
        }

        navigateToPath(normalizedPath);
    };

    const navigateToParent = () => {
        const currentPath = normalizePath(pathInput);
        if (currentPath === "/" || !isKnownPath(currentPath)) return;
        const parentPath = currentPath.substring(0, currentPath.lastIndexOf("/")) || "/";
        navigateToPath(parentPath);
    };

    const handlePathChange = (event) => {
        const nextPath = event.target.value;
        const normalizedPath = normalizePath(nextPath);
        setPathInput(nextPath);

        if (!isKnownPath(normalizedPath)) {
            setActiveFolder(null);
            setPathError("No such file or directory");
            return;
        }

        const matchingCategory = Object.entries(categoryPaths).find(([, categoryPath]) => categoryPath === normalizedPath);
        setActiveFolder(matchingCategory ? matchingCategory[0] : "all");
        setPathError("");
        setMobilePage(1);
    };

    const currentPath = normalizePath(pathInput);

    // Filter projek berdasarkan folder navigasi kiri
    const projects = activeFolder === "all" 
        ? allProjects 
        : allProjects.filter(p => p.category === activeFolder);

    const totalMobilePages = Math.max(1, Math.ceil(projects.length / MOBILE_PAGE_SIZE));
    const safeMobilePage = Math.min(mobilePage, totalMobilePages);
    const isShowingDirectoryFolders = Boolean(directoryChildren[currentPath] && currentPath !== projectsPath);
    const visibleProjects = isMobile
        ? projects.slice((safeMobilePage - 1) * MOBILE_PAGE_SIZE, safeMobilePage * MOBILE_PAGE_SIZE)
        : projects;

    // Saat filter di mobile membuat daftar project lebih pendek, pastikan sisa
    // tinggi halaman dari daftar sebelumnya tidak meninggalkan area kosong.
    useLayoutEffect(() => {
        if (typeof window === "undefined") return;
        const maxScroll = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight,
        );
        if (window.scrollY <= maxScroll) return;
        const root = document.documentElement;
        const previousBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        window.scrollTo(0, maxScroll);
        root.style.scrollBehavior = previousBehavior;
    }, [activeFolder, pathInput, isMobile, visibleProjects.length]);

    useEffect(() => {
        const slider = scrollRef.current;
        if (!slider) return;

        const handleWheel = (e) => {
            if (!e.shiftKey) return;
            e.preventDefault();
            slider.scrollBy({ left: e.deltaY, behavior: "smooth" });
        };

        slider.addEventListener("wheel", handleWheel, { passive: false });

        return () => {
            slider.removeEventListener("wheel", handleWheel);
        };
    }, [activeFolder]);

    return (
        <section className="project-section">
            {/* Judul & Tag Header */}
            <div className="project-header" style={{ position: 'relative' }}>
                <span className="project-tag">Explorer</span>
                <h2 className="project-title">Project</h2>
                <span className="scroll-hint">SHIFT + SCROLL</span>
            </div>

            {/* Path Navigation Bar */}
            <form className="project-path-bar" onSubmit={handlePathSubmit}>
                <button
                    className="path-nav-btn"
                    type="button"
                    onClick={navigateToParent}
                    disabled={currentPath === "/" || !isKnownPath(currentPath)}
                    title="Kembali ke folder induk"
                >
                ←
                </button>
                <svg className="project-path-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3.25 7A2.25 2.25 0 0 1 5.5 4.75h4.25L12 7h6.5A2.25 2.25 0 0 1 20.75 9.25v8A2.25 2.25 0 0 1 18.5 19.5h-13a2.25 2.25 0 0 1-2.25-2.25z" />
                    <path d="M3.5 9.5h17" />
                </svg>
                <input
                    className="project-path"
                    type="text"
                    value={pathInput}
                    onChange={handlePathChange}
                    aria-label="Path folder project"
                    autoComplete="off"
                    spellCheck="false"
                />
                <button className="path-go-btn" type="submit">Go</button>
            </form>

            {/* Window Explorer Layout */}
            <div className="project-window">
                {/* Left Navigation Pane (Sidebar) */}
                <div className="project-sidebar">
                    <div className="sidebar-title">Navigasi</div>
                    <ul className="sidebar-list">
                        <li
                            className={`sidebar-item ${activeFolder === "all" ? "active" : ""}`}
                            onClick={() => navigateToFolder("all")}
                        >
                            <span className="sidebar-text">Semua Project ({allProjects.length})</span>
                        </li>
                        {categories.map((category) => (
                            <li
                                key={category}
                                className={`sidebar-item ${activeFolder === category ? "active" : ""}`}
                                onClick={() => navigateToFolder(category)}
                            >
                                <span className="sidebar-text">
                                    {formatCategoryLabel(category)} ({allProjects.filter((project) => project.category === category).length})
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Right Folder Slider Track */}
                <div className="project-slider-content">
                    <div className="project-slider">
                        <div className="project-track" ref={scrollRef}>
                            {pathError ? (
                                <div className="project-path-error" role="alert">
                                    <span>{pathError}</span>
                                </div>
                            ) : directoryChildren[currentPath] && currentPath !== projectsPath ? (
                                directoryChildren[currentPath].map((folder) => (
                                    <button
                                        className="project-folder-card"
                                        key={folder.path}
                                        type="button"
                                        onClick={() => navigateToPath(folder.path)}
                                    >
                                        <svg className="project-folder-icon" viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M3.25 7A2.25 2.25 0 0 1 5.5 4.75h4.25L12 7h6.5A2.25 2.25 0 0 1 20.75 9.25v8A2.25 2.25 0 0 1 18.5 19.5h-13a2.25 2.25 0 0 1-2.25-2.25z" />
                                            <path d="M3.5 9.5h17" />
                                        </svg>
                                        <span className="project-folder-name">{folder.name}</span>
                                        {folder.category && (
                                            <span className="project-folder-meta">
                                                {allProjects.filter((project) => project.category === folder.category).length} project
                                            </span>
                                        )}
                                    </button>
                                ))
                            ) : visibleProjects.length ? visibleProjects.map((project, idx) => {
                                const projectImages = getProjectImages(project);
                                const coverSrc = project.thumbnail || projectImages[0] || project.src;
                                return (
                                <div
                                    className="project-item"
                                    key={idx}
                                    onClick={() => setLightboxProject(project)}
                                >
                                    {project.type === "image" ? (
                                        projectImages.length > 1 ? (
                                            <MultiImageCard images={projectImages} name={project.name} />
                                        ) : (
                                            <img src={coverSrc} alt={`project-${idx}`} loading="lazy" decoding="async" />
                                        )
                                    ) : (
                                        <VideoCard
                                            src={project.src}
                                            thumbnail={project.thumbnail}
                                        />
                                    )}

                                    {projectImages.length > 1 && (
                                        <span className="project-multi-badge" aria-label={`${projectImages.length} foto`}>
                                            {projectImages.length} FOTO
                                        </span>
                                    )}

                                    <div className="project-overlay">
                                        <h3>{project.name}</h3>
                                        <p>{project.date}</p>
                                        <p>{project.purpose}</p>
                                    </div>
                                </div>
                                );
                            }) : (
                                <div className="project-directory-empty">Folder ini belum memiliki project.</div>
                            )}
                        </div>
                        {/* Mobile Pagination */}
                        {isMobile && !pathError && !isShowingDirectoryFolders && projects.length > MOBILE_PAGE_SIZE && (
                            <div className="project-pagination">
                                <button
                                    type="button"
                                    className="project-page-btn"
                                    onClick={() => setMobilePage((prev) => Math.max(1, prev - 1))}
                                    disabled={safeMobilePage <= 1}
                                >
                                    ‹ Prev
                                </button>
                                <span className="project-page-info">
                                    {safeMobilePage} / {totalMobilePages}
                                </span>
                                <button
                                    type="button"
                                    className="project-page-btn"
                                    onClick={() => setMobilePage((prev) => Math.min(totalMobilePages, prev + 1))}
                                    disabled={safeMobilePage >= totalMobilePages}
                                >
                                    Next ›
                                </button>
                            </div>
                        )}


                        {/* Folder Status Bar */}
                        <div className="slider-status-bar">
                            <span>
                                {pathError
                                    ? "folder tidak ditemukan"
                                    : directoryChildren[currentPath] && currentPath !== projectsPath
                                        ? `${directoryChildren[currentPath].length} folder`
                                        : `${projects.length} project`}
                            </span>
                            <span>11100000</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Lightbox Popup */}
            {lightboxProject && (
                <ProjectLightbox 
                    project={lightboxProject} 
                    onClose={() => setLightboxProject(null)} 
                />
            )}
        </section>
    );
}

/* ========================================
   Lightbox Popup Component
   ======================================== */
function ProjectLightbox({ project, onClose }) {
    const videoRef = useRef(null);
    const touchStartRef = useRef(null);
    const touchAxisRef = useRef(null);
    const mediaSlides = project.type === "image"
        ? getProjectImages(project).map((src) => ({ kind: "image", src }))
        : [{ kind: "video", src: project.src, thumbnail: project.thumbnail }];
    const descriptionText = typeof project.description === "string" ? project.description.trim() : "";
    const hasDescription = descriptionText.length > 0;
    const descriptionBlocks = useMemo(
        () => (hasDescription ? renderDescriptionBlocks(descriptionText) : null),
        [hasDescription, descriptionText]
    );
    const slides = hasDescription
        ? [...mediaSlides, { kind: "description", text: descriptionText }]
        : mediaSlides;
    const hasMultipleSlides = slides.length > 1;
    const [currentIndex, setCurrentIndex] = useState(0);
    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const goPrev = useCallback(() => {
        if (slides.length <= 1) return;
        setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
    }, [slides.length]);

    const goNext = useCallback(() => {
        if (slides.length <= 1) return;
        setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, [slides.length]);

    // Tutup dengan tombol ESC & navigasi slide dengan panah kiri/kanan
    const handleKeyDown = useCallback((e) => {
        if (e.key === "Escape") onClose();
        if (!hasMultipleSlides) return;
        if (e.key === "ArrowLeft") goPrev();
        if (e.key === "ArrowRight") goNext();
    }, [onClose, hasMultipleSlides, goPrev, goNext]);

    useEffect(() => {
        document.addEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "hidden"; // Cegah scroll halaman di belakang
        document.documentElement.style.overflow = "hidden";
        document.body.classList.add("lightbox-open");

        // Auto-play video jika tipe video
        if (project.type === "video" && videoRef.current) {
            videoRef.current.play().catch(() => {});
        }

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "";
            document.documentElement.style.overflow = "";
            document.body.classList.remove("lightbox-open");
        };
    }, [handleKeyDown, project.type]);

    const handleTouchStart = (e) => {
        if (!hasMultipleSlides) return;
        touchStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
        };
        touchAxisRef.current = null;
    };

    const handleTouchMove = (e) => {
        if (!hasMultipleSlides || !touchStartRef.current) return;
        const deltaX = e.touches[0].clientX - touchStartRef.current.x;
        const deltaY = e.touches[0].clientY - touchStartRef.current.y;

        if (!touchAxisRef.current) {
            if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
            if (Math.abs(deltaY) >= Math.abs(deltaX)) {
                touchAxisRef.current = "y";
                return;
            }
            touchAxisRef.current = "x";
            setIsDragging(true);
        }

        if (touchAxisRef.current === "x") {
            setDragOffset(deltaX);
        }
    };

    const handleTouchEnd = (e) => {
        if (!hasMultipleSlides || !touchStartRef.current) return;
        const deltaX = e.changedTouches[0].clientX - touchStartRef.current.x;
        const wasHorizontal = touchAxisRef.current === "x";
        touchStartRef.current = null;
        touchAxisRef.current = null;
        if (!wasHorizontal) return;
        setIsDragging(false);
        setDragOffset(0);
        if (deltaX > 45) goPrev();
        else if (deltaX < -45) goNext();
    };

    // Klik di backdrop (area gelap) untuk menutup
    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    const isOnDescriptionSlide = slides[currentIndex]?.kind === "description";

    return (
        <div className="lightbox-backdrop" onClick={handleBackdropClick}>
            <div className={`lightbox-window${isOnDescriptionSlide ? " is-description-active" : ""}`}>
                {/* Retro Window Title Bar */}
                <div className="lightbox-titlebar">
                    <div className="lightbox-dots">
                        <span className="lb-dot red" onClick={onClose}></span>
                        <span className="lb-dot yellow"></span>
                        <span className="lb-dot green"></span>
                    </div>
                    <span className="lightbox-title">
                        {project.name} — {project.type === "video" ? "media_player.exe" : "image_viewer.exe"}
                    </span>
                    <button className="lightbox-close-btn" onClick={onClose} title="Tutup (ESC)">✕</button>
                </div>

                {/* Media Content */}
                <div
                    className="lightbox-content"
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    {hasMultipleSlides ? (
                        <>
                            {slides[0].kind === "image" ? (
                                <img
                                    src={slides[0].src}
                                    alt=""
                                    aria-hidden="true"
                                    className="lightbox-media lightbox-sizer"
                                />
                            ) : (
                                <video
                                    src={slides[0].src}
                                    poster={slides[0].thumbnail}
                                    aria-hidden="true"
                                    className="lightbox-media lightbox-sizer"
                                />
                            )}
                            <div className="lightbox-slider-viewport">
                                <div
                                    className={`lightbox-slider-track ${isDragging ? "dragging" : ""}`}
                                    style={{
                                        transform: `translate3d(calc(-${currentIndex * 100}% + ${dragOffset}px), 0, 0)`,
                                    }}
                                >
                                    {slides.map((slide, idx) => (
                                        <div className="lightbox-slide" key={idx}>
                                            {slide.kind === "image" ? (
                                                <img
                                                    src={slide.src}
                                                    alt={`${project.name} (${idx + 1}/${slides.length})`}
                                                    className="lightbox-media"
                                                    draggable={false}
                                                />
                                            ) : slide.kind === "video" ? (
                                                <video
                                                    ref={videoRef}
                                                    src={slide.src}
                                                    poster={slide.thumbnail}
                                                    controls
                                                    autoPlay
                                                    className="lightbox-media"
                                                />
                                            ) : (
                                                <div className="lightbox-description-slide">
                                                    <div className="lightbox-description-body">
                                                        <h4 className="lightbox-description-title">{project.name}</h4>
                                                        {descriptionBlocks}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    ) : slides[0].kind === "image" ? (
                        <img
                            src={slides[0].src}
                            alt={project.name}
                            className="lightbox-media"
                        />
                    ) : (
                        <video
                            ref={videoRef}
                            src={slides[0].src}
                            poster={slides[0].thumbnail}
                            controls
                            autoPlay
                            className="lightbox-media"
                        />
                    )}
                </div>

                {/* Slider Indicator Bar */}
                {hasMultipleSlides && (
                    <div className="lightbox-slider-bar">
                        <div className="lightbox-slider-controls">
                            <button
                                type="button"
                                className="lightbox-nav-btn prev"
                                onClick={goPrev}
                                aria-label="Foto sebelumnya"
                                title="Sebelumnya (←)"
                            >
                                ‹
                            </button>
                            <div className="lightbox-slide-dots" role="tablist" aria-label="Pilih foto">
                                {slides.map((_, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        role="tab"
                                        aria-selected={idx === currentIndex}
                                        aria-label={`Foto ${idx + 1} dari ${slides.length}`}
                                        className={`lightbox-slide-dot ${idx === currentIndex ? "active" : ""}`}
                                        onClick={() => setCurrentIndex(idx)}
                                    />
                                ))}
                            </div>
                            <button
                                type="button"
                                className="lightbox-nav-btn next"
                                onClick={goNext}
                                aria-label="Foto berikutnya"
                                title="Berikutnya (→)"
                            >
                                ›
                            </button>
                        </div>
                        <span className="lightbox-slide-counter">
                            {currentIndex + 1} / {slides.length}
                        </span>
                    </div>
                )}

                {/* Info Footer */}
                <div className="lightbox-footer">
                    <span>{project.name}</span>
                    <span>{project.date} — {project.purpose}</span>
                </div>
            </div>
        </div>
    );
}

/* ========================================
   Multi-Image Card (Auto Slide Preview)
   ======================================== */
function MultiImageCard({ images, name }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const cardRef = useRef(null);

    useEffect(() => {
        const node = cardRef.current;
        if (!node || typeof IntersectionObserver === 'undefined') return undefined;
        const observer = new IntersectionObserver(
            ([entry]) => setIsVisible(entry.isIntersecting),
            { threshold: 0.01 }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (isPaused || !isVisible || images.length <= 1) return undefined;
        const timer = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % images.length);
        }, 3000);
        return () => clearInterval(timer);
    }, [isPaused, isVisible, images.length]);

    return (
        <div
            ref={cardRef}
            className="multi-image-card"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            <div
                className="multi-image-track"
                style={{ transform: `translate3d(-${currentIndex * 100}%, 0, 0)` }}
            >
                {images.map((src, idx) => (
                    <div className="multi-image-slide" key={idx}>
                        <img
                            src={src}
                            alt={`${name} (${idx + 1}/${images.length})`}
                            loading="lazy"
                            decoding="async"
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ========================================
   Video Card (Hover Preview)
   ======================================== */
function VideoCard({ src, thumbnail }) {
    const videoRef = useRef(null);

    const handleMouseEnter = () => videoRef.current.play().catch(() => {});
    const handleMouseLeave = () => {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
    };

    return (
        <div className="video-card" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            <video ref={videoRef} src={src} poster={thumbnail} preload="metadata" muted loop playsInline className="video-element" />
        </div>
    );
}

