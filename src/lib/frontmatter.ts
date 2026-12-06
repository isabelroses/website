import { parse } from "yaml";

// the frontmatter fields the post-build check needs, read with a real yaml
// parser so inline lists and quoted values work. relative imports only:
// scripts/check-dist.ts runs this under plain node
export interface PostMeta {
  id: string;
  image?: string;
  tags: string[];
  draft: boolean;
  archived: boolean;
}

export function postMeta(id: string, source: string): PostMeta {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  if (!match) throw new Error(`${id}: no frontmatter`);
  const data = (parse(match[1]) ?? {}) as Record<string, unknown>;
  const tags = Array.isArray(data.tags)
    ? data.tags.map(String)
    : typeof data.tags === "string"
      ? [data.tags]
      : [];
  return {
    id,
    ...(typeof data.image === "string" ? { image: data.image } : {}),
    tags,
    draft: data.draft === true,
    archived: data.archived === true,
  };
}
