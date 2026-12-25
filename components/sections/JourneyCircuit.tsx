"use client";

import { useState } from "react";
import { BriefcaseBusiness, GraduationCap } from "lucide-react";
import type { Experience } from "@/services/experience";
import styles from "./JourneyCircuit.module.css";

function dates(entry: Experience) {
  return [entry.startDate, entry.currentlyWorking ? "Present" : entry.endDate]
    .filter(Boolean).join(" — ");
}

function Details({ entry }: { entry: Experience }) {
  return (
    <article className={styles.details} aria-label={entry.role}>
      {entry.organizationLogoUrl && (
        <img className={styles.logo} src={entry.organizationLogoUrl} alt="" />
      )}
      <h4>{entry.role}</h4>
      <p>{entry.organization}</p>
      <small>{[dates(entry), entry.location, entry.type].filter(Boolean).join(" · ")}</small>
      {entry.description && <p className={styles.description}>{entry.description}</p>}
      {!!entry.responsibilities?.length && (
        <ul>{entry.responsibilities.map((item, index) => <li key={index}>{item}</li>)}</ul>
      )}
      {!!entry.technologies?.length && <small>{entry.technologies.join(" · ")}</small>}
    </article>
  );
}

function Trace({ selected }: { selected: boolean }) {
  const path = "M0 22 H18 L30 10 H70 L82 22 H100";
  return (
    <svg className={styles.trace} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path className={styles.wire} d={path} pathLength="1" />
      {selected && <path className={styles.pulse} d={path} pathLength="1" />}
    </svg>
  );
}

export default function JourneyCircuit({ entries, ready }: { entries: Experience[]; ready: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = entries.find(entry => entry.id === selectedId);
  return (
    <div className={styles.board} data-ready={ready}>
      <p className={styles.hint}>Select a node to explore.</p>
      {(["experience", "education"] as const).map(track => {
        const education = track === "education";
        const nodes = entries.filter(entry => (entry.track ?? "experience") === track);
        if (!nodes.length) return null;
        const Icon = education ? GraduationCap : BriefcaseBusiness;
        return (
          <section className={styles.track} key={track}>
            <h3><Icon size={16} aria-hidden="true" />{education ? "Education" : "Experience"}</h3>
            <ol className={styles.nodes}>
              {nodes.map(entry => {
                const active = entry.id === selectedId;
                return (
                  <li key={entry.id}>
                    <button type="button" aria-expanded={active} className={styles.node}
                      onClick={() => setSelectedId(active ? null : entry.id ?? null)}>
                      <Trace selected={active} />
                      <span className={styles.port} aria-hidden="true" />
                      <strong>{education ? entry.role : entry.organization}</strong>
                      {education && <span>{entry.organization}</span>}
                      <small>{dates(entry)}</small>
                    </button>
                    {active && <div className={styles.inlineDetails}><Details entry={entry} /></div>}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      {selected && <div className={styles.wideDetails}><Details entry={selected} /></div>}
    </div>
  );
}
