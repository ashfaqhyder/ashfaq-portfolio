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
    <>
      <div className={styles.stage} ref={stage}>
        {(!galleryReady || unavailable || projects.length === 1) && (
          <button
            type="button"
            className={styles.posterButton}
            aria-label={"Show details for " + current.title}
            onClick={() => setSelected(index)}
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
            onActivate={setSelected}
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
        {selected === null && (
          <p className={styles.guide}>
            {projects.length > 1 && (
              <>
                <span className={styles.mouseHint}>
                  Shift + scroll or drag to rotate.
                </span>
                <span className={styles.touchHint}>Swipe to rotate.</span>{" "}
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
              aria-expanded={selected === index}
              onClick={() => setSelected(index)}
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
        {selected === index && (
          <div className={styles.details}>
            {current.category && (
              <p className={styles.category}>{current.category}</p>
            )}
            {current.description && (
              <p className={styles.description}>{current.description}</p>
            )}
            {!!current.technologies?.length && (
              <ul className={styles.tech} aria-label="Technologies">
                {current.technologies.map((tech, i) => (
                  <li key={i}>{tech}</li>
                ))}
              </ul>
            )}
            {current.githubUrl && (
              <a
                className={styles.link}
                href={current.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on GitHub <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        )}
      </div>
    </>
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
    if (CSS.supports("animation-timeline: view()")) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        node.dataset.visible = String(entry.isIntersecting);
      },
      { threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [projects]);
  if (!projects) return null;
  return (
    <section
      ref={section}
      id="projects"
      aria-label="Featured projects"
      className={styles.section}
    >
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
