# Design

Source of truth for interface values. Code tokens live in `app/globals.css`; keep both in sync.

## Direction

A paper gift tag tied with ribbon and sealed with wax. Warm paper is the ground, wine red marks
only the main action and the key moments, pine green is the ribbon for secondary states.

- Target: calm, festive, trustworthy about secrecy.
- Avoid: solid red screens, emoji as icons, marketing filler, decorative icon tiles.

## Color roles (oklch, `app/globals.css`)

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| Paper (page) | `--background` | 0.965 0.014 80 | page ground; cream comes from the gift-tag concept |
| Card | `--card` | 0.995 0.004 85 | one surface per object |
| Ink | `--foreground` | 0.24 0.025 30 | text |
| Muted ink | `--muted-foreground` | 0.46 0.025 40 | secondary text (≥ 4.5:1 on paper) |
| Wax (accent) | `--primary` | 0.42 0.13 15 | primary buttons, brand, active tab, key steps |
| Ribbon | `--secondary` / `--secondary-foreground` / `--pine` | 0.93 0.03 160 / 0.34 0.07 160 / 0.4 0.08 160 | secondary buttons, done states, prices |
| Wax / ribbon surfaces | `--wax`, `--ribbon` (+ `-foreground`) | light = primary/pine; dark 0.36 0.1 15 / 0.34 0.065 160 | large accent surfaces: drawn card, recipient hero, story slides |
| Gold | `--gold` | 0.8 0.14 85 | progress bar only |

## Dark theme (default)

Winter night: `.dark` on `<html>`, chosen by the `theme` cookie (missing = dark), toggle in the footer. Ground oklch(0.19 0.025 255), cards 0.24, ink 0.95 warm. Primary is lifted to 0.72 with dark ink on it so wine text stays readable on the night ground; large surfaces use the deep `--wax`/`--ribbon` instead.

## Type

- Headings (`h1`, `h2`, card titles): Lora 600/700, `font-heading`. Chosen over Playfair (no
  cyrillic-ext, so no Kazakh letters) and Unbounded (too loud for a private exchange).
- Body and UI: Nunito, subsets latin + cyrillic + cyrillic-ext.
- Scale: home h1 `text-4xl`/`sm:text-5xl`; page h1 `text-2xl`–`text-3xl`; section h2 `text-xl`;
  body `text-base`; secondary `text-sm`; tab labels `text-xs`/`sm:text-sm`.

## Shape and spacing

- Radius base `--radius: 0.9rem`; cards `rounded-2xl`/`rounded-3xl`, buttons `rounded-lg`, pills `rounded-full`.
- Tailwind spacing scale; groups `space-y-4`, page sections `space-y-12` on the home page.

## Icons

lucide-react only, line icons at text size (`size-4`, empty states `size-6`), stroke 1.75–2,
always next to a text label or with an `sr-only` label. No emoji in UI chrome (Telegram texts may use them).

## Signature details

- Invite page (`/join/[code]`) is a gift tag: wine-red seal over the top edge, dashed inner border, facts in one divided row.
- Group page opens with a 3-stage strip (gathering, draw, gift day): done stages filled with a check, current stage ringed.

## Navigation

- Group tabs: bottom tab bar on phones (< 640 px, safe-area padded, active tab = wine text + tinted pill behind the icon); sticky pill row under the header from `sm` up.

## Motion

- Button press: `scale-[0.97]` on `:active` (`components/ui/button.tsx`).
- Snowfall (`.snow`): slow ambient layer from the winter concept, stops under `prefers-reduced-motion`.
- Reveal page is a story sequence (intro, one pair per slide, outro list): giver enters from above, receiver from below, 420 ms, slides alternate wax/ribbon colour; reduced motion uses a 200 ms fade. Tap right/left or arrow keys; no auto-advance.
