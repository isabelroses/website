import { PROJECT_LIST, type ProjectSource } from "@data/work";
import { SNAPSHOTS } from "@lib/snapshot";
import { repoSlug } from "@lib/stars";

// the projects as the site shows them: data/work's list, each with its star
// count from the weekly snapshot (none counted yet is 0)
export interface Project extends ProjectSource {
  stars: number;
}

export const PROJECTS: Project[] = PROJECT_LIST.map((p) => ({
  ...p,
  stars: SNAPSHOTS.stars.stars[repoSlug(p.repo) ?? ""] ?? 0,
}));
