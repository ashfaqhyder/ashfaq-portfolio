export const avatars = {
  robot: "Pocket robot",
  cat: "Pixel cat",
  ghost: "Little ghost",
} as const;
export const movements = {
  still: "Stay in the corner",
  stroll: "Stroll along the bottom",
  explore: "Explore the page",
} as const;
export type Avatar = keyof typeof avatars;
export type Movement = keyof typeof movements;
export type HashSettings = { avatar: Avatar; movement: Movement };

export const defaults: HashSettings = { avatar: "robot", movement: "stroll" };
export const settingsUrl = "/api/admin/hash";
export const settingsChanged = "hash-settings-changed";

export function validSettings(value: unknown): value is HashSettings {
  return (
    !!value &&
    typeof value === "object" &&
    "avatar" in value &&
    typeof value.avatar === "string" &&
    Object.hasOwn(avatars, value.avatar) &&
    "movement" in value &&
    typeof value.movement === "string" &&
    Object.hasOwn(movements, value.movement)
  );
}
export async function loadHashSettings(
  signal: AbortSignal,
): Promise<HashSettings> {
  const response = await fetch(settingsUrl, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Couldn’t load HASH settings.");
  const settings = await response.json();
  if (!validSettings(settings)) throw new Error("Invalid HASH settings.");
  return settings;
}
