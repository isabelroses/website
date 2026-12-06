import { DOTFILES } from "@data/site";

// what i use day to day, read off my dotfiles: every entry links to the file
// that sets it up, so the list can't claim anything the config doesn't do
const file = (path: string) => `${DOTFILES}/blob/HEAD/${path}`;

export interface Use {
  name: string;
  note: string;
  href: string;
}

export const USES: { group: string; items: Use[] }[] = [
  {
    group: "system",
    items: [
      {
        name: "nixos and nix-darwin",
        note: "every machine i can declare, declared in one flake",
        href: DOTFILES,
      },
      {
        name: "izlix",
        note: "lix, a fork of nix, with a few patches of my own",
        href: file("flake.nix"),
      },
      {
        name: "home-manager",
        note: "the same user setup on every machine",
        href: file("home/isabel/default.nix"),
      },
      {
        name: "sops-nix",
        note: "secrets committed encrypted, decrypted where they're needed",
        href: file("home/isabel/sops.nix"),
      },
    ],
  },
  {
    group: "desktop",
    items: [
      {
        name: "hyprland",
        note: "the window manager, configured in lua",
        href: file("home/isabel/hyprland/config.lua"),
      },
      {
        name: "quickshell",
        note: "the bar and widgets",
        href: file("home/isabel/quickshell.nix"),
      },
      {
        name: "vicinae",
        note: "the launcher",
        href: file("home/isabel/vicinae"),
      },
    ],
  },
  {
    group: "terminal",
    items: [
      {
        name: "ghostty",
        note: "the terminal",
        href: file("home/isabel/ghostty.nix"),
      },
      {
        name: "fish",
        note: "the shell, with starship for the prompt",
        href: file("home/isabel/fish.nix"),
      },
      {
        name: "atuin, zoxide, fzf",
        note: "history, jumping around, finding things",
        href: file("home/isabel/atuin.nix"),
      },
      {
        name: "eza, bat, ripgrep, fd",
        note: "the nicer ls, cat, grep and find",
        href: file("home/isabel/eza.nix"),
      },
      {
        name: "direnv",
        note: "each project's dev shell loads as i cd in",
        href: file("home/isabel/direnv.nix"),
      },
    ],
  },
  {
    group: "editing",
    items: [
      {
        name: "neovim",
        note: "my config, packaged as its own flake (izvim)",
        href: "https://github.com/isabelroses/nvim",
      },
      {
        name: "jujutsu",
        note: "version control, on top of git",
        href: file("home/isabel/jj.nix"),
      },
      {
        name: "lazygit and gh",
        note: "for when i do touch git directly",
        href: file("home/isabel/lazygit.nix"),
      },
    ],
  },
  {
    group: "look",
    items: [
      {
        name: "catppuccin mocha",
        note: "with the pink accent, everywhere it'll go",
        href: file("home/isabel/catppuccin.nix"),
      },
      {
        name: "berkeley mono",
        note: "the font in every terminal and editor",
        href: file("home/isabel/fonts.nix"),
      },
    ],
  },
];
