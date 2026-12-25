"use client";

import { useEffect, useState } from "react";
import type { Experience } from "@/services/experience";
import { readTimeline, saveTimeline } from "@/services/timelineSettings";
import { buildTimeline, initialPoint, markers, type Marker, type Point, type TimelineSettings } from "@/lib/timeline";
import JourneyTimeline from "@/components/sections/JourneyTimeline";

const fields = [
  ["label", "Arc label"], ["date", "Displayed date"], ["month", "Chronological position"],
  ["title", "Institution or milestone title"], ["subtitle", "Detail subtitle"], ["logo", "Transparent logo URL"],
] as const;

export default function TimelineEditor({ entries }: { entries: Experience[] }) {
  const [settings, setSettings] = useState<TimelineSettings | null>(null);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    let live = true;
    readTimeline(true).then(result => {
      if (live) { setSettings(result.settings); setRevision(result.revision); }
    }).catch(() => { if (live) setMessage("Could not load timeline settings. Reopen this tab to retry."); });
    return () => { live = false; };
  }, []);
  if (!settings) return <p role="status" className="mt-6">{message || "Loading timeline…"}</p>;
  const points = buildTimeline(entries, settings);
  const point = points.find(item => item.id === editing) ?? initialPoint(points, settings.initial);
  function change(next: TimelineSettings) {
    setSettings(next); setMessage(""); setDirty(true);
  }
  function patch(value: Partial<Omit<Point,"id">>) {
    if (!settings || !point) return;
    if (point.entry) change({...settings, overrides:{...settings.overrides,
      [point.id]:{...settings.overrides[point.id], ...value}}});
    else change({...settings, custom:settings.custom.map(item=>item.id===point.id?{...item,...value}:item)});
  }
  async function save() {
    if (!settings) return;
    if (points.some(item => !item.label.trim() || !item.date.trim() || !item.title.trim() || !/^\d{4}-(0[1-9]|1[0-2])$/.test(item.month))) {
      setMessage("Each milestone needs a label, displayed date, title, and chronological month."); return;
    }
    setSaving(true);
    try {
      await saveTimeline(settings, revision);
      setRevision(revision+1); setDirty(false); setMessage("Timeline saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save the timeline."); }
    finally { setSaving(false); }
  }
  return <section className="mt-8 min-w-0">
    <h2 className="text-2xl">Timeline preview</h2>
    <p className="mt-2 text-sm text-neutral-400">Select a marker to edit it. Published education and experience entries supply the institution details. Changes appear on the public timeline after saving.</p>
    <JourneyTimeline key={point?.id} points={points} preferred={point?.id ?? ""} onSelect={setEditing} />
    <fieldset disabled={saving} className="mt-8 space-y-5 rounded-xl border p-5">
      <div className="flex flex-wrap gap-4">
        <label>Editing <select aria-label="Editing" className="admin-input" value={point?.id ?? ""} onChange={e=>setEditing(e.target.value)}>
          {points.map(item=><option key={item.id} value={item.id}>{item.date} · {item.label}</option>)}
        </select></label>
        <label>Initially selected <select aria-label="Initially selected" className="admin-input" value={settings.initial} onChange={e=>change({...settings,initial:e.target.value})}>
          <option value="">Automatic (BCA when available)</option>
          {points.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
      </div>
      {point && <div className="grid gap-4 sm:grid-cols-2">{fields.map(([key,label])=><label key={key}>{label}
        <input className="admin-input" type={key==="month"?"month":"text"} value={point[key]} onChange={e=>patch({[key]:e.target.value})} />
      </label>)}<label>Marker <select aria-label="Marker" className="admin-input" value={point.marker} onChange={e=>patch({marker:e.target.value as Marker})}>
        {markers.map(shape=><option key={shape}>{shape}</option>)}
      </select></label></div>}
      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={()=>{
          const id=crypto.randomUUID();
          change({...settings,custom:[...settings.custom,{id,label:"New milestone",date:"",month:"",marker:"circle",title:"New milestone",subtitle:"",logo:""}]});
          setEditing(id);
        }}>Add milestone</button>
        {point && (point.entry ? <button type="button" onClick={()=>{
          const overrides={...settings.overrides}; delete overrides[point.id]; change({...settings,overrides});
        }}>Use entry defaults</button> : <button type="button" onClick={()=>{
          change({...settings,custom:settings.custom.filter(item=>item.id!==point.id),initial:settings.initial===point.id?"":settings.initial});
          setEditing("");
        }}>Remove milestone</button>)}
        <button type="button" disabled={!dirty || saving} className="rounded-full border px-4 py-2 disabled:opacity-50" onClick={save}>{saving?"Saving…":"Save timeline"}</button>
      </div>
      <p role="status">{message || (dirty ? "Unsaved changes" : "")}</p>
    </fieldset>
  </section>;
}
