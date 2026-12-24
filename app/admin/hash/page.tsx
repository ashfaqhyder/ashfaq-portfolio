"use client";

import { useEffect, useState } from "react";
import Robot from "@/components/companion/Robot";
import {
  avatars,
  movements,
  defaults,
  settingsChanged,
  settingsUrl,
  loadHashSettings,
  type HashSettings,
} from "@/components/companion/settings";
import css from "@/components/companion/companion.module.css";
import { auth } from "@/lib/firebase/auth";

export default function HashPage() {
  const [draft, setDraft] = useState<HashSettings>(defaults);
  const [saved, setSaved] = useState<HashSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Loading HASH settings…");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const ac = new AbortController();
    loadHashSettings(ac.signal)
      .then((settings) => {
        if (ac.signal.aborted) return;
        setSaved(settings);
        setDraft(settings);
        setStatus("");
      })
      .catch(() => {
        if (!ac.signal.aborted) setStatus("Couldn’t load HASH settings.");
      });
    return () => ac.abort();
  }, [attempt]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!saved || busy) return;
    setBusy(true);
    setStatus("");
    try {
      const user = auth.currentUser;
      if (!user) throw Error("Sign in to save your settings.");
      const response = await fetch(settingsUrl, {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + (await user.getIdToken()),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(draft),
      });
      if (!response.ok)
        throw Error(
          (await response.json()).error || "Couldn’t save HASH settings.",
        );
      setSaved(draft);
      window.dispatchEvent(new CustomEvent(settingsChanged, { detail: draft }));
      setStatus("HASH settings saved.");
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Couldn’t save HASH settings.",
      );
    } finally {
      setBusy(false);
    }
  }
  const changed =
    saved &&
    (draft.avatar !== saved.avatar || draft.movement !== saved.movement);
  return (
    <main className="min-h-full p-6 text-[var(--portfolio-text)] md:p-10">
      <form className="mx-auto grid max-w-3xl gap-6" onSubmit={save}>
        <header>
          <h1 className="text-3xl font-semibold">HASH</h1>
          <p className="mt-2 text-sm text-[var(--portfolio-muted)]">
            Choose your mascot and how it moves around the public portfolio.
          </p>
        </header>
        <fieldset
          disabled={!saved || busy}
          className="rounded-2xl border border-[var(--portfolio-border)] p-5"
        >
          <legend className="px-2 font-medium">Avatar</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(avatars) as (keyof typeof avatars)[]).map((id) => (
              <label
                key={id}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--portfolio-border)] p-3 has-checked:border-current"
              >
                <input
                  type="radio"
                  name="avatar"
                  value={id}
                  checked={draft.avatar === id}
                  onChange={() => setDraft({ ...draft, avatar: id })}
                />
                <Robot avatar={id} face="happy" />
                <span>{avatars[id]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset
          disabled={!saved || busy}
          className="grid gap-4 rounded-2xl border border-[var(--portfolio-border)] p-5"
        >
          <legend className="px-2 font-medium">Movement</legend>
          <label className="grid gap-2">
            Path
            <select
              className="rounded-lg border border-[var(--portfolio-border)] bg-[var(--portfolio-background)] p-2"
              value={draft.movement}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  movement: e.target.value as HashSettings["movement"],
                })
              }
            >
              {(Object.keys(movements) as (keyof typeof movements)[]).map(
                (id) => (
                  <option key={id} value={id}>
                    {movements[id]}
                  </option>
                ),
              )}
            </select>
          </label>
          <div
            className={css.previewStage}
            aria-label="Mascot movement preview"
          >
            <div className={css.previewTraveler} data-movement={draft.movement}>
              <Robot avatar={draft.avatar} face="curious" />
            </div>
          </div>
        </fieldset>
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={!changed || busy}
            className="rounded-lg bg-[var(--portfolio-text)] px-4 py-2 text-[var(--portfolio-background)] disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save changes"}
          </button>
          <span role="status">{status}</span>
          {!saved && status.startsWith("Couldn’t") && (
            <button
              type="button"
              onClick={() => {
                setStatus("Loading HASH settings…");
                setAttempt((value) => value + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
