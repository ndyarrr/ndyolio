import { useEffect, useState } from "react";
import "./css/navbar.css";
import ThemeToggle from "./ThemeToggle";

export default function TopNav() {
  const [active, setActive] = useState("home");

  const scrollTo = (id) => {
    document.getElementById(id).scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll("section[id]"));
    let rafId = 0;

    const updateActiveSection = () => {
      rafId = 0;
      const middle = window.innerHeight / 2;

      let current = null;

      for (let i = 0; i < sections.length; i += 1) {
        const rect = sections[i].getBoundingClientRect();
        if (rect.top <= middle && rect.bottom >= middle) {
          current = sections[i].id;
        }
      }

      // fallback mentok bawah
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2
      ) {
        current = "contact";
      }

      if (current) {
        setActive((prev) => (prev === current ? prev : current));
      }
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    updateActiveSection(); // init

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);


  return (
    <div className="nav">
      <nav className="top-nav">
        {["home", "about", "project", "contact"].map((id) => (
          <span
            key={id}
            className={active === id ? "active" : ""}
            onClick={() => scrollTo(id)}
          >
            {id.toUpperCase()}
          </span>
        ))}
        <ThemeToggle />
      </nav>
    </div>
  );
}
