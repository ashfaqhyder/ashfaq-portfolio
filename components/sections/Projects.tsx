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
  function step(direction: number) {
    if (navigate.current)
      navigate.current(direction > 0 ? "ArrowRight" : "ArrowLeft");
    else {
      const next = (index + direction + projects.length) % projects.length;
      setIndex(next);
      setStartIndex(next);
    }
  }
  const [startIndex, setStartIndex] = useState(0);
  const [galleryReady, setGalleryReady] = useState(false);
  const report = useCallback((front: number) => {
    setIndex(front);
    setGalleryReady(true);
  }, []);
  return (
    <>
      <div className={styles.stage} ref={stage}>
        {(!galleryReady || unavailable || projects.length === 1) && (
          <img
            className={styles.poster}
            src={items[index].src}
            alt={current.title}
            onError={(event) => {
              if (event.currentTarget.getAttribute("src") !== placeholder)
                event.currentTarget.src = placeholder;
            }}
          />
        )}
        {near && !unavailable && projects.length > 1 && (
          <ReflectionCarousel
            items={items}
            initialSlide={startIndex}
            onSelect={report}
            onUnavailable={fallback}
            navigation={navigate}
            theme="dark"
            backgroundColor="var(--portfolio-background)"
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
          <h3>{current.title}</h3>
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
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {current.title}, project {index + 1} of {projects.length}
        </div>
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
    </>
  );
}
export default function Projects() {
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
  if (!projects?.length) return null;
  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className={styles.section}
    >
      <header className={styles.header}>
        <h2 id="projects-heading">Projects</h2>
        <Link className={styles.link} href="/projects">
          View all projects <ArrowUpRight size={16} />
        </Link>
      </header>
      <ProjectGallery projects={projects} />
    </section>
  );
}
