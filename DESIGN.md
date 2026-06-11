# Design System: Neobrutalist "Paper & Ink" DNA

This design system is a high-contrast, neobrutalist implementation of the **Paper & Ink** layout style. It features bold typography, solid black borders, flat offset shadows, and vibrant accent underlines/highlights.

---

## 1. Color Palette

Our core theme values map directly to variables:

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--canvas` | `#FFFFFF` | Main page canvas background |
| `--ink` | `#000000` | Primary text, titles, borders |
| `--wash` | `#F7F7F5` | Secondary container wash backgrounds |
| `--accent` | `#E04F38` | Highlight actions, active pills, alert triggers |
| `--disabled`| `#CCCCCC` | Inactive elements and disabled states |

---

## 2. Typography

- **Headings**: `Space Grotesk`, sans-serif (Bold, tracking-tight, uppercase details).
- **Interface Labels**: `Inter`, sans-serif (Medium/Regular weight, highly readable).
- **Technical/Metadata**: `JetBrains Mono`, monospace (Code blocks, dates, and minor labels).

---

## 3. Borders & Shadows

Neobrutalism relies on explicit borders and offset shadows rather than soft blurs.

*   **Borders**: Solid 1px or 2px black borders.
*   **Shadow Offset**: Flat offset shadow.
    ```css
    .neo-shadow {
      box-shadow: 8px 8px 0px 0px rgba(0, 0, 0, 1);
    }
    ```

---

## 4. Component Behaviors

*   **Primary Button**: White bg, 3px solid black border, bold uppercase text. Hover state shifts to `#000000` bg and `#FFFFFF` text.
*   **Peer Card**: 1px black border, 4px border-radius, white bg.
*   **Underlined Input**: Transparent background, border-bottom 2px black, no top/left/right borders. Focus sets border-bottom to `--accent`.
