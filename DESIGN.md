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
| Muted ink | `--muted-foreground` | 0.46 0.025 40 | secondary text (6.5:1 on paper) |
| Field border | `--input` | light 0.62 0.025 60 / dark 0.56 0.03 255 | input, textarea, select, outline button edge (≥ 3:1 on card) |
| Danger | `--destructive` | light 0.52 0.2 27 / dark 0.7 0.19 22 | delete actions and errors (≥ 5:1 on card) |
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
- Scale: home h1 `text-4xl`/`sm:text-5xl`; page h1 `text-2xl` (gift tag h1 `text-3xl`); section h2 / key
  titles `text-xl`; card titles `text-base`–`text-lg`; body `text-base`; secondary `text-sm`;
  captions and tab labels `text-xs` (nothing smaller). Headings and names shown as titles use the heading face, weight 600/700 (Lora has no 800).

## Shape and spacing

- Radius base `--radius: 0.9rem`; cards and card-like blocks `rounded-xl` with `ring-1 ring-foreground/10`;
  only the signature surfaces (gift tag, story slides) get `rounded-3xl`; buttons and fields `rounded-lg`; pills `rounded-full`.
- Depth comes from rings, not shadows. Shadows only on the wax seal and the story card.
- Spacing on the 4px Tailwind grid: stacked cards `space-y-4`, form fields `space-y-4`, label to field `space-y-1.5`,
  home sections `space-y-12`.

## Icons

lucide-react only, line icons at text size (`size-4`, empty states `size-6`), stroke 1.75–2,
always next to a text label or with an `sr-only` label. No emoji in UI chrome (Telegram texts may use them).

## Signature details

- Invite page (`/join/[code]`) is a gift tag: wine-red seal over the top edge, dashed inner border, facts in one divided row.
- Group page opens with a 3-stage strip (gathering, draw, gift day): done stages filled with a check, current stage ringed.

## Controls and actions

- Touch targets: every button, field, select, tab and header/footer control is at least 44px tall (`h-11`).
  Button sizes: `default` and `sm` 44px, `lg` 48px for the one main action, `icon` 44px.
- One filled wine button per screen. Everything else is secondary (ribbon tint), outline or ghost.
  On the drawn card the main action is paper on ribbon.
- Mobile: the main action is full width and sits at the end of its card, near the thumb. From `sm` up, save buttons shrink to content width.
- Confirm rows: cancel first, the committing action last and wider (cancel left, confirm right).
- Destructive actions: ghost or tinted danger, never filled, behind `confirm()` or a second step.

## States

- Empty: one plain sentence saying what is missing and, when the user can fix it, the action that fixes it (groups list).
- Loading: group tabs show card-shaped skeletons (`app/g/[id]/loading.tsx`), pulse only under `motion-safe`.
- Error: inline `role="alert"` under the form for validation; `app/error.tsx` for crashes with one retry button.

## Copy

- Russian first, short, sentence case. Labels say the action ("Собрать группу", "Провести жеребьёвку"), never "Начать", "Get started".
- No narration ("Здесь вы можете…"), no hints inside placeholders, no "+" in labels (use the Plus icon).
- Exclamation marks only at the two festive moments: the draw card and the reveal outro.
- The dash appears only where Russian grammar needs it (dropped copula), never as a decorative pause.
- Errors say what happened and what to do, without "извините" or blame (GOV.UK, NN/g).

## Navigation

- Group tabs: bottom tab bar on phones (< 640 px, safe-area padded, active tab = wine text + tinted pill behind the icon); sticky pill row under the header from `sm` up.

## Motion

- Button press: `scale-[0.97]` on `:active` (`components/ui/button.tsx`).
- Snowfall (`.snow`): slow ambient layer from the winter concept, stops under `prefers-reduced-motion`.
- Reveal page is a story sequence (intro, one pair per slide, outro list): giver enters from above, receiver from below, 420 ms, slides alternate wax/ribbon colour; reduced motion uses a 200 ms fade. Tap right/left or arrow keys; no auto-advance.

## Rules from major design systems

- Touch target 44x44 pt minimum ([Apple HIG, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)); Material asks 48dp; WCAG 2.2 AA floor is 24x24 CSS px ([SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)). We use 44.
- Contrast: text 4.5:1, large text and UI boundaries 3:1 (WCAG 2.2 SC 1.4.3, [1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).
- "Each screen should contain a single prominent button" ([Material 3, Buttons](https://m3.material.io/components/all-buttons)); filled > tonal > outlined > text. One primary per page ([NHS / GOV.UK buttons](https://service-manual.nhs.uk/design-system/components/buttons)).
- Primary position follows the group alignment: right in dialogs and focused flows, cancel before confirm ([Atlassian](https://atlassian.design/components/button/usage), [Carbon](https://carbondesignsystem.com/components/button/usage/), [Polaris page actions](https://polaris.shopify.com/components/page-actions)). On phones: full width, at the end of the task.
- Color roles, not raw colors: primary / on-primary, secondary container / on-secondary-container, surface, outline ([Material 3 color roles](https://m3.material.io/styles/color/roles)).
- Spacing on a 4px base, 8px rhythm ([Fluent 2 layout](https://fluent2.microsoft.design/layout), [Material 3 spacing](https://m3.material.io/styles/spacing/overview)). Type ramp with fixed steps (Fluent: 12 / 14 / 16 / 20 / 24 / 28 / 32).
- Errors next to the field, plain language, say how to fix it; don't clear the form ([NN/g error messages](https://www.nngroup.com/articles/error-message-guidelines/)). Sentence-case labels, no disabled-button-as-validation (GOV.UK).
- Empty states explain the status and offer a direct path ([Carbon empty states](https://www.carbondesignsystem.com/building-blocks/core/patterns/empty-states), NN/g). Heuristics: visible status, user control (cancel), minimalism ([NN/g 10 heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)).

## Generic-template patterns to avoid

Sources: template-pattern audits by [925studios](https://www.925studios.co), [noqode](https://www.noqode.fr), [sitepeel](https://sitepeel.dev) and the [dev.to](https://dev.to) "purple gradient problem" checklist; writing-pattern data from [Pangram](https://www.pangram.com).

- [ ] Purple / indigo-to-pink gradients, gradient headline text, blurred glow orbs.
- [ ] Glass panels everywhere (blur only on the sticky header and tab bar, where content scrolls under).
- [ ] Emoji as icons in headings, buttons or lists; sparkle icons; a pill badge above the h1.
- [ ] Icon in a rounded square above every card; three identical feature cards; hero, three cards, CTA skeleton.
- [ ] Same radius and soft shadow on everything; cards inside cards.
- [ ] Everything centered, including long text and forms.
- [ ] One sans for everything with no second voice.
- [ ] Narration and over-explaining helper text ("Здесь вы можете…"), hints stuffed into placeholders.
- [ ] Generic CTAs ("Начать бесплатно", "Get started"), vague slogans, fake stats, invented social proof, filler.
- [ ] Exclamation marks on every toast, decorative em dashes, Title Case Labels.
- [ ] Meaningless badges; several filled buttons competing on one screen.
- [ ] Off-scale sizes (10px text, 28px buttons), mixed spacing values, animation on every block.
