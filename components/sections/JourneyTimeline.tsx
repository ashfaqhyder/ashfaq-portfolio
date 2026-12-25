"use client";

import { useEffect, useRef, useState } from "react";
import { initialPoint, type Milestone, type Marker } from "@/lib/timeline";
import styles from "./JourneyTimeline.module.css";

const shapes: Record<Marker, React.ReactNode> = {
  star: <path d="M12 0Q13.4 10.6 24 12Q13.4 13.4 12 24Q10.6 13.4 0 12Q10.6 10.6 12 0Z" />,
  circle: <circle cx="12" cy="12" r="7" />,
  diamond: <path d="M12 3 21 12 12 21 3 12Z" fill="var(--portfolio-background)" stroke="currentColor" strokeWidth="2" />,
  ring: <circle cx="12" cy="12" r="7" fill="var(--portfolio-background)" stroke="currentColor" strokeWidth="2" />,
};
function arcY(t: number) { return 12 + 83 * (2*t - 1) ** 2; }

export default function JourneyTimeline({ points, preferred, onSelect }: {
  points: Milestone[]; preferred: string; onSelect?: (id: string) => void;
}) {
  const [selected, setSelected] = useState("");
  const point = points.find(item => item.id === selected) ?? initialPoint(points, preferred);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const rail = useRef<HTMLDivElement>(null);
  const swipe = useRef<{x:number; y:number} | null>(null);
  const [failedLogo, setFailedLogo] = useState("");
  const index = points.findIndex(item => item.id === point?.id);

  function choose(next: number, focus = false) {
    const item = points[next];
    if (!item) return;
    setSelected(item.id);
    onSelect?.(item.id);
    if (focus) buttons.current[next]?.focus({preventScroll:true});
  }
  useEffect(() => {
    const node = rail.current, button = buttons.current[index];
    if (!node || !button) return;
    const center = () => {
      if (node.scrollWidth > node.clientWidth) node.scrollLeft = button.offsetLeft - node.clientWidth / 2;
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(node);
    return () => observer.disconnect();
  }, [index, points.length]);
  if (!point) return null;
  const logo = point.logo && point.logo !== failedLogo;
  const initials = point.title.split(",")[0].trim().split(/\s+/).slice(0,2).map(word => word[0]).join("");
  return (
    <div className={styles.timeline}>
      <div className={styles.rail} ref={rail} role="group" aria-label="Journey milestones">
        <div className={styles.chart} style={{minWidth: Math.max(points.length * 124, 310)}}>
          <div className={styles.plot}>
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" className={styles.arc}>
              <path d="M0 95 Q500 -71 1000 95" />
              {Array.from({length:79}, (_,i) => {
                const t=(i+1)/80, y=arcY(t);
                return <line key={i} x1={t*1000} x2={t*1000} y1={y} y2={y-(i%5===0?5:2.5)} />;
              })}
            </svg>
            {points.map((item,i) => {
              const t=(i+.5)/points.length;
              return <button type="button" key={item.id} ref={el => {buttons.current[i]=el;}}
                className={styles.stop} aria-pressed={point.id===item.id}
                style={{left:t*100+"%",top:arcY(t)+"%",width:100/points.length+"%"}}
                onClick={() => choose(i)}
                onKeyDown={event => {
                  const target = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:points.length-1}[event.key];
                  if (target === undefined) return;
                  event.preventDefault();
                  choose(Math.max(0, Math.min(points.length-1,target)),true);
                }}>
                <span className={styles.caption}><strong>{item.date}</strong><span>{item.label}</span></span>
                <svg viewBox="0 0 24 24" aria-hidden="true">{shapes[item.marker]}</svg>
              </button>;
            })}
          </div>
        </div>
      </div>
      <article key={point.id} aria-label={point.title} className={styles.detail}
        onTouchStart={event => {const t=event.touches[0]; swipe.current={x:t.clientX,y:t.clientY};}}
        onTouchCancel={() => {swipe.current=null;}}
        onTouchEnd={event => {
          const start=swipe.current; swipe.current=null;
          const t=event.changedTouches[0];
          if (!start) return;
          const dx=t.clientX-start.x;
          if (Math.abs(dx)>50 && Math.abs(dx)>2*Math.abs(t.clientY-start.y)) choose(index+(dx<0?1:-1));
        }}>
        {logo ? <img src={point.logo} alt="" onError={() => setFailedLogo(point.logo)} /> :
          <span className={styles.monogram} aria-hidden="true">{point.marker==="star"?"✦":initials}</span>}
        <h3>{point.title}</h3>
        {point.subtitle && <p>{point.subtitle}</p>}
        {point.entry && (point.entry.description || point.entry.responsibilities?.length || point.entry.technologies?.length || point.entry.location) ? (
          <details><summary>View details</summary>
            <small>{[point.entry.location,point.entry.type].filter(Boolean).join(" · ")}</small>
            <p>{point.entry.description}</p>
            {!!point.entry.responsibilities?.length && <ul>{point.entry.responsibilities.map((line,i)=><li key={i}>{line}</li>)}</ul>}
            {!!point.entry.technologies?.length && <small>{point.entry.technologies.join(" · ")}</small>}
          </details>
        ):null}
      </article>
      <p className={styles.hint}>Select a milestone to explore.</p>
    </div>
  );
}
