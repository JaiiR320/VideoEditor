# Theme tokens

- Source of truth for colors, radii, and shadows lives in `src/theme/tokens.ts`.
- `src/theme/index.ts` re-exports tokens so components can import from a single place.
- CSS variables in `src/index.css` are set from this palette; prefer semantic classes (`bg-background`, `text-foreground`, `border-border`, `bg-card`, `bg-accent`) instead of hard-coded hex or `bg-slate-*`.

## Palette (champagne / navy / blue grotto)
- Background/deep: `#0f1c22`
- Surface/navy: `#1a3239` / `#12242a` / `#233d47`
- Accent: `#1181c8` (hover: `#24a1ee`)
- Highlight: `#e7d5c2`
- Text: `#e8f1f6` (muted: `#9bb5c5`)
- Border/input: `#2c4a54`

## Usage notes
- Reach for ShadCN primitives first (buttons, inputs, dialogs) so they inherit the palette automatically.
- For custom panels/toolbars, prefer `bg-card`/`bg-secondary` with `border-border` and `text-foreground` or `text-muted-foreground`.
- When adding new colors, update `tokens.ts` first, then map to CSS variables if needed.
