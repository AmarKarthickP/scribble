# Scribble — Competitive Benchmark, Gap Analysis, Architecture & Implementation Plan

> **Goal:** Evolve the Scribble prototype into a **flagship, MIT-licensed, open-source flowchart & visual workspace** built natively on **Frappe v16 + Vue 3 + Tailwind + Frappe UI + TypeScript** — combining the best UX of **Zoho Vani**, **Vexlio**, **Whimsical**, **Lucidchart**, and **Eraser.io**, with Frappe-native integrations that external SaaS tools cannot offer.

---

## 1. Strategic Positioning & Opportunity

From researching the Frappe Cloud Marketplace, there is currently only **one** notable whiteboard app listed: **Awesome Whiteboard** (a wrapper around `tldraw.dev`, which is React-based and carries commercial embedding license constraints).

There is **no flagship, native Vue 3 + Frappe UI, MIT-licensed flowchart & diagramming platform** on the Frappe Cloud Marketplace. This gives Scribble a clear lane to stand out:

| Dimension | Zoho Vani / Vexlio / Lucidchart / Whimsical | Awesome Whiteboard (`tldraw`) | **Scribble (Target Positioning)** |
| :--- | :--- | :--- | :--- |
| **License & Ownership** | Freemium / Closed SaaS (seat limits, doc caps) | Source-available / commercial SDK rules | **100% Open Source (MIT), self-hosted** |
| **Data Sovereignty** | Vendor cloud | Frappe DB (embedded blob) | **Native Frappe DocTypes, permissions & history** |
| **UI & Stack** | Proprietary web apps | React wrapper inside Desk | **Native Vue 3 + Tailwind + `frappe-ui` + TS** |
| **Diagram Precision** | Strong (Vexlio, Lucidchart) | Sketch/whiteboard focused | **Both precision flowcharts & freeform whiteboards** |
| **Ecosystem Moat** | Zoho Projects/Sprints (Vani), Atlassian (draw.io) | None | **Live Frappe DocTypes, Workflows, ERDs, Tasks & Socket.IO** |

---

## 2. Modern Online Flowchart Apps Landscape

We benchmarked **10 modern visual tools** across four archetypes, plus the two dominant **Diagrams-as-Code** standards:

### A. Visual Collaboration & Precision Hybrids (Your Primary References)
1. **Zoho Vani** — Infinite canvas using a *Space + Zone* model, flowcharts/mind maps/wireframes, **Vani AI** prompt-to-diagram, **Flows** (slide-like presentation mode over the canvas), **Kits** (reusable libraries), live cursors, comments/mentions/pins, voting/timers, video *Catchups*, and deep Zoho Projects/Sprints task conversion. Freemium (free capped at 4 users, 3 kits, 1-month history).
2. **Vexlio** — Precision browser-based technical diagrammer. Standout signatures: **smart snapping & numeric precision controls**, auto-attached smart connectors, **live-edit vector LaTeX equations** stored natively inside diagrams, **interactive pop-up notes & sub-diagrams** (click any node to inspect rich text, images, code, or nested diagrams without cluttering the master view), frictionless read-only share links, and crisp vector SVG/PDF/PNG export.

### B. Precision & Enterprise Diagramming
3. **Lucidchart** — Enterprise standard for formal flowcharts, BPMN, UML, ERDs, and cloud icons. Standouts: hover quick-add handles, smart swimlanes/containers (moving a lane moves children), obstacle-avoiding orthogonal connectors, data-linking shapes to live sheets/metrics, Visio import, and full style/arrange panels. Tight free cap (3 documents).
4. **draw.io (diagrams.net)** — Apache 2.0 open-source benchmark for technical accuracy, massive stencil libraries, offline desktop support, Git/XML storage, and Confluence/VS Code embeds. Weakness: dated, dense UI and weak built-in real-time collaboration UX.

### C. Speed-First & Developer-First Modern Tools
5. **Whimsical** — Gold standard for **low-friction flowchart UX**: keyboard-first creation (`Tab`/`Enter`/arrows), instant hover quick-add handles, opinionated tidy auto-alignment, minimal chrome, unified flowcharts + wireframes + mind maps + sticky notes. Freemium item cap.
6. **Eraser.io** — Developer-first technical documentation blending canvas + markdown docs + **Diagrams-as-Code DSL** + **DiagramGPT** powered by deterministic layout engines (ELK-style) so nodes never overlap awkwardly.

### D. Open-Source Canvas & Sketch Leaders
7. **Excalidraw** (MIT) — Instant-load whiteboard, beloved hand-drawn aesthetic (`rough.js`), smart arrow binding, Mermaid-to-Excalidraw import, E2EE live collab, JSON/SVG/PNG export, huge community stencil libraries. Weakness: informal aesthetic, limited formal swimlane/precision tooling.
8. **tldraw** (Source-available / custom commercial license) — Best-in-class 60fps infinite canvas feel, shape-binding geometry, local-first snapshot/sync architecture, minimal chrome. Weakness: React-only SDK and non-MIT embedding terms.
9. **Miro & FigJam** — Enterprise workshop benchmarks: sticky notes, reactions, timers, voting, follow-me cursors, polished multiplayer presence, template ecosystems, and smart grouping/frames. Weakness: noisy/cluttered for precision flowcharting, pricey per seat.
10. **AFFiNE** (MIT) — Unified local-first *docs + edgeless infinite canvas* workspace; proves the value of attaching structured rich notes/documents directly to spatial diagrams.
11. **Mermaid (MIT) & D2 (MPL 2.0)** — Declarative text-to-diagram engines for version-controlled, auto-laid-out flowcharts, sequence diagrams, and ERDs.

---

## 3. Feature Comparison Matrix

Legend: **✅ Strong / Built-in** · **◐ Partial / Basic / Plugin** · **❌ Missing / Weak**

| Capability | Scribble *(Current)* | Zoho Vani | Vexlio | Lucidchart | Whimsical | Eraser.io | draw.io | Excalidraw | tldraw | Miro / FigJam | AFFiNE |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Infinite Canvas Pan + Zoom** | ◐ Pan only | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Shape Library (ISO Flowchart)** | ✅ 80 shapes | ✅ | ✅ | ✅ Huge | ◐ Curated | ✅ Cloud/Tech | ✅ Huge | ◐ Libs | ◐ Basic | ✅ | ◐ Basic |
| **Smart Attached Connectors** | ❌ Raw x/y | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Obstacle-Avoiding Routing & Bends** | ❌ MidX only | ◐ | ✅ | ✅ | ✅ | ✅ | ✅ | ◐ | ◐ | ◐ | ◐ |
| **Connector Labels & Jump-Overs** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ◐ | ✅ | ◐ |
| **Inline Text Inside Shapes** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Quick-Add Handles & Keyboard Flow** | ❌ | ✅ | ◐ | ✅ | ✅ Best | ◐ | ✅ | ◐ | ◐ | ✅ | ◐ |
| **Smart Guides, Snap & Spacing** | ❌ | ✅ | ✅ Best | ✅ | ✅ | ◐ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Multi-Select, Group & Rotate** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Frames / Smart Swimlanes** | ◐ Visual box | ✅ Zones | ◐ | ✅ Best | ◐ | ◐ Subnets | ✅ | ◐ Frames | ◐ Frames | ✅ | ✅ |
| **Auto-Layout (Dagre / ELK)** | ❌ | ◐ | ◐ | ✅ | ✅ | ✅ ELK | ◐ | ◐ Mermaid | ❌ | ◐ | ❌ |
| **Format Panel (Style/Text/Arrange)** | ◐ Font only | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Freehand Pen & Sticky Notes** | ❌ Dead tab | ✅ | ◐ | ◐ | ✅ | ◐ | ◐ | ✅ | ✅ | ✅ | ✅ |
| **Hand-Drawn / Sketch Mode** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ◐ | ✅ Best | ◐ | ❌ | ❌ |
| **Native Live LaTeX Equations** | ❌ | ❌ | ✅ Best | ❌ | ❌ | ❌ | ◐ | ❌ | ❌ | ❌ | ◐ |
| **Pop-up Notes / Sub-Diagrams** | ❌ | ◐ Pins | ✅ Best | ◐ Links | ◐ | ◐ Docs | ◐ Pages | ◐ Links | ❌ | ◐ | ✅ Docs |
| **Diagrams-as-Code (Mermaid/DSL)** | ❌ | ❌ | ❌ | ◐ Import | ◐ Import | ✅ Best | ◐ Import | ✅ Import | ❌ | ◐ | ❌ |
| **Presentation / Flows Mode** | ❌ | ✅ Flows | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Export (SVG/PNG/PDF/JSON)** | ❌ | ✅ | ✅ Vector | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Persistence, Share & Version History** | ❌ Stub | ✅ | ✅ | ✅ | ✅ | ✅ | ◐ Cloud | ◐ Plus | ◐ Sync | ✅ | ✅ |
| **Live Cursors, Comments & Collab** | ❌ Unused io | ✅ + Video | ◐ Share | ✅ | ✅ | ✅ | ◐ | ✅ E2EE | ✅ | ✅ Best | ✅ |
| **Frappe / ERPNext Native Integration** | ◐ Skeleton | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Open Source (MIT / Permissive)** | ✅ MIT | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ Apache | ✅ MIT | ◐ Custom | ❌ | ✅ MIT |

---

## 4. Deep Gap Analysis of Current Scribble Prototype

### What Scribble Already Does Well (Keep & Build Upon)
- Clean **Frappe v16** (`16.66.0`) + **Vue 3.5 + Vite 8 + Pinia 2 + Tailwind 3 + `frappe-ui` (`1.0.0-rc.2`) + TypeScript 5.8** foundation.
- Well-structured, extensible registry pattern:
  - **80 shapes** across 4 categories: `basic` (20), `block-arrows` (26), `flowchart` (28 full ISO 5807 symbols), `equation` (6).
  - **23 connectors** across 4 categories: `lines` (5), `straight` (6), `elbow` (6), `curved` (6).
  - **14 frames** across 4 categories: `custom` (2), `presentation` (5), `devices` (4), `social` (3).
  - **12 text presets** across 3 categories (`headings`, `body`, `blocks`) + **25 font definitions**.
- Polished floating chrome using `frappe-ui` components (`Popover`, `TabButtons`, `Breadcrumbs`, `Tooltip`, `Select`, `Slider`, `toast`).
- Socket.IO client already wired in [socket.ts](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/socket.ts), though unused by the canvas.

### Critical Technical Defects & Gaps Found in Code Review

| Severity | Issue / Gap | Location | Why It Matters |
| :--- | :--- | :--- | :--- |
| **P0 Bug** | **Zoom is completely disconnected** — `store.zoom` is never applied in stage `transform`, pointer deltas ignore zoom, and the Slider is static `value=80`. | [SpaceCanvas.vue#L14-L16](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/SpaceCanvas.vue#L14-L16), [Space.vue#L199](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L199) | Core infinite canvas navigation (pinch/wheel zoom, zoom-to-cursor, fit-to-screen) cannot work without true camera math. |
| **P0 Bug** | **Dot grid is static** — `bg-dot-grid` sits on the outer viewport wrapper and does not pan or scale with the camera. | [Space.vue#L2](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L2), [index.css#L9-L12](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/index.css#L9-L12) | Breaks spatial orientation when panning or zooming. |
| **P0 Bug** | **Connectors hit-test their entire bounding rectangle**, blocking clicks on shapes underneath diagonal arrows. | [SpaceCanvas.vue#L124-L136](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/SpaceCanvas.vue#L124-L136) | Makes dense flowcharts frustrating to click and edit. |
| **P0 Bug** | **`setTextInputRef` re-runs `focus()` + `select()`** on every re-render while editing text. | [SpaceCanvas.vue#L245-L254](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/SpaceCanvas.vue#L245-L254) | Will continuously highlight/reset cursor selection during reactive updates. |
| **P0 Bug** | **Relative Avatar path & typos** (`../assets/people/...`, `activeCavasToolBarTab`, `cavasToolBarTab`). | [Space.vue#L190](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L190), [Space.vue#L242](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L242) | Broken avatar image in production builds (`/assets/scribble/frontend/`). |
| **P0 Bug** | **No server tests exist**, while CI explicitly checks `grep -rn "def test"`. | [ci.yml#L38-L41](file:///home/amarkarthickp/frappe-bench/apps/scribble/.github/workflows/ci.yml#L38-L41) | GitHub Actions CI fails on push; Frappe Cloud Marketplace requires passing CI. |
| **P1 Gap** | **Connectors cannot bind to shapes**, no anchor ports, no orthogonal routing around shapes, no bend handles, no edge labels. | [canvas/types.ts#L34-L43](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/types.ts#L34-L43), [SpaceCanvas.vue#L486-L504](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/SpaceCanvas.vue#L486-L504) | **Single biggest gap** between a static drawing toy and a real flowchart builder. |
| **P1 Gap** | **Shapes & Frames have no built-in text labels**; only standalone `text` items are editable. | [canvas/types.ts#L14-L25](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/types.ts#L14-L25) | Users must manually float text boxes over shapes. |
| **P1 Gap** | **No Quick-Add handles, Smart Guides, Snap-to-Grid, Multi-Select, Group, Rotate, or Copy/Paste/Duplicate.** | [SpaceCanvas.vue](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/SpaceCanvas.vue) | Missing core interaction ergonomics of Whimsical, Lucidchart, and Vexlio. |
| **P1 Gap** | **Format panel `Style` and `Arrange` tabs are empty**; only `fontFamily` works on `Text`. | [Space.vue#L207-L235](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L207-L235) | No fill, stroke, dash, markers, routing, opacity, corner radius, shadow, align/distribute, or z-order controls. |
| **P1 Gap** | **Zero backend persistence, DocTypes, dashboard, share, publish, or auth guard** (`router.ts` guard commented out). | [Space.vue#L291-L300](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L291-L300), [router.ts#L28-L62](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/router.ts#L28-L62) | Cannot save, reopen, organize, share, or publish boards. |
| **P2 Gap** | **Non-uniform SVG path stretching & hardcoded white fills** (`#FFFFFF`, `fill="white"` on circle/diamond markers). | [ShapeRenderer.vue#L60-L68](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/shapes/ShapeRenderer.vue#L60-L68), [ConnectorRenderer.vue#L60](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/connectors/ConnectorRenderer.vue#L60) | Distorts curved corners on resize and breaks Dark Mode. |
| **P2 Gap** | **Snapshot history clones entire scene via `JSON.parse/stringify`**; `left`/`top` positioning instead of `translate3d`. | [stores/canvas.ts#L23-L25](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/stores/canvas.ts#L23-L25), [SpaceCanvas.vue#L25-L27](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/canvas/SpaceCanvas.vue#L25-L27) | Will cause frame drops past ~200 elements or during freehand drawing. |
| **P2 Gap** | **External Google Fonts CDN dependency** in `index.html`. | [index.html#L11-L15](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/index.html#L11-L15) | Fails on air-gapped / privacy-strict self-hosted Frappe deployments. |
| **P2 Gap** | **Pen tool, Templates, Upload/Image, Embed, Minimap, Layers, Fullscreen, Zen Mode** are unimplemented buttons. | [Space.vue#L33](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L33), [Space.vue#L184-L206](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/pages/Space.vue#L184-L206) | UI promises features that do not exist yet. |

---

## 5. Target Architecture

### 5.1 Key Engine Decision: Custom Hybrid Engine vs. Vue Flow vs. HTML5 Canvas

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Migrate to Vue Flow** | Built-in node dragging, handles, zoom/pan, minimap | Opinionated toward DAG/node-graph editors; weak for freeform whiteboards, frames, arbitrary vector shapes, rotation, multi-resize, freehand pen, and Vexlio-style popup/LaTeX canvas; harder to theme seamlessly with `frappe-ui` | ❌ Do not replace core with Vue Flow |
| **Full HTML5 Canvas / WebGL** | Extreme throughput (10,000+ objects) | Very high effort for rich inline text editing, accessibility, Vue component embeds (DocType cards, LaTeX, sticky notes), CSS tokens, crisp printing | ❌ Overkill for typical 50–1,500 node boards |
| **Upgrade Scribble's Hybrid Engine (DOM Nodes + Unified SVG Edge Layer + Canvas Ink Overlay)** | Preserves 100% of existing registries & `frappe-ui` styling; crisp vector SVG connectors with true `pointer-events="stroke"` hit testing; effortless rich HTML/Vue nodes (inline text, KaTeX, DocType cards, pop-up notes); GPU `translate3d` + viewport culling handles 500–1,000+ items smoothly; zero license risk | Must implement camera math, snapping, orthogonal routing, and selection box cleanly (well-scoped, pure TS modules) | **✅ Recommended** |

> **Selective MIT Helper Libraries (No Lock-in, Focused Power):**
> - **Auto-layout:** `@dagrejs/dagre` (lightweight, fast) or `elkjs` (orthogonal edge routing & nested swimlanes — same engine class Eraser.io uses!).
> - **Freehand Ink:** `perfect-freehand` (tiny MIT library for silky pressure-sensitive pen/highlighter strokes).
> - **Sketch Mode (Optional):** `roughjs` (MIT — instant Excalidraw-style toggle on any flowchart!).
> - **Live LaTeX (Vexlio signature):** `katex` (MIT — ultra-fast vector math, crisp SVG/PDF export).
> - **Diagrams-as-Code:** `mermaid` parser (MIT — parse Mermaid flowcharts into *editable native Scribble nodes/edges*, not just flat SVGs!).
> - **CRDT Collab (Phase 5):** `yjs` (MIT — conflict-free multiplayer over Frappe Socket.IO).
> - **Export:** Native SVG serializer + Offscreen Canvas rasterizer (PNG @ 1x/2x/3x) + print-CSS/jsPDF (PDF).

### 5.2 High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph UI["Vue 3 + Frappe UI Shell"]
        Dash["Dashboard & Folders (/scribble)"]
        SpacePage["Space Editor (/scribble/space/:id)"]
        Viewer["Public / Embed Viewer (/scribble/view/:token)"]
        Panels["Format Inspector / Layers / Minimap / Command Palette"]
    end

    subgraph Engine["Scribble Canvas Engine (Pure TS + Vue)"]
        Camera["Camera & Viewport (pan, zoom, fit, culling)"]
        Pointer["Pointer & Tool FSM (select, hand, connect, pen, sticky, text)"]
        Snap["Snapping & Smart Guides (grid, edges, centers, equal spacing)"]
        Router["Connector Router (straight, curved, orthogonal A*, jump-overs)"]
        Layout["Auto-Layout & Mermaid Bridge (elkjs / dagre / mermaid)"]
        Layers["Hybrid Renderer: Frames/DOM + Unified SVG Edges + Canvas Ink"]
    end

    subgraph State["Pinia + Command Store"]
        DocStore["Scene Store (schemaVersion: 2, spatial index)"]
        History["Command / Patch History (Undo/Redo, Coalescing)"]
        Collab["Realtime Adapter (presence, cursors, Yjs deltas)"]
    end

    subgraph Reg["Extensible Registries"]
        R1["Shapes (80+ ISO/Basic/Arrows/UML/ERD/Cloud)"]
        R2["Connectors & Markers"]
        R3["Frames & Swimlanes"]
        R4["Text, Fonts, LaTeX & Notes"]
        R5["Templates / Kits"]
    end

    subgraph Backend["Frappe v16 Backend"]
        DT["DocTypes: Space, Version, Share, Comment, Template, Folder, Settings"]
        API["Whitelisted REST APIs (CRUD, Share, Publish, Export)"]
        ERP["Frappe Bridges (DocType Link, Workflow->Flowchart, ERD, Task)"]
        IO["Frappe Socket.IO Rooms (scribble_space:<id>)"]
    end

    UI --> Engine
    UI --> State
    Engine --> State
    Engine --> Reg
    State --> API
    Collab <--> IO
    API --> DT
    API --> ERP
```

### 5.3 Proposed Frontend Folder Structure

```text
frontend/src/
├── canvas/
│   ├── camera.ts             # Screen <-> World transforms, zoom-to-point, fitBounds, culling
│   ├── geometry.ts           # Bounds, rotation math, anchor port calculation, collision
│   ├── hitTest.ts            # Shape/connector/marquee hit testing
│   ├── router.ts             # Straight, curved, orthogonal (obstacle-aware + rounded corners)
│   ├── snapping.ts           # Grid snap, alignment guides, equal spacing detectors
│   ├── layout.ts             # Auto-layout adapter (elkjs / dagre)
│   ├── mermaid.ts            # Mermaid flowchart parser -> Scribble v2 items
│   ├── exporter.ts           # Deterministic SVG, PNG (1x/2x/3x), PDF, JSON serializers
│   ├── types.ts              # SceneDocument v2 & all item union types
│   ├── SpaceCanvas.vue       # Orchestrator: DOM layer + unified SVG edge layer + overlays
│   ├── SelectionOverlay.vue  # Multi-select box, resize/rotate handles, Quick-Add dots
│   ├── GuidesOverlay.vue     # Smart alignment & spacing lines
│   ├── InkOverlay.vue        # HTML5 Canvas live freehand preview + perfect-freehand
│   ├── Minimap.vue           # Interactive viewport thumbnail
│   └── NotePopover.vue       # Vexlio-style rich pop-up note / sub-diagram / DocType card
├── stores/
│   ├── canvas.ts             # Scene state, spatial lookups, mutations via commands
│   ├── history.ts            # Delta/patch command stack with drag coalescing
│   ├── tools.ts              # Active tool, defaults, style clipboard, snap toggles
│   ├── collab.ts             # Socket.IO presence, live cursors, room sync
│   └── spaces.ts             # Dashboard list, folders, save/publish/version API calls
├── components/
│   ├── FormatPanel.vue       # Context-aware Style / Text / Arrange / Note tabs
│   ├── LayersPanel.vue       # Tree view (Frames -> Groups -> Shapes/Edges), lock/hide/rename
│   ├── CommandPalette.vue    # Ctrl/Cmd+K quick actions & search
│   ├── ShareModal.vue        # User/role/public token sharing & embed snippet
│   ├── VersionDrawer.vue     # Snapshot timeline, preview & restore
│   ├── TemplatesModal.vue    # Starter templates & reusable Kits
│   ├── PresentationMode.vue  # Zoho Vani "Flows" slide-by-slide frame walkthrough
│   └── ShortcutsDialog.vue   # Keyboard cheat sheet
├── pages/
│   ├── Dashboard.vue         # Spaces grid/list, folders, search, create/template
│   ├── Space.vue             # Editor shell
│   └── PublicView.vue        # Read-only interactive viewer (with Vexlio popup notes!)
└── (existing shapes/, connectors/, frames/, text/ registries preserved & extended)
```

### 5.4 Scene Data Model (`schemaVersion: 2`)

```ts
export interface SceneDocument {
  schemaVersion: 2
  meta: {
    title: string
    theme: 'light' | 'dark' | 'system'
    grid: { visible: boolean; snap: boolean; size: number; style: 'dots' | 'lines' | 'none' }
    renderMode: 'clean' | 'sketch' // Clean vector vs. Excalidraw-style roughjs!
  }
  camera: { panX: number; panY: number; zoom: number }
  items: Record<string, CanvasItem> // O(1) lookup by id (scales better than array scan)
  order: string[]                   // Explicit z-order array
}

export interface NodeBase {
  id: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  zIndex?: number
  parentId?: string | null  // Frame, Swimlane, or Group container
  locked?: boolean
  hidden?: boolean
  opacity?: number
  name?: string             // Displayed in Layers panel
  note?: ItemNote           // Vexlio-style popup note (markdown/code/image/subSpaceId)
  docLink?: FrappeDocLink   // Optional live link to { doctype, docname }
}

export interface AnchorBinding {
  itemId: string
  side: 'top' | 'right' | 'bottom' | 'left' | 'auto'
  offset: number            // Normalized 0..1 along that side (or parametric for shapes)
  portId?: string
}

export interface ConnectorItem {
  id: string
  kind: 'connector'
  connectorType: string
  routing: 'straight' | 'elbow' | 'curved'
  start: { x: number; y: number; binding?: AnchorBinding }
  end: { x: number; y: number; binding?: AnchorBinding }
  waypoints: Array<{ x: number; y: number }> // User-dragged bend points
  label?: { text: string; position: number; style?: Partial<TextProperties> }
  properties: ConnectorProperties // stroke, strokeWidth, dash, startMarker, endMarker, cornerRadius, jumpOver
  parentId?: string | null
  locked?: boolean
  hidden?: boolean
  opacity?: number
}

// Item kinds: 'shape' (with inline rich text!), 'frame', 'swimlane',
// 'text', 'sticky', 'latex', 'image', 'freehand', 'connector', 'group', 'embed'
```

**Why `items: Record<string, CanvasItem>` + `order: string[]`?**
- `O(1)` anchor lookup when routing connected edges on every pointer frame.
- Dramatically cleaner command/patch undo-redo and Yjs/Socket.IO delta merging later (two users editing different shapes never overwrite each other's full array).

### 5.5 Frappe v16 Backend Schema (DocTypes & APIs)

1. **`Scribble Folder`** — Hierarchical folders for organizing spaces (`folder_name`, `parent_folder`, `owner`, `color`).
2. **`Scribble Space`** — Core board document:
   - `title`, `slug`, `folder`, `owner`, `thumbnail` (Attach Image / small SVG preview)
   - `schema_version`, `scene_json` (Long Text / Code JSON; auto-offloaded to private `File` attachment if > 512 KB to keep MariaDB rows lean!)
   - `status` (`Draft` / `Published`), `is_public`, `share_token`, `published_version`
   - `last_edited_by`, `last_edited_at`, `node_count`
3. **`Scribble Space Version`** — Immutable history snapshots (`space`, `version_number`, `label`, `scene_json`/file, `created_by`, `is_auto`).
4. **`Scribble Share`** — Granular access control (`space`, `share_type`: User/Role, `user`/`role`, `permission`: View/Comment/Edit).
5. **`Scribble Comment`** — Pinned spatial threads (`space`, `parent_comment`, `x`, `y`, `item_id`, `content`, `resolved`, `resolved_by`, `mentions`).
6. **`Scribble Template`** — Seeded + org-custom reusable templates & kits (`title`, `category`, `description`, `thumbnail`, `scene_json`, `is_system`).
7. **`Scribble Settings`** (Single) — Global config (`enable_public_sharing`, `self_hosted_fonts_only`, `max_scene_size_mb`, `ai_provider`, `ai_api_key` [Password], `ai_model`, `enable_realtime_cursors`).

**API Security & Conventions:**
- Every whitelisted method checks `frappe.has_permission` / custom `has_permission` hook strictly (zero guest writes; public read strictly scoped by non-guessable `share_token` + `is_public` flag).
- Passes **Frappe Semgrep Rules**, `ruff`, `eslint`, `vue-tsc`, and `bench run-tests --app scribble` (fixing CI!).

### 5.6 Frappe-Native "Unfair Advantage" Roadmap
These differentiate Scribble from *every* external SaaS tool for Frappe/ERPNext users:
1. **Live DocType Linking:** Attach any shape to a real Frappe record (e.g., `Project`, `Task`, `Sales Order`, `BOM`). Shows live status pill + click to open popover/record.
2. **One-Click `Workflow` → Flowchart Generator:** Reads any Frappe `Workflow` DocType (states, transitions, roles, actions) and renders a gorgeous auto-laid-out flowchart instantaneously!
3. **One-Click `DocType` → ERD Generator:** Pick a Module or set of DocTypes and auto-generate an interactive Entity-Relationship Diagram showing fields and Link/Table relationships.
4. **Sticky / Node → `ToDo` / `Task` / `Issue`:** Mirrors Zoho Vani's killer Zoho Projects integration — turn brainstorming boards into tracked work inside ERPNext/Frappe!
5. **Embeddable Anywhere:** Embed interactive diagrams (including Vexlio-style popup notes!) inside Frappe Wiki, Helpdesk, LMS, Blog, or DocType web forms via `/scribble/embed/<token>`.

---

## 6. Phased Implementation Plan

Each phase ships usable, testable value. **Target v1.0 Frappe Marketplace release = end of Phase 2.**

### Phase 0 — Stabilization & Engine Foundation *(~3–4 days)*
Fix all prototype defects and lock in the v2 architecture so every later feature is clean and fast.
- Fix typos (`activeCavasToolBarTab` → `activeCanvasTool`), relative Avatar import (use `sessionUser` / bundled asset), and `setTextInputRef` re-focus bug.
- Implement `canvas/camera.ts`: real `zoom` (10%–400%), wheel/pinch zoom-to-cursor, `Ctrl+0` / `100%`, `Shift+1` fit-to-screen, wired zoom `Slider` + numeric readout, and camera-synced panning/scaling dot/line/blank grid.
- Upgrade `SpaceCanvas.vue` to `transform: translate3d(...)`, viewport culling, and **unified single `<svg>` connector layer** with stroke-only hit testing (`pointer-events="stroke"` + invisible wider hit path).
- Migrate to `schemaVersion: 2` data model (`items` map + `order` array) + `stores/history.ts` delta/patch undo-redo with drag coalescing.
- Fix `ConnectorRenderer.vue` hardcoded white marker fills → CSS surface token vars for dark mode readiness, and tighten `ShapeRenderer.vue` stroke/aspect-ratio handling.
- Add minimal `tests/` + re-enable clean auth guard handling (allowing public read routes cleanly) so CI passes.

**Exit Criteria:** Smooth 60fps pan & zoom-to-cursor, accurate connector clicking, zero console/TS errors, passing `typecheck`, `lint`, and CI test stub.

---

### Phase 1 — World-Class Flowchart Core *(~1.5–2 weeks)*
Make Scribble *feel* as fast as **Whimsical** and as precise as **Lucidchart** & **Vexlio**.
- **Connector Binding & Anchor Ports:** Auto-snap endpoints to shape perimeter ports (`top`/`right`/`bottom`/`left` + dynamic nearest edge); moving/resizing a shape live-updates all attached connectors.
- **Smart Routing & Waypoints:** Upgraded `router.ts` with straight, smooth cubic Bezier, and **orthogonal rounded-corner routing** (cleanly exiting perpendicular to source/target sides, obstacle avoidance around shapes, draggable midpoint bend handles, and optional line jump-overs/bridges).
- **Inline Edge Labels:** Double-click any connector to add/edit a floating badge label (e.g., `"Yes"`, `"No"`, `"Approved"`) positioned parametrically along the path.
- **Inline Shape & Frame Text:** Double-click any shape/frame to edit centered rich text with auto-wrap, vertical/horizontal alignment, and optional auto-grow.
- **Quick-Add Handles & Keyboard Flow (Whimsical-style):** Hovering or selecting a shape shows 4 subtle `+` handles — click to spawn & auto-connect the next shape, or drag to connect to an existing shape; keyboard `Tab`/`Enter` creates sibling/child flowchart steps.
- **Smart Guides & Snapping:** Snap to grid, shape edges/centers, and **equal-spacing indicators** (Vexlio/Lucidchart feel) with numeric dimensions readout while resizing/dragging (`Alt` bypasses snap).
- **Selection Power Tools:** Marquee box select, `Shift`-click multi-select, Select All (`Ctrl+A`), Group/Ungroup (`Ctrl+G`), Rotation handle (`Shift` snaps 15°), Copy/Cut/Paste/Duplicate (`Ctrl+D`), Style Clipboard (`Alt+C`/`Alt+V`).
- **Complete `FormatPanel.vue`:**
  - `Style`: Fill (solid/none/palette), stroke color/width/dash, opacity, corner radius, shadow, connector routing/markers/bridges.
  - `Text`: Font family (with category grouping), size, weight/italic/underline/strike, color, horizontal & vertical alignment, line height.
  - `Arrange`: Exact `X`, `Y`, `W`, `H`, `Rotation` numeric inputs (Vexlio signature!), Align (L/C/R/T/M/B), Distribute (H/V), Z-order (Front/Forward/Backward/Back), Lock/Unlock, Flip H/V.
- **Command Palette (`Ctrl/Cmd+K`) & Keyboard Shortcuts Dialog (`?`).**

**Exit Criteria:** A user can build a 30-node branching flowchart with attached orthogonal arrows, Yes/No labels, aligned spacing, and custom styling in under 2 minutes without fighting the UI.

---

### Phase 2 — Frappe Backend, Dashboard, Sharing & Export *(~1–1.5 weeks)* → **v1.0 Marketplace Release**
Turn Scribble from a local playground into a complete, publishable Frappe Cloud Marketplace product.
- Create DocTypes & permissions: `Scribble Folder`, `Scribble Space`, `Scribble Space Version`, `Scribble Share`, `Scribble Settings`.
- Implement whitelisted APIs (`scribble/api/space.py`, `share.py`, `version.py`) with full permission checks and server unit tests (`test_space.py`, `test_share.py`).
- Build **`Dashboard.vue`** at `/scribble`: Spaces grid/list, Folders sidebar, search/sort/favorites, rename/duplicate/delete, live SVG thumbnail preview, "New Space" & starter template picker.
- Auto-save (debounced with clean Saved / Saving / Offline status indicator + manual save) and **Version History Drawer** (auto/manual snapshots, diff stats, one-click restore).
- **`ShareModal.vue` & `PublicView.vue`:** Share with Frappe Users/Roles (View/Edit) or generate public read-only link (`/scribble/view/<token>`), plus Publish action.
- **Export & Import (`exporter.ts`):** Crisp vector **SVG**, **PNG** (1x / 2x / 3x, transparent or background), **PDF** (fit or frame-per-page), **JSON** scene export/import, and **Copy as PNG/SVG**.
- **Self-Hosted Font Strategy:** Bundle core UI/flowchart fonts (`Inter`, `JetBrains Mono`, `Caveat`) locally with graceful fallback; toggle external Google Fonts via `Scribble Settings`.
- **Marketplace Readiness Checklist:** Unique branding & logo (200x200+), README screenshots/GIFs, MIT license check, passing GitHub Actions CI + Semgrep + `pip-audit`.

**Exit Criteria:** Ready to submit **Scribble v1.0** to Frappe Cloud Marketplace!

---

### Phase 3 — Vexlio & Zoho Vani Differentiators *(~1.5–2 weeks)*
Deliver the signature features that inspired you to replace freemium tools.
- **Interactive Pop-up Notes & Sub-Diagrams (Vexlio Signature):** Attach rich Markdown notes, syntax-highlighted code snippets, images, or a linked **sub-diagram** (`subSpaceId`) to *any* shape. Clicking the note badge in Edit or Public View opens an interactive popover without cluttering the master flowchart.
- **Native Live LaTeX Equations (Vexlio Signature):** New `latex` canvas item powered by `katex` with live split-pane preview, vector rendering, permanent editability, and crisp SVG/PDF export.
- **Smart Swimlanes & Frame Containment:** Horizontal/vertical multi-lane swimlane items; dragging a frame/swimlane moves all contained items; auto-expand on drop; frame clipping option; frame collapsing.
- **Auto-Layout Engine:** One-click Tidy / Auto-Layout (`TB`, `LR`, `BT`, `RL`) via `elkjs` (or `@dagrejs/dagre` if keeping bundle ultra-slim) operating on whole graph or selected subgraph.
- **Whiteboard Tools:** Sticky notes (colored, quick-create cluster), **Freehand Pen + Highlighter + Eraser** (`perfect-freehand` on `InkOverlay.vue`), Image Upload node (via Frappe `File` upload!), and **Optional Sketch / Hand-Drawn Mode** (`roughjs` toggle: Crisp Vector ↔ Hand-Drawn!).
- **Workspace Chrome:** Interactive **Minimap**, **Layers Panel** (tree view with lock/hide/rename/reorder), **Fullscreen**, **Zen Mode**, and full **Light / Dark Theme** matching Frappe UI tokens.

---

### Phase 4 — Diagrams-as-Code, Templates & Presentation Mode *(~1 week)*
Win over developers and presenters.
- **Templates Library & Reusable Kits:** 15+ curated built-in templates (Business Flowchart, Approval Flow, Swimlane Process, System Architecture, API Sequence, Mind Map, Org Chart, ERD, User Journey, Mobile/Web Wireframe) + "Save selection as custom Kit".
- **Mermaid Bidirectional Import & Live Code Drawer:** Paste or live-edit Mermaid flowchart syntax → converts into **native editable Scribble shapes & bound connectors** (and optionally exports Scribble flowcharts back to Mermaid text!).
- **Additional Stencil Packs:** UML (Class, Sequence, Activity), ERD (Crow's foot markers), BPMN essentials, Cloud/Architecture generic icons (lazy-loaded per category so initial bundle stays fast!).
- **Presentation / "Flows" Mode (Zoho Vani Signature):** Order Frames into a slide sequence and present fullscreen with smooth animated camera fly-to transitions and presenter arrow-key navigation.

---

### Phase 5 — Real-Time Collaboration & Facilitation *(~1.5–2 weeks)*
Bring Zoho Vani / Miro / FigJam teamwork natively onto Frappe Socket.IO.
- **Presence & Live Cursors:** Join room `scribble_space:<name>`, show active user avatars, named colored cursors, live selection outlines, and **"Follow User"** mode.
- **Conflict-Free Multi-User Editing:** Sync edits via **Yjs CRDT** over Frappe Socket.IO relay (with automatic fallback to REST optimistic save + conflict banner when realtime is offline).
- **Spatial Comments & Mentions:** Click-to-pin comment threads on any `(x, y)` or shape, `@user` mentions triggering Frappe Notifications, resolve/reopen filter.
- **Workshop Facilitation:** Lightweight emoji reactions, dot-voting on sticky notes/nodes, and built-in countdown timer.

---

### Phase 6 — Frappe-Native Superpowers & Optional AI Layer *(~1.5 weeks)*
Make Scribble legendary in the Frappe/ERPNext community.
- **DocType Record Linking:** Search & attach any Frappe record to a node; display live status badge & quick-open preview.
- **One-Click `Workflow` → Flowchart Generator:** Choose any Frappe `Workflow` and generate a styled, auto-laid-out state transition diagram instantly.
- **One-Click `DocType` → ERD Generator:** Pick DocTypes or a Module to visualize fields, primary keys, and link relationships with crow's-foot connectors.
- **Node / Sticky → Frappe `ToDo` / `Task` / `Issue`:** Right-click action to create linked tasks directly from brainstorming nodes.
- **Embeddable Viewer Widget:** `/scribble/embed/<token>` + Desk/Wiki embed block so diagrams live directly inside docs, SOPs, and projects.
- **Optional BYO-LLM AI Generator (Zero Forced Cost):** If an admin configures an API key in `Scribble Settings` (OpenAI / Anthropic / Gemini / Ollama local!), users can type a prompt → generate Mermaid/JSON → auto-layout straight into editable Scribble shapes.

---

## 7. Key Verification & Quality Plan

- **Frontend Checks (every phase):** `yarn typecheck`, `yarn lint`, `yarn build`, plus Vitest unit tests for pure geometry modules (`camera.ts`, `router.ts`, `snapping.ts`, `mermaid.ts`, `exporter.ts`).
- **Backend Checks (Phase 2+):** `bench --site <site> run-tests --app scribble` covering CRUD, permissions, public token isolation, version restore, and DocType/Workflow generators, plus Frappe Semgrep & `ruff`.
- **Performance Targets:**
  - Smooth panning/zooming (~60fps) with **500 shapes + 400 connectors** via viewport culling + GPU `translate3d`.
  - Cold editor bundle size kept lean via lazy-loaded optional packs (`katex`, `elkjs`, `mermaid`, `roughjs`, extra stencil categories).

---

## 8. Decisions Needed From You Before We Start

Please review the plan above and let me know your preferences on these points:

1. **MVP Scope for First Implementation Pass:** Should we start immediately with **Phase 0 + Phase 1** (core canvas engine + smart bound connectors + inline shape text + quick-add + snapping + Format panel), and then move to **Phase 2** (Frappe DocTypes, Dashboard, Share, Export) for v1.0 Marketplace launch?
2. **Optional Libraries (all MIT):** Are you happy adding focused MIT libraries when we reach their phases (`@dagrejs/dagre` or `elkjs` for auto-layout, `perfect-freehand` for pen, `katex` for LaTeX, `roughjs` for optional sketch mode, `mermaid` for text-to-flowchart, `yjs` for Phase 5 collab)?
   - *Preference note:* `elkjs` produces better orthogonal flowchart layouts than `dagre`, though its bundle is larger (lazy-loadable). Which do you prefer?
3. **Typography & Offline Self-Hosting:** Should we self-host the core 3–5 fonts (`Inter`, `JetBrains Mono`, `Caveat`) by default so Scribble works completely offline/air-gapped on self-hosted Frappe sites, with Google Fonts as an opt-in toggle?
4. **Authentication & Public Viewing:** Should `/scribble` editor require login (re-enabling the route guard in [router.ts](file:///home/amarkarthickp/frappe-bench/apps/scribble/frontend/src/router.ts#L28-L62)) while allowing unauthenticated read-only viewing only via explicit `/scribble/view/<token>` public share links?
5. **Default Visual Aesthetic:** Clean precision vector (like Vexlio / Whimsical / Zoho Vani) as the default, with optional toggleable hand-drawn sketch mode (`roughjs`)?
