import { useRef, useEffect, useState, useCallback } from "react";
import "./css/projectContainer.css";
import { projects as allProjects } from "../data/portfolioConfig";

export default function ProjectSlider() {
    const scrollRef = useRef(null);
    const projectsPath = "/home/ndyar/projects";
    const [activeFolder, setActiveFolder] = useState("all");
    const [pathInput, setPathInput] = useState(projectsPath);
    const [pathError, setPathError] = useState("");
    const [lightboxProject, setLightboxProject] = useState(null);

    const directoryChildren = {
        "/": [{ name: "home", path: "/home" }],
        "/home": [{ name: "ndyar", path: "/home/ndyar" }],
        "/home/ndyar": [{ name: "projects", path: "/home/ndyar/projects" }],
        "/home/ndyar/projects": [
            { name: "app-web-game", path: "/home/ndyar/projects/app-web-game", category: "app-web-game" },
            { name: "video-editing", path: "/home/ndyar/projects/video-editing", category: "video-editing" },
        ],
    };

    const categoryPaths = {
        "app-web-game": "/home/ndyar/projects/app-web-game",
        "video-editing": "/home/ndyar/projects/video-editing",
    };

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
    };

    const currentPath = normalizePath(pathInput);

    // Filter projek berdasarkan folder navigasi kiri
    const projects = activeFolder === "all" 
        ? allProjects 
        : allProjects.filter(p => p.category === activeFolder);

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
                        <li
                            className={`sidebar-item ${activeFolder === "app-web-game" ? "active" : ""}`}
                            onClick={() => navigateToFolder("app-web-game")}
                        >
                            <span className="sidebar-text">
                                App/Web/Game ({allProjects.filter((project) => project.category === "app-web-game").length})
                            </span>
                        </li>
                        <li
                            className={`sidebar-item ${activeFolder === "video-editing" ? "active" : ""}`}
                            onClick={() => navigateToFolder("video-editing")}
                        >
                            <span className="sidebar-text">
                                Video Editing ({allProjects.filter((project) => project.category === "video-editing").length})
                            </span>
                        </li>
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
                            ) : projects.length ? projects.map((project, idx) => (
                                <div
                                    className="project-item"
                                    key={idx}
                                    onClick={() => setLightboxProject(project)}
                                >
                                    {project.type === "image" ? (
                                        <img src={project.src} alt={`project-${idx}`} />
                                    ) : (
                                        <VideoCard
                                            src={project.src}
                                            thumbnail={project.thumbnail}
                                        />
                                    )}

                                    <div className="project-overlay">
                                        <h3>{project.name}</h3>
                                        <p>{project.date}</p>
                                        <p>{project.purpose}</p>
                                    </div>
                                </div>
                            )) : (
                                <div className="project-directory-empty">Folder ini belum memiliki project.</div>
                            )}
                        </div>

                        {/* Folder Status Bar */}
                        <div className="slider-status-bar">
                            <span>
                                {pathError
                                    ? "folder tidak ditemukan"
                                    : directoryChildren[currentPath] && currentPath !== projectsPath
                                        ? `${directoryChildren[currentPath].length} folder`
                                        : `${projects.length} project`}
                            </span>
                            <span>System: 100% Coded</span>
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

    // Tutup dengan tombol ESC
    const handleKeyDown = useCallback((e) => {
        if (e.key === "Escape") onClose();
    }, [onClose]);

    useEffect(() => {
        document.addEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "hidden"; // Cegah scroll halaman di belakang

        // Auto-play video jika tipe video
        if (project.type === "video" && videoRef.current) {
            videoRef.current.play().catch(() => {});
        }

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "";
        };
    }, [handleKeyDown, project.type]);

    // Klik di backdrop (area gelap) untuk menutup
    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div className="lightbox-backdrop" onClick={handleBackdropClick}>
            <div className="lightbox-window">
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
                <div className="lightbox-content">
                    {project.type === "image" ? (
                        <img 
                            src={project.src} 
                            alt={project.name} 
                            className="lightbox-media"
                        />
                    ) : (
                        <video 
                            ref={videoRef}
                            src={project.src} 
                            poster={project.thumbnail}
                            controls
                            autoPlay
                            className="lightbox-media"
                        />
                    )}
                </div>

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
            <video ref={videoRef} src={src} poster={thumbnail} muted loop playsInline className="video-element" />
        </div>
    );
}

