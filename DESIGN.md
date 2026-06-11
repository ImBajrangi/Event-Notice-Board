# Design System: College Event Notice Board (Stitch DNA)

This document serves as our design system blueprint. We use a dark-mode-first premium layout with glassmorphic cards, vivid gradient accents, and optimized performance components.

---

## 1. Color Palette

We utilize harmonious HSL colors for a cohesive and high-fidelity appearance.

| Token | HSL / Hex | Usage |
| :--- | :--- | :--- |
| `--bg-main` | `hsl(220, 20%, 6%)` | Main dark background |
| `--bg-card` | `rgba(255, 255, 255, 0.03)` | Frosted glass card background |
| `--border-glass` | `rgba(255, 255, 255, 0.08)` | Subtle card/element border |
| `--text-primary` | `hsl(210, 20%, 98%)` | High-contrast body & titles |
| `--text-secondary`| `hsl(215, 15%, 75%)` | Subtitles and meta information |
| `--accent-blue` | `hsl(210, 100%, 60%)` | Interactive actions, primary links |
| `--accent-purple`| `hsl(270, 95%, 65%)` | Featured event indicator |
| `--accent-amber` | `hsl(38, 95%, 55%)` | Urgent notices / dates |
| `--category-academic` | `hsl(200, 80%, 45%)` | Academic tags |
| `--category-cultural` | `hsl(330, 80%, 55%)` | Cultural tags |
| `--category-sports` | `hsl(145, 65%, 45%)` | Sports tags |
| `--category-tech` | `hsl(260, 75%, 55%)` | Technical/Coding tags |
| `--category-career` | `hsl(45, 85%, 45%)` | Career/Placement tags |

---

## 2. Glassmorphic Cards

To create a premium glassmorphic feel:

```css
.glass-panel {
  background: var(--bg-card);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--border-glass);
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.4);
  border-radius: 16px;
}
```

---

## 3. Typography

- **Font Family**: `Outfit`, sans-serif (fetched from Google Fonts).
- **Scale**:
  - `h1`: `2.25rem` (36px) — Page main header.
  - `h2`: `1.5rem` (24px) — Sections, modal headings.
  - `h3`: `1.125rem` (18px) — Card titles.
  - `body`: `0.95rem` (15.2px) — Descriptions.
  - `meta`: `0.8rem` (12.8px) — Date, location tags.

---

## 4. Micro-Animations & Interactivity

* **Hover Grow**: Scale cards up by `1.02` with a `cubic-bezier(0.16, 1, 0.3, 1)` transition for a tactile response.
* **Accent Glow**: Dynamic shadow glows on featured cards.
* **Smooth Toggles**: Dark/Light transitions using CSS Custom Properties.

---

## 5. Performance Guidelines

* **Layout Shift Prevention**: Set explicit aspect ratios and sizes for cards and images.
* **Rendering Optimization**: Apply `content-visibility: auto` on notice list cards to ensure smooth scrolling even with hundreds of notices on low-end devices.
* **Zero layout thrashing**: Keep flexbox alignments and CSS transitions restricted to GPU-accelerated properties (`transform`, `opacity`).
