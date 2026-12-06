# Design

Source of truth for interface values. Code tokens live in `app/globals.css`; keep both in sync.

## Direction

Apple-like and neutral: grey ground, white (light) or raised grey (dark) grouped surfaces without borders,
one festive red for actions, green only for "done". The festive part lives in a few signature surfaces
(gift tag, wax seal, story slides) plus one quiet layer on every page (header garland, sparse snow on the ground),
not in the whole palette.

- Target: calm, premium, trustworthy about secrecy.
- Avoid: several accent colours on one screen, coloured avatars, borders around every block, emoji as icons, marketing filler.

## Color roles (oklch, `app/globals.css`)

| Role | Token | Light / dark | Use |
| --- | --- | --- | --- |
| Ground | `--background` | 0.965 0.004 286 / 0 0 0 | page (iOS grouped background / true black) |
| Surface | `--card` | 1 0 0 / 0.22 0.003 286 | one surface per object, no ring |
| Ink | `--foreground` | 0.22 0.005 286 / 0.98 0 0 | text |
| Muted ink | `--muted-foreground` | 0.52 0.01 286 / 0.71 0.01 286 | secondary text (>= 4.9:1 on ground and surface) |
| Fill | `--secondary`, `--muted`, `--accent` | neutral greys | secondary buttons, rows inside a surface, chips |
| Field border | `--input` | 0.66 0.01 286 / 0.53 0.01 286 | inputs, selects, outline buttons (>= 3:1 on surface) |
| Action | `--primary` | 0.53 0.21 25 / 0.58 0.21 25, white text | filled buttons, brand mark, active tab (white text >= 4.7:1) |
| Danger | `--destructive` | same red light / 0.7 0.19 22 dark | delete and errors, always as text or tint, never filled |
| Done | `--pine` | 0.52 0.14 150 / 0.78 0.17 150 | done badges (`bg-pine/15 text-pine`), progress, prices |
| Signature surfaces | `--wax`, `--ribbon` | deep red / deep green, white text | recipient hero, drawn card, story slides |
| Garland gold | `--gold` | 0.8 0.14 85 / 0.82 0.13 85 | garland bulb, gift-tag accents |
| Snow | `--snow` | 0.8 0.03 250 / white 45% | ground snow dots (decorative, no contrast requirement) |
| Winter horizon | `--hill-far`, `--fir-far`, `--hill-near`, `--fir-near`, `--fir-snow`, `--drift` | pale blue hills, mint spruces, white snow / near-black hills, deep pine, grey-blue snow | bottom landscape (decorative, behind content) |

Avatars without a photo are grey gradient monograms (zinc 500 to 600, white letter >= 4.8:1), as in Contacts.

## Dark theme (default)

`.dark` on `<html>`, chosen by the `theme` cookie (missing = dark), toggle in the profile and the guest footer.
True black ground, surfaces raised to 0.22, fills 0.27-0.30, as in iOS dark mode.

## Type

- One family: the system UI font (`-apple-system`, SF Pro on Apple devices, Segoe UI / Roboto elsewhere).
  No webfont download; all fallbacks carry Cyrillic including the Kazakh letters.
- Headings bold with `tracking-tight`; card titles 17px semibold (iOS headline).
- Scale: home h1 `text-4xl`/`sm:text-5xl`; page h1 `text-2xl` (gift tag h1 `text-3xl`); section h2 `text-xl`;
  body `text-base`; secondary `text-sm`; captions and tab labels `text-xs` (nothing smaller).

## Shape and spacing

- Radius base `--radius: 0.75rem`; surfaces `rounded-xl` with no ring or shadow (contrast with the ground is enough);
  signature surfaces (gift tag, story slides) `rounded-3xl`; fields `rounded-lg`; buttons and chips are capsules (`rounded-full`).
- Shadows only on the gift tag preview, the wax seal and the story card.
- Spacing on the 4px Tailwind grid: stacked surfaces `space-y-4`, form fields `space-y-4`, label to field `space-y-1.5`.

## Icons

lucide-react only, line icons at text size (`size-4`, empty states `size-6`), stroke 1.75–2,
always next to a text label or with an `sr-only` label. No emoji in UI chrome (Telegram texts may use them).

## Signature details

- Landing shows the same gift tag as a preview of what the giver sees, with snow kept inside it.
- Invite page (`/join/[code]`) is a gift tag: red seal over the top edge, dashed inner border, facts in one divided row.
- Header garland: a twisted green wire sags under the header; red, gold and pine bulbs (15px) hang from it every 22px on every page. Wire and bulbs are Blender renders (public/garland/*.webp, 4x density); halos are CSS.
- Winter horizon (`components/winter-ground.tsx`): two snowy ridges of flat spruce silhouettes with snow caps and a front drift, fixed to the bottom of the viewport behind the snow and all content (110–170px, raised above the bottom bar on phones). Static, generated from a fixed seed.
- Festive fall (`components/festive.tsx`): twelve gifts, candy canes, stars and baubles (26–36px) drift down behind the content, stars spin, the rest tumble; six on phones.
- Hanging baubles: from `lg` up, red, gold and pine glass balls on strings hang from the header into the side margins (4 per side at `2xl`), sway idly and swing with the garland on scroll.
- Snow falls inside the landing gift tag, the "draw done" ribbon card and the recipient wax hero, and sparsely on the page ground.
- Group page opens with a 3-stage strip (gathering, draw, gift day): done stages filled with a check, current stage ringed. Under it a live countdown to the draw (before it) or to gift day (after it), local midnight in Almaty; at zero the page refreshes so the due draw runs.
- Invite card: link, code, share, and a "Show QR code" disclosure (dark on white, 224px, downloadable SVG) for a room of people.
- After the draw the progress card ends with an "Anonymity check" note (muted surface, pine ShieldCheck): how many pair rows the user's own query returned (always 1).
- Header bell (44px, between the language select and the avatar) for signed-in users: primary badge with the unread count (9+), live over Realtime with a toast; /notifications lists the last 50 on one card surface, unread marked with a primary dot, all marked read on open.
- "Who I'd rather not draw" card (non-organizers, named groups, before the draw): up to two names as rows with a remove button, a select plus add button while fewer than two; muted line says only the user sees it.
- Bell toasts are skipped when the notice points at the chat that is already open; that chat reloads instead.
- Landing hero: a pill countdown to New Year (Almaty midnight) above the title; under the main action a secondary "Try it in a minute" button with a one-line hint.

## Controls and actions

- Touch targets: every button, field, select, tab and header/footer control is at least 44px tall (`h-11`).
  Button sizes: `default` and `sm` 44px, `lg` 48px for the one main action, `icon` 44px.
- One filled red capsule per screen. Everything else is a grey fill, outline or plain text.
  On the drawn card the main action is white on ribbon.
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

- Header: brand left; language select (globe, native `<select>`, saves on change) and profile/sign-in right, on every page.
- Help: `/help`, FAQ as native disclosures in one surface; linked from the guest footer and the profile.

- Group tabs: bottom tab bar on phones (< 640 px, safe-area padded, active tab = red text + tinted pill behind the icon); sticky pill row under the header from `sm` up.

## Motion

- Button press: `scale-[0.97]` on `:active` (`components/ui/button.tsx`).
- Snowfall (`.snow`): inside signature surfaces (landing gift tag, drawn card, recipient hero), always under the content layer; stops under `prefers-reduced-motion`.
- Ground snow (`.snow-ground`): fixed layer behind `main`, 48 s per cycle, visible only between opaque surfaces; static under reduced motion.
- Garland (`.garland`, components/garland.tsx): bulbs dim and their halos fade over 3.2 s, three colours out of phase; scrolling pushes the bulbs and a damped spring swings them back (max 22 deg, about 2 s). No swing and no glow loop under reduced motion.
- Festive fall: 21–33 s per item, linear, behind content; hanging baubles sway ±6 deg over 4–5.5 s. Both exist because the user asked for a livelier page; the fall is hidden and the sway stops under reduced motion.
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
