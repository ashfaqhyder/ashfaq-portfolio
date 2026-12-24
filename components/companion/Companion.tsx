"use client";
import { useEffect, useRef, useState } from "react";
import {
  defaults,
  loadHashSettings,
  settingsChanged,
  validSettings,
} from "./settings";
import Robot, { type Face } from "./Robot";
import css from "./companion.module.css";

type Field = HTMLInputElement | HTMLTextAreaElement;
type Reply = { answer: string; sources: { title: string; url: string }[] };
type Mode = "public" | "draft" | "research";
const introduction = "I’m HASH, Hyder’s assistant.";
const greetings = [
  [
    "Still up? Curious about Hyder’s work?",
    "Still awake too? Pull up a pixel.",
    "It’s quiet out here. What’s on your mind?",
  ],
  [
    "Morning! What brings you to Hyder’s portfolio?",
    "Early ideas? Ask about Hyder’s work.",
    "Morning! How’s your day starting?",
  ],
  [
    "Afternoon! Where shall we start?",
    "An afternoon detour into Hyder’s work?",
    "Afternoon! I was hoping someone would say hi.",
  ],
  [
    "Evening! What has Hyder been building?",
    "Evening! Come keep me company?",
    "Good evening. AI, design, or cybersecurity?",
  ],
];
function night(hour: number) {
  return hour >= 23 || hour < 5;
}
function greeting(hour: number, admin: boolean) {
  const lines = greetings[night(hour) ? 0 : hour < 12 ? 1 : hour < 17 ? 2 : 3];
  const time = night(hour)
    ? "Still up?"
    : hour < 12
      ? "Good morning!"
      : hour < 17
        ? "Good afternoon!"
        : "Good evening!";
  const options = admin
    ? [
        "What are we editing?",
        "A new description or a research question?",
        "Which detail needs a second look?",
      ].map((prompt) => time + " " + prompt)
    : lines;
  const key = "hyder-greeting-" + (admin ? "cms" : "public");
  let previous = "";
  try {
    previous = localStorage.getItem(key) || "";
  } catch {}
  const candidates = options.filter((x) => x !== previous);
  const line = candidates[Math.floor(Math.random() * candidates.length)];
  try {
    localStorage.setItem(key, line);
  } catch {}
  return line;
}
function editable(el: Element | null): el is Field {
  return (
    (el instanceof HTMLTextAreaElement ||
      (el instanceof HTMLInputElement && el.type === "text")) &&
    !el.disabled &&
    !el.readOnly &&
    !el.closest("dialog")
  );
}
export default function Companion({ admin = false }: { admin?: boolean }) {
  const [settings, setSettings] = useState(defaults);
  useEffect(() => {
    const ac = new AbortController();
    loadHashSettings(ac.signal)
      .then((value) => {
        if (!ac.signal.aborted) setSettings(value);
      })
      .catch(() => {});
    function apply(event: Event) {
      const value = (event as CustomEvent).detail;
      if (validSettings(value)) {
        ac.abort();
        setSettings(value);
      }
    }
    window.addEventListener(settingsChanged, apply);
    return () => {
      ac.abort();
      window.removeEventListener(settingsChanged, apply);
    };
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<Field | null>(null);
  const [target, setTarget] = useState<Field | null>(null);
  const [mode, setMode] = useState<Mode>(admin ? "draft" : "public");
  const [visitorInput, setVisitorInput] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<
    { speaker: "HASH" | "You"; text: string; sources?: Reply["sources"] }[]
  >([]);
  const log = useRef<HTMLDivElement>(null);
  const [welcome, setWelcome] = useState("");
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [bubble, setBubble] = useState("");
  const [face, setFace] = useState<Face>("curious");
  const [inserted, setInserted] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!bubble) return;
    const timeout = window.setTimeout(() => setBubble(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [bubble]);

  useEffect(() => {
    const seenKey = "hash-introduced-" + (admin ? "cms" : "public");
    const firstFrame = requestAnimationFrame(() => {
      let seen = false;
      try {
        seen = !!sessionStorage.getItem(seenKey);
      } catch {}
      if (!seen)
        setBubble(introduction + " " + greeting(new Date().getHours(), admin));
    });

    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const hour = new Date().getHours();
      const still =
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset[
          admin ? "adminAnimations" : "animations"
        ] === "disabled";
      const faces: Face[] = ["wink", "happy", "curious", "thinking"];
      setFace((previous) => {
        if (night(hour)) return "sleepy";
        if (still) return "curious";
        const choices = faces.filter((candidate) => candidate !== previous);
        return choices[Math.floor(Math.random() * choices.length)];
      });
      timer = setTimeout(
        update,
        still || night(hour) ? 60000 : 2200 + Math.random() * 2500,
      );
    };
    timer = setTimeout(update, 0);
    document.addEventListener("visibilitychange", update);
    const remember = (e: FocusEvent) => {
      if (e.target instanceof Element && editable(e.target))
        field.current = e.target;
    };
    if (admin) document.addEventListener("focusin", remember);
    return () => {
      cancelAnimationFrame(firstFrame);

      clearTimeout(timer);
      controller.current?.abort();
      document.removeEventListener("focusin", remember);
      document.removeEventListener("visibilitychange", update);
    };
  }, [admin]);
  function open() {
    try {
      sessionStorage.setItem(
        "hash-introduced-" + (admin ? "cms" : "public"),
        "1",
      );
    } catch {}
    setBubble("");
    setInserted(false);
    setTarget(field.current?.isConnected ? field.current : null);
    if (!admin && !welcome)
      setWelcome(
        bubble || introduction + " " + greeting(new Date().getHours(), false),
      );
    dialog.current?.showModal();
    input.current?.focus({ preventScroll: true });
  }
  async function ask(prompt: string) {
    if (busy || !prompt.trim()) return;
    if (admin) setQuestion(prompt);
    else {
      setVisitorInput("");
      setMessages((previous) => [
        ...previous,
        { speaker: "You", text: prompt },
      ]);
    }
    setBusy(true);
    setReply(null);
    setError("");
    setInserted(false);
    const ac = new AbortController();
    controller.current = ac;
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (admin) {
        const { auth } = await import("@/lib/firebase/auth");
        if (!auth.currentUser) throw Error("Sign in to the CMS first.");
        headers.Authorization =
          "Bearer " + (await auth.currentUser.getIdToken());
      }
      const r = await fetch("/api/companion", {
        method: "POST",
        headers,
        signal: ac.signal,
        body: JSON.stringify({
          mode,
          question: prompt,
          ...(!admin && {
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            history: messages
              .slice(-6)
              .map(({ speaker, text }) => ({ speaker, text })),
          }),
        }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error || "Please try again.");
      setReply(data);
      if (!admin && !night(new Date().getHours())) setFace("happy");
      if (!admin)
        setMessages((previous) => [
          ...previous,
          { speaker: "HASH", text: data.answer, sources: data.sources },
        ]);
    } catch (e) {
      if (!ac.signal.aborted)
        setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      if (!ac.signal.aborted) setBusy(false);
    }
  }
  function useDraft() {
    if (!target?.isConnected || !editable(target) || !reply) return;
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? start;
    const value =
      target.value.slice(0, start) + reply.answer + target.value.slice(end);
    const proto =
      target instanceof HTMLInputElement
        ? HTMLInputElement.prototype
        : HTMLTextAreaElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(target, value);
    target.dispatchEvent(new Event("input", { bubbles: true }));
    setInserted(true);
    dialog.current?.close();
    target.focus();
    target.setSelectionRange(
      start + reply.answer.length,
      start + reply.answer.length,
    );
  }
  const title = admin ? "HASH · CMS assistant" : "Ask HASH about Hyder’s work";
  const expression = busy ? "thinking" : admin && reply ? "happy" : face;
  return (
    <div
      className={css.dock}
      data-hash-dock=""
      data-movement={admin ? "still" : settings.movement}
    >
      {bubble && (
        <button className={css.bubble} onClick={open}>
          {bubble}
        </button>
      )}
      <button
        ref={launcher}
        className={css.avatar}
        aria-label={title}
        title={title}
        aria-haspopup="dialog"
        onClick={open}
      >
        <Robot avatar={settings.avatar} face={face} />
      </button>
      <dialog
        ref={dialog}
        className={admin ? css.panel : css.cloud}
        aria-label={title}
        onKeyDown={(event) => event.stopPropagation()}
        onClose={() => launcher.current?.focus()}
      >
        <div className={admin ? undefined : css.cloudBody}>
          <header>
            <Robot avatar={settings.avatar} face={expression} />
            <strong>{admin ? introduction : "HASH"}</strong>
            <button
              type="button"
              aria-label="Close companion"
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </header>
          {admin ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void ask(question);
              }}
            >
              {admin && (
                <label>
                  Task
                  <select
                    disabled={busy}
                    value={mode}
                    onChange={(e) => {
                      setMode(e.target.value as Mode);
                      setReply(null);
                      setError("");
                    }}
                  >
                    <option value="draft">Draft content</option>
                    <option value="research">Research with sources</option>
                  </select>
                </label>
              )}
              <label>
                {admin ? "Your brief" : "Your question"}
                <textarea
                  ref={input}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  required
                  maxLength={2000}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={
                    mode === "research"
                      ? "What would you like to look up?"
                      : admin
                        ? "Give the facts you want in the description…"
                        : "What went into Valorynn?"
                  }
                />
              </label>
              {admin &&
                mode === "draft" &&
                target?.isConnected &&
                target.value && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setQuestion(target.value.slice(0, 2000))}
                  >
                    Use focused field as brief
                  </button>
                )}
              <button type="submit" disabled={busy || !question.trim()}>
                {busy
                  ? "Working…"
                  : mode === "research"
                    ? "Research"
                    : admin
                      ? "Create draft"
                      : "Ask"}
              </button>
            </form>
          ) : (
            <>
              <div
                className={css.thread}
                role="log"
                aria-label="Conversation with HASH"
                ref={log}
              >
                <div className={css.hashLine}>{welcome}</div>
                {messages.map((message, index) => (
                  <div
                    key={index}
                    aria-label={message.speaker}
                    className={
                      message.speaker === "You" ? css.visitorLine : css.hashLine
                    }
                  >
                    {message.text}
                    {message.sources?.map((source) => (
                      <a
                        key={source.url}
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {source.title} ↗
                      </a>
                    ))}
                  </div>
                ))}
                {busy && <span>HASH is thinking…</span>}
              </div>
              <form
                className={css.visitorForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  void ask(visitorInput.trim());
                }}
              >
                <div>
                  <input
                    aria-label="Message HASH"
                    type="text"
                    enterKeyHint="send"
                    value={visitorInput}
                    onChange={(event) => setVisitorInput(event.target.value)}
                    maxLength={2000}
                    required
                    placeholder="Message HASH…"
                  />
                  <button type="submit" disabled={busy || !visitorInput.trim()}>
                    Send
                  </button>
                </div>
              </form>
            </>
          )}
          <div aria-live="polite">
            {error && <p>{error}</p>}
            {admin && reply && (
              <>
                <p className={css.answer}>{reply.answer}</p>
                {reply.sources.map((s) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                    {s.title} ↗
                  </a>
                ))}
                {admin && mode === "draft" && (
                  <div className={css.actions}>
                    <button
                      onClick={() =>
                        navigator.clipboard
                          .writeText(reply.answer)
                          .catch(() =>
                            setError("Select and copy the draft text."),
                          )
                      }
                    >
                      Copy draft
                    </button>
                    {target?.isConnected && (
                      <button disabled={inserted} onClick={useDraft}>
                        Insert at cursor
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
