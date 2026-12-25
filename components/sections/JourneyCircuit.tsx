"use client";

import { useMemo, useState } from "react";
import { BriefcaseBusiness, GraduationCap, BookOpen, Building2 } from "lucide-react";
import type { Experience } from "@/services/experience";
import { CircuitBoard, type CircuitConnection, type CircuitNode } from "@/components/ui/circuit-board";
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

function layout(entries: Experience[]) {
  const degrees = entries.filter(entry => entry.track === "education");
  const work = entries.filter(entry => entry.track !== "education");
  // The first and last qualifications bookend parallel work and study nodes.
  const ordered = degrees.length > 1
    ? [degrees[0], ...work, ...degrees.slice(1)]
    : [...degrees, ...work];
  const ranks: Experience[][] = [];
  if (ordered.length) ranks.push([ordered[0]]);
  for (let i = 1; i < ordered.length - 1; i += 2) {
    ranks.push(ordered.slice(i, Math.min(i + 2, ordered.length - 1)));
  }
  if (ordered.length > 1) ranks.push([ordered[ordered.length - 1]]);

  const connections: CircuitConnection[] = [];
  const nodes: CircuitNode[] = [];
  ranks.forEach((rank, column) => {
    rank.forEach((entry, index) => {
      if (!entry.id) return;
      const education = entry.track === "education";
      const Icon = education ? (entry.currentlyWorking ? GraduationCap : BookOpen)
        : (index === 0 ? Building2 : BriefcaseBusiness);
      nodes.push({
        id: entry.id, icon: <Icon size={22} aria-hidden="true" />,
        label: education ? entry.role : entry.organization,
        category: education ? "Education" : "Experience", caption: dates(entry),
        column: column + 1, row: rank.length === 1 ? 2 : 1 + 2 * index,
      });
      const previous = ranks[column - 1] ?? [];
      previous.forEach((source, sourceIndex) => {
        if (source.id && (rank.length === 1 || previous.length === 1 || sourceIndex === index)) {
          connections.push({ from: source.id, to: entry.id! });
        }
      });
    });
  });
  return { nodes, connections };
}

export default function JourneyCircuit({ entries, ready }: { entries: Experience[]; ready: boolean }) {
  const graph = useMemo(() => layout(entries), [entries]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = entries.find(entry => entry.id === selectedId);
  return (
    <div className={styles.board} data-ready={ready}>
      <p className={styles.hint}>Select a node to explore.</p>
      {ready && <CircuitBoard {...graph} selected={selectedId}
        onSelect={id => setSelectedId(current => current === id ? null : id)}
        details={selected ? <Details entry={selected} /> : null} />}
    </div>
  );
}
