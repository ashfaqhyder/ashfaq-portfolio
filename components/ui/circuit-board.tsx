"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import styles from "./circuit-board.module.css";

export interface CircuitNode {
  id: string;
  icon: ReactNode;
  label: string;
  caption: string;
  category: string;
  column: number;
  row: number;
}

export interface CircuitConnection { from: string; to: string }

interface BoardProps {
  nodes: CircuitNode[];
  connections: CircuitConnection[];
  selected: string | null;
  onSelect: (id: string) => void;
  details: ReactNode;
}

export function CircuitBoard({ nodes, connections, selected, onSelect, details }: BoardProps) {
  const board = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<string[]>([]);
  const columns = Math.max(1, ...nodes.map(node => node.column));

  useLayoutEffect(() => {
    const root = board.current;
    if (!root) return;
    const elements = Array.from(root.querySelectorAll<HTMLButtonElement>("button[data-node]"));
    function measure() {
      if (!root) return;
      const bounds = root.getBoundingClientRect();
      const vertical = getComputedStyle(root).getPropertyValue("--vertical").trim() === "1";
      const ports = new Map(elements.map(button => {
        const icon = button.querySelector<HTMLElement>("[data-port]")!;
        const rect = icon.getBoundingClientRect();
        const tile = button.parentElement!.getBoundingClientRect();
        return [button.dataset.node, { rect, tile }] as const;
      }));
      setPaths(connections.map(({ from, to }) => {
        const a = ports.get(from), b = ports.get(to);
        if (!a || !b) return "";
        if (vertical) {
          const x = a.rect.left + a.rect.width / 2 - bounds.left;
          const end = b.rect.left + b.rect.width / 2 - bounds.left;
          const y = a.tile.bottom - bounds.top;
          const target = b.rect.top - bounds.top;
          return `M ${x} ${y} V ${(y + target) / 2} H ${end} V ${target}`;
        }
        const x = a.rect.right - bounds.left, end = b.rect.left - bounds.left;
        const y = a.rect.top + a.rect.height / 2 - bounds.top;
        const target = b.rect.top + b.rect.height / 2 - bounds.top;
        return `M ${x} ${y} H ${(x + end) / 2} V ${target} H ${end}`;
      }));
    }
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    elements.forEach(button => observer.observe(button.parentElement!));
    measure();
    return () => observer.disconnect();
  }, [nodes, connections, selected]);

  return (
    <>
      <div ref={board} className={styles.board} data-long={columns > 3}
        style={{ "--columns": columns } as React.CSSProperties}>
        <svg className={styles.wires} aria-hidden="true">
          {connections.map((edge, i) => (
            <g key={edge.from + ":" + edge.to} data-active={selected === edge.from || selected === edge.to}>
              <path d={paths[i]} />
              <path className={styles.signal} d={paths[i]} pathLength="1"
                style={{ animationDelay: `${i * -.58}s` }} />
            </g>
          ))}
        </svg>
        {nodes.map(node => (
          <div className={styles.slot} key={node.id}
            style={{ "--col": node.column, "--row": node.row } as React.CSSProperties}>
            <button type="button" data-node={node.id} aria-expanded={selected === node.id}
              className={styles.node} onClick={() => onSelect(node.id)}>
              <span data-port className={styles.chip}>{node.icon}</span>
              <small>{node.category}</small>
              <strong>{node.label}</strong>
              <span className={styles.date}>{node.caption}</span>
            </button>
            {selected === node.id && <div className={styles.inlineDetails}>{details}</div>}
          </div>
        ))}
      </div>
      {details && <div className={styles.details}>{details}</div>}
    </>
  );
}
