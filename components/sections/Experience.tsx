"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSectionScrollProgress } from "@/hooks/useSectionScrollProgress";
import {
  Experience as ExperienceType,
  getPublishedJourneyEntries,
} from "@/services/experience";

import JourneyTimeline from "./JourneyTimeline";
import { buildTimeline, defaultTimeline } from "@/lib/timeline";
import { readTimeline } from "@/services/timelineSettings";

const clamp = (
  value: number,
  min = 0,
  max = 1
) => Math.min(Math.max(value, min), max);

const lerp = (
  start: number,
  end: number,
  amount: number
) => start + (end - start) * clamp(amount);

const easeOutCubic = (value: number) => {
  const t = clamp(value);
  return 1 - Math.pow(1 - t, 3);
};

const smoothstep = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function SequentialText({
  text,
  progress,
  className = "",
  style,
}: {
  text: string;
  progress: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const characters = Array.from(text);

  const meaningfulCharacters =
    characters.filter(
      (character) =>
        character !== " " &&
        character !== "\n"
    ).length;

  let characterIndex = 0;

  return (
    <span
      className={className}
      style={style}
    >
      {characters.map(
        (character, index) => {
          if (character === "\n") {
            return (
              <br
                key={`break-${index}`}
              />
            );
          }

          if (character === " ") {
            return (
              <span
                key={`space-${index}`}
                aria-hidden="true"
                className="inline-block"
                style={{
                  width: "0.28em",
                }}
              >
                {" "}
              </span>
            );
          }

          const currentIndex =
            characterIndex++;

          const start =
            currentIndex /
            Math.max(
              meaningfulCharacters,
              1
            );

          const end =
            (currentIndex + 1) /
            Math.max(
              meaningfulCharacters,
              1
            );

          const letterProgress =
            clamp(
              (progress - start) /
                Math.max(
                  end - start,
                  0.0001
                )
            );

          const eased =
            smoothstep(
              letterProgress
            );

          return (
            <span
              key={`${character}-${index}`}
              className="inline-block"
              style={{
                color:
                  eased >= 0.98
                    ? "var(--portfolio-text)"
                    : "var(--portfolio-accent)",
                opacity: lerp(
                  0.45,
                  1,
                  eased
                ),
                transform: `
                  translate3d(
                    0,
                    ${lerp(
                      12,
                      0,
                      eased
                    )}px,
                    0
                  )
                `,
              }}
            >
              {character}
            </span>
          );
        }
      )}
    </span>
  );
}

export default function Experience() {
  const sectionRef =
    useRef<HTMLDivElement | null>(null);

  const [experiences, setExperiences] =
    useState<ExperienceType[]>([]);

  const [settings, setSettings] = useState(defaultTimeline);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadExperience() {
      try {
        const [data, timeline] = await Promise.all([
          getPublishedJourneyEntries(),
          readTimeline().catch(() => ({ settings: defaultTimeline })),
        ]);

        if (mounted) {
          setSettings(timeline.settings);
          setExperiences(
            Array.isArray(data)
              ? data
              : []
          );
        }
      } catch (error) {
        console.error(
          "Failed to load experience:",
          error
        );

        if (mounted) {
          setExperiences([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadExperience();

    return () => {
      mounted = false;
    };
  }, []);

  const points = useMemo(() => buildTimeline(experiences, settings), [experiences, settings]);
  const scrollProgress = useSectionScrollProgress(sectionRef, !loading && points.length > 0);

  if (loading) {
    return (
      <section
        id="experience"
        className="w-full"
        style={{
          minHeight: "100svh",
          background:
            "var(--portfolio-background)",
        }}
      />
    );
  }

  if (!points.length) {
    return null;
  }

  // Education entries must not change the original title's scroll distance.
  const roleCount = Math.max(1, experiences.filter(entry => entry.track !== "education").length);
  const totalStages = roleCount + 1;

  const stagePosition =
    scrollProgress *
    totalStages;

  const activeStage = Math.min(
    totalStages - 1,
    Math.floor(stagePosition)
  );

  const isHeadingStage =
    activeStage === 0;

  const stageProgress = clamp(
    stagePosition -
      activeStage
  );

  const headingRevealProgress =
    isHeadingStage
      ? clamp(stageProgress)
      : 1;

  return (
    <section id="experience" className="relative w-full text-[var(--portfolio-text)]">
      {/* Measure the previous scroll range independently of expanded milestone details. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip invisible">
        <div ref={sectionRef} style={{ height: `${100 + roleCount * 70}svh` }} />
      </div>
      <div className="sticky top-0 min-h-[100svh]">
        <div
          className="
            relative
            mx-auto
            flex
            w-full
            max-w-[1600px]
            flex-col
            px-6
            py-8
            sm:px-10
            md:px-14
            md:py-12
            lg:px-20
          "
        >
          <header
            className="
              relative
              z-30
              shrink-0
              pt-[4vh]
            "
          >
            <p
              className="
                font-mono
                text-[9px]
                uppercase
                tracking-[0.24em]
              "
              style={{
                color:
                  "var(--portfolio-muted)",
                opacity:
                  isHeadingStage
                    ? lerp(
                        0.4,
                        1,
                        easeOutCubic(
                          clamp(
                            headingRevealProgress *
                              2
                          )
                        )
                      )
                    : 1,
              }}
            >
               / EXPERIENCE &amp; EDUCATION
            </p>

            <h2
              className="
                mt-4
                max-w-[1000px]
                font-[Syne,sans-serif]
                text-[clamp(3rem,6.5vw,7rem)]
                font-medium
                leading-[0.86]
                tracking-[-0.07em]
              "
            >
              <SequentialText
                text="Where I've been."
                progress={
                  headingRevealProgress
                }
              />
            </h2>
          </header>
          {!isHeadingStage && <JourneyTimeline points={points} preferred={settings.initial} />}
        </div>
      </div>
      <div aria-hidden="true" style={{ height: `${70 * roleCount / totalStages + 24}svh` }} />
    </section>
  );
}
