// refreshes src/data/coven.json for "lately in the coven" on /friends: each
// friend's newest post from the past year, found through their own site's
// feed. a friend whose site or feed doesn't answer is just left out.
import { fetchCoven } from "../src/lib/coven.ts";
import { FRIENDS } from "../src/data/friends.ts";
import { warn, writeSnapshot } from "./lib/snapshot.ts";

const { posts, warnings } = await fetchCoven(FRIENDS, fetch);
await writeSnapshot("coven", { posts });
warn(warnings);
console.log(
  `coven: ${posts.length} recent posts from ${FRIENDS.length} friends`,
);
