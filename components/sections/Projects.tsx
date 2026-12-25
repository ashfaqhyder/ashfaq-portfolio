"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { getPublishedProjects, type Project } from "@/services/projects";
import styles from "./Projects.module.css";

const ReflectionCarousel = dynamic(
  () =>
    import("@/components/ui/ReflectionCarousel").then(
      (module) => module.ReflectionCarousel,
    ),
  { ssr: false },
);
const sectionTitle = "Projects";
const placeholder = "/hyder-icon-logo.png";

function ProjectGallery({ projects }: { projects: Project[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const returning = useRef(false);
  const swipeStart = useRef<number | null>(null);
  const didSwipe = useRef(false);
  const titleButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const activate = useCallback((projectIndex: number) => {
    setSelected(projectIndex);
  }, []);
  useEffect(() => {
    if (selected !== null) closeButton.current?.focus({ preventScroll: true });
  }, [selected]);
  const close = async () => {
    if (returning.current) return;
    returning.current = true;
    const motion = closeButton.current?.getAnimations()[0];
    if (motion) {
      motion.reverse();
      await motion.finished.catch(() => {});
    }
    returning.current = false;
    setSelected(null);
    requestAnimationFrame(() =>
      titleButton.current?.focus({ preventScroll: true }),
    );
  };
  const focused = selected === null ? null : projects[selected];
  const [index, setIndex] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const [near, setNear] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const navigate = useRef<((key: string | number) => void) | null>(null);
  const fallback = useCallback(() => setUnavailable(true), []);
  const items = useMemo(
    () =>
      projects.map((project) => ({
        src: project.imageUrl || placeholder,
        alt: project.title,
      })),
    [projects],
  );
  const current = projects[index];
  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  const [startIndex, setStartIndex] = useState(0);
  const step = useCallback(
    (direction: number) => {
      if (navigate.current)
        navigate.current(direction > 0 ? "ArrowRight" : "ArrowLeft");
      else {
        const next = (index + direction + projects.length) % projects.length;
        setIndex(next);
        setStartIndex(next);
      }
    },
    [index, projects.length],
  );
  const [galleryReady, setGalleryReady] = useState(false);
  const lastStep = useRef(-Infinity);
  useEffect(() => {
    const node = stage.current;
    if (!node || projects.length < 2) return;
    function wheel(event: WheelEvent) {
      if (!event.shiftKey || event.ctrlKey || event.metaKey) return;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      if (performance.now() - lastStep.current < 220) return;
      lastStep.current = performance.now();
      step(Math.sign(delta));
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [projects.length, step]);
  const report = useCallback((front: number) => {
    setIndex(front);
    setGalleryReady(true);
  }, []);
  return (
    <>
      <div className={styles.composition}>
        <div className={styles.gallery} inert={focused !== null}>
          <div className={styles.stage} ref={stage}>
            {(!galleryReady || unavailable || projects.length === 1) && (
              <button
                type="button"
                className={styles.posterButton}
                aria-label={"Show details for " + current.title}
                onPointerDown={(event) => {
                  swipeStart.current = event.clientX;
                  didSwipe.current = false;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerUp={(event) => {
                  if (swipeStart.current === null) return;
                  const distance = event.clientX - swipeStart.current;
                  swipeStart.current = null;
                  if (Math.abs(distance) > 35 && projects.length > 1) {
                    didSwipe.current = true;
                    step(distance < 0 ? 1 : -1);
                  }
                }}
                onPointerCancel={() => { swipeStart.current = null; }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                    event.preventDefault();
                    step(event.key === "ArrowRight" ? 1 : -1);
                  }
                }}
                onClick={(event) => {
                  if (!didSwipe.current || event.detail === 0) activate(index);
                }}
              >
                <img
                  className={styles.poster}
                  src={items[index].src}
                  alt={current.title}
                  onError={(event) => {
                    if (event.currentTarget.getAttribute("src") !== placeholder)
                      event.currentTarget.src = placeholder;
                  }}
                />
              </button>
            )}
            {near && !unavailable && projects.length > 1 && (
              <ReflectionCarousel
                items={items}
                initialSlide={startIndex}
                onSelect={report}
                onActivate={activate}
                onUnavailable={fallback}
                navigation={navigate}
                theme="dark"
                backgroundColor="transparent"
                autoRotate={false}
                wheelRotation={false}
                lens={false}
                playVideos={false}
                ariaLabel="Featured projects"
              />
            )}
          </div>
          <div className={styles.caption}>
            <div className={styles.heading}>
              <h3>
                <button
                  type="button"
                  ref={titleButton}
                  aria-expanded={selected === index}
                  onClick={() => activate(index)}
                >
                  {current.title}
                </button>
              </h3>
              <div className={styles.tools}>
                <Link
                  className={styles.link}
                  href="/projects"
                  onNavigate={() =>
                    window.history.replaceState(
                      window.history.state,
                      "",
                      "#projects",
                    )
                  }
                >
                  All projects <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>
            <div aria-live="polite" aria-atomic="true" className="sr-only">
              {current.title}, project {index + 1} of {projects.length}
            </div>
          </div>
        </div>
        {focused && (
          <section
            className={styles.focus}
            aria-labelledby="focused-project-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                close();
              }
            }}
          >
            <div className={styles.details}>
              {focused.category && (
                <p className={styles.category}>{focused.category}</p>
              )}
              <h3 id="focused-project-title">{focused.title}</h3>
              {focused.description && (
                <p className={styles.description}>{focused.description}</p>
              )}
              {!!focused.technologies?.length && (
                <ul className={styles.tech} aria-label="Technologies">
                  {focused.technologies.map((tech, i) => (
                    <li key={i}>{tech}</li>
                  ))}
                </ul>
              )}
              {focused.githubUrl && (
                <a
                  className={styles.link}
                  href={focused.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on GitHub <ArrowUpRight size={16} />
                </a>
              )}
            </div>
            <button
              type="button"
              ref={closeButton}
              className={styles.focusPicture}
              aria-label={`Return ${focused.title} to the carousel`}
              onClick={close}
            >
              <img
                className={styles.focusImage}
                src={focused.imageUrl || placeholder}
                alt={focused.title}
                onError={(event) => {
                  if (event.currentTarget.getAttribute("src") !== placeholder)
                    event.currentTarget.src = placeholder;
                }}
              />
              <span className={styles.returnHint}>Select again to return</span>
            </button>
          </section>
        )}
      </div>
      {!focused && (
        <p className={styles.guide}>
          {projects.length > 1 && (
            <>
              <span className={styles.mouseHint}>
                Shift + scroll or drag to rotate.
              </span>
              <span className={styles.touchHint}>
                Swipe to rotate.
              </span>{" "}
            </>
          )}
          Select a project for details.
        </p>
      )}
    </>
  );
}
export default function Projects() {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [projects, setProjects] = useState<Project[] | null>(null);
  useEffect(() => {
    let active = true;
    getPublishedProjects()
      .then((data) => {
        if (active)
          setProjects(
            data
              .filter((p) => p.published && p.featured)
              .sort((a, b) => a.displayOrder - b.displayOrder),
          );
      })
      .catch(() => {
        if (active) setProjects([]);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const node = section.current;
    const pinned = panel.current;
    if (!node || !pinned || !projects) return;
    const travel = () => node.offsetHeight - pinned.offsetHeight;
    if (window.location.hash === "#projects") {
      // Return from the archive with the active project and its caption visible.
      window.scrollTo({
        top: window.scrollY + node.getBoundingClientRect().top + travel() * 0.9,
        behavior: "instant",
      });
    }
    let frame = 0;
    function update() {
      frame = 0;
      if (!node) return;
      const progress = Math.max(0, -node.getBoundingClientRect().top / Math.max(1, travel()));
      const phase = (start: number, end: number) =>
        Math.min(1, Math.max(0, (progress - start) / (end - start)));
      const gallery = phase(0.4, 0.67);
      const caption = phase(0.67, 0.85);
      node.style.setProperty("--revealed-letters", String(sectionTitle.length * phase(0, 0.4)));
      node.style.setProperty("--gallery", String(gallery));
      node.style.setProperty("--caption", String(caption));
      node.dataset.galleryVisible = String(gallery > 0);
      node.dataset.captionVisible = String(caption > 0);
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      window.removeEventListener("scroll", schedule);
      if (entry.isIntersecting)
        window.addEventListener("scroll", schedule, { passive: true });
      schedule();
    });
    observer.observe(node);
    const resize = new ResizeObserver(schedule);
    resize.observe(node);
    window.addEventListener("resize", schedule);
    update();
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, [projects]);
  if (!projects) return null;
  return (
    <section
      ref={section}
      id="projects"
      aria-label="Featured projects"
      data-has-projects={projects.length > 0}
      className={styles.section}
    >
      <div ref={panel} className={styles.panel}>
        <header className="mx-[calc(0px-var(--side-padding))] px-6 sm:px-10 md:px-14 lg:px-20">
          <p className="mb-4 font-mono text-[9px] uppercase tracking-[0.24em] text-[var(--portfolio-muted)] [@media(max-height:520px)]:mb-1">
            / Selected work
          </p>
          <h2 className={styles.sectionTitle} aria-label={sectionTitle}>
            {Array.from(sectionTitle, (letter, index) => (
              <span
                key={index}
                aria-hidden="true"
                style={{ "--letter-index": index } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </h2>
        </header>
        {projects.length ? (
          <ProjectGallery projects={projects} />
        ) : (
          <Link className={styles.link} href="/projects">
            View all projects <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </section>
  );
}
