# DESIGN.md: Asisstent CVsion (PRD v2.0.0 - Editorial Dossier Upgrade)

## Design Read
Reading this as: Local single-user AI CV evaluation and career dossier studio for professionals on Windows desktop, in a high-craft executive editorial workspace visual language, dial `ENERGY 2 / RHYTHM 3 / MOTION 2`.

## Dials
- **ENERGY: 2 (Balanced & Confident)**: Deep Navy (`#0F172A`) executive banners and Radial Score Gauges contrasted against crisp white surfaces (`#FFFFFF`), soft slate canvas (`#F8FAFC`), and warm semantic score indicators.
- **RHYTHM: 3 (Asymmetric & Varied)**: Every screen breaks away from repetitive flat boxes:
  - **Dashboard**: Full-width Deep Navy Executive Hero Showcase for the latest CV evaluation (with SVG radial score gauge), paired with a 3-metric KPI strip with score bars, an interactive history ledger, and a dark-accented Weighted Rubric Matrix.
  - **Analysis Result**: Editorial Dossier Header with SVG Radial Score Gauge, 8-Category Rubric Matrix with color-coded progress bars, Interactive Category Inspector, Side-by-Side Before/After Rewrite Cards with 1-click Copy buttons, and a structured ATS Diagnostic Checklist.
  - **CV Analyzer**: Two-column interactive PDF Dropzone Studio with visual step-by-step pipeline indicator (`Validasi PDF` -> `Ekstraksi Teks` -> `Evaluasi 8 Rubrik AI` -> `Skor Tertimbang`) and rich document cards.
  - **Job Matching**: Split studio pairing the Job Parameter Form with a radial Match Gauge and evidence-based Skill Comparison chips.
  - **History**: Filterable ledger with a visual Side-by-Side Comparison Bar Matrix (`Analisis A` vs `Analisis B`).
- **MOTION: 2 (Purposeful Radial Expansion & Hover Micro-Interactions)**: Smooth radial expansion when hovering the navigation orb (nodes bloom outward from the hub center with staggered timing, SVG spokes and target reticles highlight the hovered item), paired with CSS width/stroke transitions on SVG score rings and rubric bars, respecting `prefers-reduced-motion`.

## Identity Motif
- **Executive Score Gauge & Weighted Rubric Matrix**: Custom SVG circular score gauges (`0-100`) paired with weighted percentage pills (`20%`, `15%`, `10%`) and color-coded semantic progress bars (`#15803D` >=80, `#1D4ED8` 70-79, `#B45309` 60-69, `#B91C1C` <60).

## One-Line Purpose Log (R-31)
- **Color Palette (`#0F172A` Deep Navy, `#1D4ED8` Royal Blue, `#F8FAFC` Slate Canvas, `#FFFFFF` Surface, `#CBD5E1` Structural Border)**: Honors PRD Section 13.1 palette while creating strong figure-ground contrast between executive summary banners and detailed inspection cards (WCAG AA >= 4.5:1).
- **Typography (`Inter` for UI/editorial prose + `JetBrains Mono` / `ui-monospace` for scores, weights, and token counts)**: Separates qualitative AI evaluation prose from quantitative scoring metrics.
- **Layout (Full-Bleed 3-Zone Executive Studio Grid + Draggable Precision Orb-Hover 348px Radial Navigation Hub)**: Uses full-width (`w-full px-3 sm:px-4 lg:px-5`) edge-to-edge layout pairing the central workspace (`xl:col-span-8`) with a sticky Left Dossier Wing (`xl:col-span-2`) and a sticky Right Telemetry & 8-Rubric Wing (`xl:col-span-2`), while the 360-degree radial navigation hub can be freely dragged anywhere on screen (persisted in `localStorage` and operable via pointer drag or keyboard arrow keys) so it never obstructs underlying content (R-03, R-32).
- **Spacing (24px-32px main canvas padding, 20px-24px card padding, 16px grid gaps)**: Provides breathing room between dense CV evaluation text and rubric scores.
- **Cards & Elevation (1px `#CBD5E1` border with subtle `0 1px 2px rgba(15,23,42,0.04)` resting elevation on primary panels)**: Distinguishes interactive dossiers from the `#F8FAFC` background without floating shadow slop (R-12).
- **SVG Radial Score Gauge & Segmented Bars**: Enables instant visual comprehension of overall CV quality and 8-category rubric performance at a glance.
- **Icons (`lucide-react` functional glyphs paired with explicit text labels)**: Reinforces document status, ATS checks, and actions as specified in PRD Section 3.
