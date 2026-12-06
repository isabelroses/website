// what a post's care label says, read from the post itself. see CareLabel.astro

export type CareSymbol = "wash" | "iron" | "dry" | "bleach";

export interface CareLabel {
  // "72% prose · 28% code"
  fibres: string;
  // "nix · nixos", or nothing for an untagged post
  contains: string;
  care: { symbol: CareSymbol; text: string }[];
  // "2024·03", from the publish date
  lot: string;
  // "12·03·25", from the last update, if there was one
  pressed?: string;
}

interface Input {
  body: string;
  minutes: number;
  tags: string[];
  date: Date;
  updated?: Date;
  archived?: boolean;
}

const FENCE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm;
const two = (n: number) => String(n).padStart(2, "0");

// how much of the post is fenced code, by characters, against everything else
export function codeShare(body: string): number {
  const total = body.trim().length;
  if (total === 0) return 0;
  const code = (body.match(FENCE) ?? []).join("").length;
  return Math.round((code / total) * 100);
}

export function careLabel(post: Input): CareLabel {
  const code = codeShare(post.body);
  const fibres =
    code === 0 ? "100% prose" : `${100 - code}% prose · ${code}% code`;

  // the care instructions, a line or three, in the order a label lists them:
  // how long it takes, then what it needs, then any warning
  const care: CareLabel["care"] = [
    {
      symbol: "wash",
      text:
        post.minutes <= 3
          ? `a quick ${post.minutes} min read`
          : `read in about ${post.minutes} mins`,
    },
  ];
  if (post.minutes >= 15) care.push({ symbol: "dry", text: "best with tea" });
  if (code >= 25) care.push({ symbol: "iron", text: "keep a terminal nearby" });
  if (post.archived)
    care.push({ symbol: "bleach", text: "may have shrunk in the wash" });

  return {
    fibres,
    contains: post.tags.join(" · "),
    care,
    lot: `${post.date.getUTCFullYear()}·${two(post.date.getUTCMonth() + 1)}`,
    pressed: post.updated
      ? `${two(post.updated.getUTCDate())}·${two(post.updated.getUTCMonth() + 1)}·${String(post.updated.getUTCFullYear()).slice(-2)}`
      : undefined,
  };
}
