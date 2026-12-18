alias b := build
alias r := run
alias u := update

# build output path
prefix := "dist"

default: build

build:
  pnpm run build

run:
  pnpm run dev

nix:
  nix build -L

update:
  pnpm upgrade

install:
  mkdir -p "{{ prefix }}"
  cp -r dist/* "{{ prefix }}"

# refresh the github star counts shown on /work
stars:
  node scripts/update-stars.ts

# refresh the machines and services shown on /fleet from the dotfiles
fleet:
  node scripts/update-fleet.ts

# refresh "on repeat" on /listening from the last 30 days of plays
listening:
  node scripts/update-listening.ts

# refresh /work/nixpkgs from github: maintained packages, recent merged prs
nixpkgs:
  node scripts/update-nixpkgs.ts

# write /listening/<year> from a year of plays (this year unless one's given)
wrapped year="":
  node scripts/update-wrapped.ts {{year}}

# refresh "lately in the coven" on /friends from friends' feeds
coven:
  node scripts/update-coven.ts

# write each look's colour story into its yaml (after adding a look)
palettes:
  node scripts/update-palettes.ts

# refresh the uptime shown beside each service on /fleet from gatus
uptime:
  node scripts/update-uptime.ts

# every weekly snapshot at once, as the scheduled job runs them. one that
# fails (a flaky pds, github rate limits) doesn't stop the rest; fleet goes
# before uptime, which reads its service list, and palettes reads each new
# look's photo for its palette. through january, last year's wrapped is
# topped up too, so its last days are counted and it's marked complete
refresh:
  -node scripts/update-stars.ts
  -node scripts/update-fleet.ts
  -node scripts/update-nixpkgs.ts
  -node scripts/update-listening.ts
  -if [ "$(date -u +%m)" = 01 ]; then node scripts/update-wrapped.ts "$(($(date -u +%Y) - 1))"; fi
  -node scripts/update-wrapped.ts
  -node scripts/update-uptime.ts
  -node scripts/update-coven.ts
  -node scripts/update-palettes.ts
