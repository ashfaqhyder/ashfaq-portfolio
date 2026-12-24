import type { Avatar } from "./settings";
export type Face = "curious" | "wink" | "happy" | "thinking" | "sleepy";

export default function Robot({
  face,
  avatar = "robot",
}: {
  face: Face;
  avatar?: Avatar;
}) {
  const closed = face === "sleepy" || face === "happy";
  return (
    <svg
      data-avatar={avatar}
      data-expression={face}
      viewBox="0 0 64 72"
      aria-hidden="true"
      fill="currentColor"
      width="50"
      height="56"
    >
      {avatar !== "ghost" && (
        <path d="M21 46q10-6 22 0l4 13q1 5-4 4l-3-4v6q0 5-6 4l-2-2-2 2q-7 1-7-4v-6l-3 4q-5 1-4-4z" />
      )}
      <g
        transform={
          face === "curious"
            ? "rotate(-9 32 36)"
            : face === "thinking"
              ? "rotate(7 32 36)"
              : undefined
        }
      >
        {avatar === "robot" ? (
          <>
            <path d="M23 18 16 8l3-2 8 11z" />
            <circle cx="17" cy="7" r="4" />
            <rect x="5" y="29" width="6" height="11" rx="3" />
            <rect x="53" y="29" width="6" height="11" rx="3" />
            <rect
              x="10"
              y="16"
              width="44"
              height="33"
              rx="13"
              fill="var(--portfolio-background)"
              stroke="currentColor"
              strokeWidth="4"
            />
          </>
        ) : avatar === "cat" ? (
          <>
            <path
              d="M10 32 9 10 24 19Q32 16 40 19L55 10 53 34Q55 50 32 52 9 51 10 32Z"
              fill="var(--portfolio-background)"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="m5 36 10 1m-9 5 9-2m34-3 10-1m-10 4 9 2"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M8 40Q8 12 32 12T56 40L58 60Q58 65 52 62L46 58 39 65 32 59 24 66 18 59 10 63Q6 65 7 58Z"
            fill="var(--portfolio-background)"
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
        )}
        {closed ? (
          <path
            d={
              face === "sleepy"
                ? "M18 32q4 3 8 0m12 0q4 3 8 0"
                : "M18 34q4-7 8 0m12 0q4-7 8 0"
            }
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : (
          <>
            <ellipse cx={face === "thinking" ? 24 : 22} cy="31" rx="3" ry="5" />
            {face === "wink" ? (
              <path
                d="m38 30 7 3-7 2"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              />
            ) : (
              <ellipse
                cx="42"
                cy={face === "thinking" ? 28 : 31}
                rx="3"
                ry="5"
              />
            )}
          </>
        )}
        {face !== "sleepy" && (
          <path
            d={
              face === "happy"
                ? "M23 38q9 15 18 0Z"
                : face === "wink"
                  ? "M26 39q7 7 13-1"
                  : face === "thinking"
                    ? "m30 41 8-2"
                    : "M28 39q4 4 8 0"
            }
            fill={face === "happy" ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
        {face === "sleepy" && <ellipse cx="32" cy="40" rx="2" ry="3" />}
      </g>
    </svg>
  );
}
