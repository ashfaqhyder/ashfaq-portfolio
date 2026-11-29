import { useEffect, useState, type RefObject } from "react";

export function useSectionScrollProgress(
  sectionRef: RefObject<HTMLElement | null>,
  enabled = true,
) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!enabled || !section) return;

    let frame: number | null = null;
    let lastProgress: number | undefined;

    const update = () => {
      frame = null;
      const top = section.getBoundingClientRect().top;
      const distance = Math.max(section.offsetHeight - window.innerHeight, 1);
      const next = Math.min(1, Math.max(0, -top / distance));

      if (next === lastProgress) return;
      lastProgress = next;
      setProgress(next);
    };

    const scheduleUpdate = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(section);
    // CMS content above the section can shift its position after loading.
    observer.observe(document.body);

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [enabled, sectionRef]);

  return progress;
}
