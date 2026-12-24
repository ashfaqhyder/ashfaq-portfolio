"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublishedProjects, type Project } from "@/services/projects";
import styles from "./Projects.module.css";

const ReflectionCarousel = dynamic(
  () =>
    import("@/components/ui/ReflectionCarousel").then(
      (module) => module.ReflectionCarousel,
    ),
  { ssr: false },
);
const placeholder = "/hyder-icon-logo.png";

function ProjectGallery({ projects }: { projects: Project[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [hasSelected, setHasSelected] = useState(false);
  const titleButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const activate = useCallback((projectIndex: number) => {
    setHasSelected(true);
    setSelected(projectIndex);
  }, []);
  useEffect(() => {
    if (selected !== null) closeButton.current?.focus({ preventScroll: true });
  }, [selected]);
  const close = () => {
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
        title: project.title,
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
    <div className={styles.composition}>
      <div className={styles.gallery} inert={focused !== null}>
        <div className={styles.stage} ref={stage}>
          {(!galleryReady || unavailable || projects.length === 1) && (
            <button
              type="button"
              className={styles.posterButton}
              aria-label={"Show details for " + current.title}
              onClick={() => activate(index)}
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
          {!hasSelected && (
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
              {projects.length > 1 && (
                <div className={styles.controls}>
                  <button
                    type="button"
                    aria-label="Previous project"
                    onClick={() => step(-1)}
                  >
                    <ArrowLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Next project"
                    onClick={() => step(1)}
                  >
                    <ArrowRight />
                  </button>
                </div>
              )}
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
          <button
            ref={closeButton}
            type="button"
            className={styles.close}
            onClick={close}
          >
            Back to carousel
          </button>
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
          <img
            className={styles.focusImage}
            src={focused.imageUrl || placeholder}
            alt={focused.title}
            onError={(event) => {
              if (event.currentTarget.getAttribute("src") !== placeholder)
                event.currentTarget.src = placeholder;
            }}
          />
        </section>
      )}
    </div>
  );
}
export default function Projects() {
  const section = useRef<HTMLElement>(null);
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
    if (!node || !projects) return;
    if (window.location.hash === "#projects")
      node.scrollIntoView({ block: "center", behavior: "instant" });
    let frame = 0;
    function update() {
      frame = 0;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const visibleEdge = Math.min(window.innerHeight - rect.top, rect.bottom);
      const revealDistance = Math.min(
        180,
        window.innerHeight * 0.24,
        rect.height * 0.7,
      );
      const progress = Math.max(
        0,
        Math.min(1, visibleEdge / Math.max(1, revealDistance)),
      );
      // Finish the heading reveal before introducing the carousel.
      node.style.setProperty(
        "--heading-opacity",
        String(Math.min(1, progress / 0.7)),
      );
      node.style.setProperty(
        "--gallery",
        String(Math.max(0, (progress - 0.7) / 0.3)),
      );
      node.dataset.headingComplete = String(progress >= 0.7);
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
      className={styles.section}
    >
      <h2 className={styles.sectionTitle}>Projects</h2>
      {projects.length ? (
        <ProjectGallery projects={projects} />
      ) : (
        <Link className={styles.link} href="/projects">
          View all projects <ArrowUpRight size={16} />
        </Link>
      )}
    </section>
  );
}
