# Getup

A personal digital closet that runs in the browser, made for iPhone and desktop.

- **Closet:** photograph a piece and it is cut out, ironed by AI, named and tagged. Browse by type, color,
  design, fabric, occasion, or how often you wear it.
- **Outfits:** lay pieces out by hand, shuffle, or ask the stylist. See the result on a mannequin.
- **Calendar:** log what you wore and plan ahead.

Everything runs on free plans. [SETUP.md](SETUP.md) puts it online, and [docs/DESIGN.md](docs/DESIGN.md)
explains how it looks and why.

## Working on it

```bash
npm install
npm run dev      # without Supabase settings, clothes are saved in the browser
npm test
npm run check    # formatting and types
```

| Folder                 | What is in it                                         |
| ---------------------- | ----------------------------------------------------- |
| `src/components`       | Screens and panels                                    |
| `src/hooks`, `src/lib` | State, and the rules for outfits, search and pictures |
| `src/store`            | Saving to Supabase, or to the browser                 |
| `src/styles`           | The design system, starting at `tokens.css`           |
| `api`, `server`        | Vercel functions that hold the AI keys                |
| `shared`               | What the website and the functions both use           |
| `supabase`             | Database tables and access rules                      |

Built with React, Vite, Supabase, Cloudflare Workers AI and Gemini.
