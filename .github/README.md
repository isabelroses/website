# [isabelroses.com](https://isabelroses.com)

![SEO](seo.png)

## Development

To get started, clone the repository and install the dependencies:

```bash
git clone https://github.com/isabelroses/website
cd website

# Install dependencies (rejoice, nix users)
nix develop # if you have nix installed, not a requirement

# Install dependencies
pnpm install --frozen-lockfile

# Build the site and Pagefind search index
pnpm run build

# Start the development server
just run

# Or without just
pnpm run dev
```

Run `pnpm run build` again after changing blog posts to refresh the search index.

### License

- All code is licensed under:
  [MIT](https://opensource.org/licenses/MIT)
- All blog posts are licensed under:
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
