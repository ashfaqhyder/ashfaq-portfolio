import { XMLParser } from "fast-xml-parser";

type Source = { title: string; url: string };
type Answer = { answer: string; sources: Source[] };

export function localClock(
  question: string,
  zone: unknown,
  now = new Date(),
): Answer | null {
  const words = question
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Match standalone clock requests, leaving questions such as “what time is the final?” to search.
  const request = words
    .replace(
      /^(?:(?:hey|hi|hello|hash|please|can you|could you|tell me|give me|show me|whats|what is|what|the|todays|today|current|local)\s+)+/,
      "",
    )
    .replace(
      /\s+(?:(?:is it|is today|is it today|today|right now|now|here|please|for me|hash)\s*)+$/,
      "",
    )
    .trim();
  if (
    !/^(?:time|date|day|day of the week|date and time|time and date)$/.test(
      request,
    )
  )
    return null;
  let timeZone = typeof zone === "string" && zone.length < 100 ? zone : "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone });
  } catch {
    timeZone = "UTC";
  }
  const date = new Intl.DateTimeFormat("en", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(now);
  const time = new Intl.DateTimeFormat("en", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(now);
  const value = request.includes("and")
    ? date + " at " + time
    : request === "time"
      ? time
      : date;
  return { answer: "It’s " + value + " (" + timeZone + ").", sources: [] };
}

export function newsIntent(question: string) {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/\b(hyder|valorynn|algotrust|your portfolio)\b/.test(words)) return null;
  const subject = words
    .replace(
      /\b(hey|hi|hash|please|can|could|you|tell|me|give|share|show|some|any|a|the|what|s|are|is|in|of|world|global|top|today|todays|latest|recent|current|gk|general|knowledge|news|headlines|events|happening|affairs|updates|facts)\b/g,
      "",
    )
    .trim();
  if (
    !subject &&
    /\b(news|headlines|gk|affairs|current events|recent events|recent general knowledge)\b/.test(
      words,
    )
  )
    return "headlines";
  return /\b(latest|recent|currently|current|today|yesterday|news|headlines|this week|this year|last night|who won|who is (?:the )?(?:president|prime minister|ceo))\b/.test(
    words,
  )
    ? "search"
    : null;
}

export async function headlines(): Promise<Answer> {
  const unavailable = {
    answer:
      "I couldn’t get fresh headlines just now. Try me again in a little while.",
    sources: [],
  };
  try {
    const response = await fetch(
      "https://feeds.bbci.co.uk/news/world/rss.xml",
      { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) },
    );
    if (!response.ok) return unavailable;
    const items = new XMLParser().parse(await response.text()).rss?.channel
      ?.item;
    if (!Array.isArray(items)) return unavailable;
    const now = Date.now();
    const stories = items
      .filter((item) => {
        const age = now - Date.parse(item.pubDate);
        return (
          age >= 0 &&
          age < 7 * 86400000 &&
          typeof item.title === "string" &&
          /^https:\/\/(?:www\.)?bbc\.(?:com|co\.uk)\//.test(item.link)
        );
      })
      .slice(0, 2);
    if (!stories.length) return unavailable;
    return {
      answer:
        "Here’s what caught my eye in BBC World News:\n\n" +
        stories
          .map(
            (item) =>
              new Date(item.pubDate).toISOString().slice(0, 10) +
              " · " +
              item.title,
          )
          .join("\n\n"),
      sources: stories.map((item) => ({ title: item.title, url: item.link })),
    };
  } catch {
    return unavailable;
  }
}

export async function searchCurrent(question: string): Promise<Answer> {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.TAVILY_API_KEY,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
    body: JSON.stringify({
      query:
        question + " (as of " + new Date().toISOString().slice(0, 10) + ")",
      search_depth: "basic",
      include_answer: true,
      max_results: 3,
    }),
  });
  if (!response.ok) throw new Error("Search unavailable");
  const data = await response.json();
  const sources: Source[] = Array.isArray(data.results)
    ? data.results
        .filter(
          (r: Source) =>
            r && typeof r.title === "string" && /^https?:\/\//i.test(r.url),
        )
        .map(({ title, url }: Source) => ({ title, url }))
    : [];
  if (!sources.length || typeof data.answer !== "string" || !data.answer.trim())
    throw new Error("No sourced answer");
  return { answer: data.answer.trim(), sources };
}
