# NexTicket — Design System

> **Single Source of Truth** per il sistema di design dell'applicazione.  
> Stack: Next.js 16, Tailwind CSS v4, shadcn/ui (new-york), Radix UI, Lucide React.

---

## 1. Sistema di Colori (Palette)

Il design system usa un tema **Navy Blue professionale con accenti Gold**, pensato per un'applicazione SaaS enterprise. Tutti i colori sono definiti nello spazio colore `oklch()` e mappati come custom property CSS in `src/app/globals.css:55`.

### 1.1 Light Mode

| Token | oklch() | HEX approssimativo | Uso |
|---|---|---|---|
| `--background` | `oklch(0.98 0.005 250)` | `#f5f7fa` | Sfondo pagina principale |
| `--foreground` | `oklch(0.15 0.02 250)` | `#1a2a3a` | Testo primario |
| `--card` | `oklch(1 0 0)` | `#ffffff` | Sfondo card e superfici elevate |
| `--card-foreground` | `oklch(0.15 0.02 250)` | `#1a2a3a` | Testo su card |
| `--primary` | `oklch(0.35 0.08 250)` | `#1e3d72` | Bottoni principali, link, elementi attivi |
| `--primary-foreground` | `oklch(0.98 0 0)` | `#fafafa` | Testo su sfondo primary |
| `--secondary` | `oklch(0.95 0.01 250)` | `#e9edf2` | Sfondi secondari, badge secondary |
| `--secondary-foreground` | `oklch(0.25 0.05 250)` | `#2c3d54` | Testo su sfondo secondary |
| `--muted` | `oklch(0.95 0.008 250)` | `#eaedf1` | Sfondi attenuati, tab list |
| `--muted-foreground` | `oklch(0.50 0.02 250)` | `#6b7a8d` | Testo descrittivo, placeholder |
| `--accent` | `oklch(0.82 0.16 85)` | `#d4a843` | **Gold accent** — highlight, hover, icone attive |
| `--accent-foreground` | `oklch(0.20 0.05 85)` | `#3d2e0a` | Testo su sfondo accent |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `#d43d3d` | Azioni distruttive, errori, badge notifiche |
| `--warning` | `oklch(0.82 0.16 85)` | `#d4a843` | Avvisi (stesso del gold accent) |
| `--warning-foreground` | `oklch(0.25 0.08 85)` | `#4d380a` | Testo su sfondo warning |
| `--success` | `oklch(0.65 0.18 155)` | `#2a9d5c` | Stato successo, conferme |
| `--success-foreground` | `oklch(0.98 0 0)` | `#fafafa` | Testo su sfondo success |
| `--border` | `oklch(0.90 0.01 250)` | `#d9dfe5` | Bordi di input, card, separatori |
| `--input` | `oklch(0.90 0.01 250)` | `#d9dfe5` | Bordi campi input |
| `--ring` | `oklch(0.45 0.10 250)` | `#3264b0` | Anello focus visibile |
| `--popover` | `oklch(1 0 0)` | `#ffffff` | Sfondo popover/dropdown |
| `--popover-foreground` | `oklch(0.15 0.02 250)` | `#1a2a3a` | Testo popover |

### 1.2 Dark Mode (`.dark`)

| Token | oklch() | HEX approssimativo | Uso |
|---|---|---|---|
| `--background` | `oklch(0.13 0.02 250)` | `#161d26` | Sfondo pagina |
| `--foreground` | `oklch(0.93 0.01 250)` | `#e8ecf0` | Testo primario |
| `--card` | `oklch(0.18 0.025 250)` | `#212a35` | Sfondo card |
| `--card-foreground` | `oklch(0.93 0.01 250)` | `#e8ecf0` | Testo su card |
| `--primary` | `oklch(0.55 0.14 250)` | `#3b6fd4` | Bottoni principali (più luminoso) |
| `--primary-foreground` | `oklch(0.98 0 0)` | `#fafafa` | Testo su primary |
| `--secondary` | `oklch(0.22 0.03 250)` | `#2b3543` | Sfondi secondari |
| `--secondary-foreground` | `oklch(0.90 0.01 250)` | `#d9dfe5` | Testo su secondary |
| `--muted` | `oklch(0.22 0.03 250)` | `#2b3543` | Sfondi attenuati |
| `--muted-foreground` | `oklch(0.65 0.02 250)` | `#94a0b0` | Testo descrittivo |
| `--accent` | `oklch(0.82 0.16 85)` | `#d4a843` | **Gold accent** (invariato) |
| `--accent-foreground` | `oklch(0.15 0.04 85)` | `#2e2207` | Testo su accent |
| `--destructive` | `oklch(0.704 0.191 22.216)` | `#e85d5d` | Azioni distruttive |
| `--border` | `oklch(0.28 0.03 250)` | `#384452` | Bordi |
| `--input` | `oklch(0.25 0.03 250)` | `#313d4b` | Bordi input |
| `--ring` | `oklch(0.55 0.14 250)` | `#3b6fd4` | Anello focus |

### 1.3 Sidebar (Deep Navy)

| Token | Light | Dark | Uso |
|---|---|---|---|
| `--sidebar` | `oklch(0.18 0.04 250)` | `oklch(0.12 0.03 250)` | Sfondo sidebar |
| `--sidebar-foreground` | `oklch(0.90 0.01 250)` | `oklch(0.90 0.01 250)` | Testo sidebar |
| `--sidebar-primary` | `oklch(0.82 0.16 85)` | `oklch(0.82 0.16 85)` | Accenti sidebar (gold) |
| `--sidebar-primary-foreground` | `oklch(0.15 0.04 85)` | `oklch(0.12 0.03 85)` | Testo su accenti sidebar |
| `--sidebar-accent` | `oklch(0.25 0.05 250)` | `oklch(0.20 0.04 250)` | Hover/attivo item sidebar |
| `--sidebar-accent-foreground` | `oklch(0.95 0 0)` | `oklch(0.95 0 0)` | Testo item attivo |
| `--sidebar-border` | `oklch(0.28 0.04 250)` | `oklch(0.25 0.03 250)` | Bordi sidebar |
| `--sidebar-ring` | `oklch(0.82 0.16 85)` | `oklch(0.82 0.16 85)` | Anello focus sidebar |

### 1.4 Colori per Grafici (Chart)

| Token | Light | Dark | Tonalità |
|---|---|---|---|
| `--chart-1` | `oklch(0.45 0.12 250)` | `oklch(0.55 0.14 250)` | Navy Blue |
| `--chart-2` | `oklch(0.82 0.16 85)` | `oklch(0.82 0.16 85)` | Gold |
| `--chart-3` | `oklch(0.65 0.18 155)` | `oklch(0.65 0.18 155)` | Green |
| `--chart-4` | `oklch(0.60 0.15 300)` | `oklch(0.65 0.18 300)` | Purple |
| `--chart-5` | `oklch(0.70 0.18 25)` | `oklch(0.70 0.18 25)` | Coral/Warm |

---

## 2. Tipografia e Scala Tipografica

### 2.1 Font Family

| Ruolo | Font | Variabile CSS | File |
|---|---|---|---|
| Sans-serif (primario) | **Geist Sans** (next/font/google) | `--font-geist-sans` | `src/app/layout.tsx:6` |
| Monospace | **Geist Mono** (next/font/google) | `--font-geist-mono` | `src/app/layout.tsx:11` |

### 2.2 Gerarchia Tipografica

| Ruolo | Classe / Tag | Dimensione | Weight | Line-height | Uso |
|---|---|---|---|---|---|
| Page Title | `text-2xl font-bold` | 1.5rem (24px) | 700 | — | Titolo pagina nella topbar |
| Headline | `text-lg font-semibold` | 1.125rem (18px) | 600 | `leading-none` | Titolo dialog/card |
| Section Title | `text-base font-semibold` | 1rem (16px) | 600 | — | Titoli sezione |
| Body Text | `text-sm` | 0.875rem (14px) | 400 | — | Testo corpo, tabelle, form |
| Caption / Muted | `text-muted-foreground text-sm` | 0.875rem (14px) | 400 | — | Testo descrittivo, description in card/dialog |
| Small / Meta | `text-xs` | 0.75rem (12px) | 400 | — | Badge, label select, tooltip |
| Micro Label | `text-[10px] font-semibold uppercase tracking-widest` | 0.625rem (10px) | 600 | — | Etichette sezione sidebar |
| Button Text | `text-sm font-medium` | 0.875rem (14px) | 500 | — | Bottoni (default) |
| Button XS | `text-xs` | 0.75rem (12px) | 500 | — | Bottoni size xs |
| Label (Form) | `text-sm font-medium leading-none` | 0.875rem (14px) | 500 | 1 | Label campi form |

### 2.3 Best Practices

- Usare sempre `font-sans` (Geist Sans) per testo UI; `font-mono` (Geist Mono) solo per codice o dati tabellari.
- Evitare di specificare font-size esplicitamente quando non necessario — usare le utility `text-sm`, `text-xs`, etc. di Tailwind.
- Per testo descrittivo usare `text-muted-foreground` combinato con `text-sm` o `text-xs`.

---

## 3. Spaziature, Layout e Griglie

### 3.1 Scala di Spaziatura

Tailwind CSS v4 usa una scala a **base 4px** (0.25rem). Le spaziature comuni nel progetto:

| Valore | Classe Tailwind | Uso tipico |
|---|---|---|
| 4px | `p-1`, `gap-1` | Micro-spaziature, gap icona-testo |
| 8px | `p-2`, `gap-2` | Padding interno compatto, gap card header |
| 12px | `p-3`, `gap-3` | Padding sidebar items, gap tra elementi |
| 16px | `p-4`, `gap-4` | Padding standard, gap tra sezioni |
| 24px | `p-6`, `gap-6` | Padding card (`px-6`, `py-6`), gap dialog |

### 3.2 Layout e Vincoli

| Elemento | Vincolo |
|---|---|
| Sidebar espansa | `w-64` (256px) |
| Sidebar collassata | `w-[68px]` |
| Sidebar logo / header | `h-16` (64px) |
| Contenuto principale | Occupa spazio rimanente, con margine sinistro animato per sidebar |
| Topbar | Sticky, `bg-background/80 backdrop-blur-lg` |
| Card (standard) | Larghezza fluida, padding orizzontale `px-6`, verticale `py-6` |
| Dialog | `max-w-[calc(100%-2rem)] sm:max-w-lg` |
| Input / Select / Button (default) | `h-9` (36px) |
| Input / Select / Button (small) | `h-8` (32px) |

### 3.3 Border Radius

| Token | Valore | Classe corrispondente | Uso |
|---|---|---|---|
| `--radius` | `0.625rem` (10px) | — | Base del sistema |
| `--radius-sm` | `0.375rem` (6px) | `rounded-sm` | Elementi interni, select item |
| `--radius-md` | `0.5rem` (8px) | `rounded-md` | Bottoni, input, select trigger, checkbox |
| `--radius-lg` | `0.625rem` (10px) | `rounded-lg` | Dialog content, sidebar item |
| `--radius-xl` | `0.875rem` (14px) | `rounded-xl` | **Card** (default) |
| `--radius-2xl` | `1.125rem` (18px) | `rounded-2xl` | [TBD] |
| `--radius-3xl` | `1.375rem` (22px) | `rounded-3xl` | [TBD] |
| `--radius-4xl` | `1.625rem` (26px) | `rounded-4xl` | [TBD] |
| Pill | `9999px` | `rounded-full` | Avatar, badge, progress bar |

### 3.4 Responsive Breakpoints

Il progetto non definisce breakpoint custom; utilizza quelli default di Tailwind:

| Breakpoint | Min-width |
|---|---|
| `sm` | 640px |
| `md` | 768px |
| `lg` | 1024px |
| `xl` | 1280px |
| `2xl` | 1536px |

**Hook mobile**: `useIsMobile()` in `src/hooks/use-mobile.ts` usa `(max-width: 767px)`.

---

## 4. Componenti UI Chiave

### 4.1 Button (`src/components/ui/button.tsx`)

**Varianti:**

| Variant | Default | Hover | Disabled |
|---|---|---|---|
| `default` | `bg-primary text-primary-foreground` | `bg-primary/90` | `opacity-50` |
| `destructive` | `bg-destructive text-white` | `bg-destructive/90` | `opacity-50` |
| `outline` | `border bg-background` | `bg-accent text-accent-foreground` | `opacity-50` |
| `secondary` | `bg-secondary text-secondary-foreground` | `bg-secondary/80` | `opacity-50` |
| `ghost` | Trasparente | `bg-accent text-accent-foreground` | `opacity-50` |
| `link` | `text-primary underline-offset-4` | `underline` | `opacity-50` |

**Dimensioni:**

| Size | Altezza | Padding | Uso |
|---|---|---|---|
| `xs` | `h-6` (24px) | `px-2` | Micro azioni |
| `sm` | `h-8` (32px) | `px-3` | Azioni compatte |
| `default` | `h-9` (36px) | `px-4 py-2` | Azioni standard |
| `lg` | `h-10` (40px) | `px-6` | CTA principali |
| `icon` | `size-9` (36px) | — | Icon button |
| `icon-xs` | `size-6` (24px) | — | Mini icon button |
| `icon-sm` | `size-8` (32px) | — | Small icon button |
| `icon-lg` | `size-10` (40px) | — | Large icon button |

**Stato Focus:** `focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring`

**Stato Invalid:** `aria-invalid:ring-destructive/20 aria-invalid:border-destructive`

### 4.2 Input (`src/components/ui/input.tsx`)

- **Default**: `h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm`
- **Placeholder**: `text-muted-foreground`
- **Focus**: `ring-[3px] ring-ring/50 border-ring`
- **Invalid**: `aria-invalid:ring-destructive/20 aria-invalid:border-destructive` (bordo rosso + ring)
- **Disabled**: `opacity-50 cursor-not-allowed`
- **Dark mode**: `dark:bg-input/30`

### 4.3 Textarea (`src/components/ui/textarea.tsx`)

- **Default**: `min-h-16 w-full rounded-md border bg-transparent px-3 py-2 text-sm`
- Stessi stati di focus/invalid/disabled dell'Input.
- `field-sizing-content` per auto-espansione (CSS native).

### 4.4 Select (`src/components/ui/select.tsx`)

- **Trigger**: `h-9` (default) o `h-8` (sm). Stessi stati di focus dell'Input.
- **Content**: Dropdown animato (`animate-in fade-in zoom-in-95`) con sfondo `bg-popover`.
- **Item attivo**: `bg-accent text-accent-foreground`.
- **Item selezionato**: Icona `CheckIcon` (lucide) a destra.
- **Scroll buttons**: `ChevronUpIcon` / `ChevronDownIcon`.

### 4.5 Card (`src/components/ui/card.tsx`)

- **Container**: `rounded-xl border py-6 shadow-sm bg-card text-card-foreground`
- **Header**: `px-6`, gap `2`, layout grid `[auto_auto]` con slot per `CardAction`
- **Title**: `leading-none font-semibold` (senza dimensione fissa — ereditata dal contesto)
- **Description**: `text-muted-foreground text-sm`
- **Content**: `px-6`
- **Footer**: `flex items-center px-6`

### 4.6 Badge (`src/components/ui/badge.tsx`)

- **Forma**: `rounded-full px-2 py-0.5 text-xs font-medium`
- **Varianti**: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`
- Icone inline: `size-3` con gap `1`

### 4.7 Dialog (`src/components/ui/dialog.tsx`)

- **Overlay**: `fixed inset-0 bg-black/50 z-50`, animato fade-in/out
- **Content**: `rounded-lg border p-6 shadow-lg`, centrato, `max-w-[calc(100%-2rem)] sm:max-w-lg`
- **Animazione**: `zoom-in-95 fade-in` (open), `zoom-out-95 fade-out` (close)
- **Close button**: `XIcon` (lucide) in alto a destra, opzionale via prop `showCloseButton`
- **Title**: `text-lg leading-none font-semibold`
- **Description**: `text-muted-foreground text-sm`

### 4.8 Tabs (`src/components/ui/tabs.tsx`)

- **List variant `default`**: `bg-muted rounded-lg p-[3px] h-9`
- **List variant `line`**: `bg-transparent` con linea indicatore attivo (`after:h-0.5 after:bg-foreground`)
- **Trigger attivo**: `bg-background shadow-sm` (default) o `after:opacity-100` (line)
- **Trigger inattivo**: `text-foreground/60`, hover `text-foreground`
- Supporto orientamento **verticale** (stile colonna a sinistra)

### 4.9 Table (`src/components/ui/table.tsx`)

- **Header**: `h-10`, testo `font-medium text-foreground text-left`
- **Righe**: `border-b`, hover `bg-muted/50`
- **Riga selezionata**: `data-[state=selected]:bg-muted`
- **Cella**: `p-2 text-sm`
- **Footer**: `bg-muted/50 border-t font-medium`

### 4.10 Avatar (`src/components/ui/avatar.tsx`)

- **Dimensioni**: `default` (32px), `sm` (24px), `lg` (40px)
- **Fallback**: `bg-muted text-muted-foreground`, iniziali utente centrate
- **Badge**: Posizionato in basso a destra, `bg-primary ring-2 ring-background`
- **Group**: Overflow `-space-x-2` con ring per effetto sovrapposto

### 4.11 Progress (`src/components/ui/progress.tsx`)

- **Track**: `h-2 rounded-full bg-primary/20`
- **Indicator**: `bg-primary`, supporta `indicatorClassName` per override colore (es. verde per 100%)

### 4.12 Skeleton (`src/components/ui/skeleton.tsx`)

- `bg-accent animate-pulse rounded-md` — loading placeholder generico

### 4.13 Checkbox (`src/components/ui/checkbox.tsx`)

- `size-4 rounded-[4px] border` — checked: `bg-primary border-primary`
- Indicatore: `CheckIcon size-3.5` bianco

### 4.14 Tooltip (`src/components/ui/tooltip.tsx`)

- Sfondo scuro: `bg-foreground text-background`
- `rounded-md px-3 py-1.5 text-xs`
- Freccia inclusa: `bg-foreground size-2.5 rotate-45`

### 4.15 Separator (`src/components/ui/separator.tsx`)

- Orizzontale: `h-px w-full bg-border`
- Verticale: `w-px h-full bg-border`

### 4.16 Label (`src/components/ui/label.tsx`)

- `text-sm font-medium leading-none`
- Supporto stato disabled via `peer-disabled:opacity-50`

### 4.17 Topbar (Custom — `src/components/layout/topbar.tsx`)

- **Posizione**: Sticky in alto
- **Stile**: `bg-background/80 backdrop-blur-lg` (effetto glass)
- **Contenuto**: Titolo pagina, search bar espandibile, toggle tema dark/light, notifiche bell con badge e dropdown

### 4.18 Sidebar (Custom — `src/components/layout/sidebar.tsx`)

- **Posizione**: Fissa a sinistra, `h-screen`
- **Larghezza**: 264px (espansa) / 68px (collassata), con transizione `duration-300`
- **Colori**: Usa i token `--sidebar-*` (Deep Navy)
- **Item attivo**: `bg-sidebar-accent` con barra gold sinistra (`w-[3px] bg-sidebar-primary`)
- **Item inattivo**: `text-sidebar-foreground/70`, hover `bg-sidebar-accent/50`
- **Badge notifiche**: `variant="destructive"` in versione espansa, pallino rosso in versione collassata
- **Tooltip**: In modalità collassata, tooltip a destra con nome voce menu

---

## 5. Iconografia e Asset Visivi

### 5.1 Libreria Icone

**Lucide React** (`lucide-react` v0.575.0) — unica libreria di icone autorizzata.

Configurata in `components.json:13`: `"iconLibrary": "lucide"`.

### 5.2 Regole d'Uso

- **Dimensione standard icone in componenti**: `size-4` (16px) — è il default automatico per le icone dentro Button, Input, Select grazie a `[&_svg:not([class*='size-'])]:size-4`.
- **Icone in badge**: `size-3` (12px).
- **Icone sidebar**: `h-[18px] w-[18px]` (18px, dimensione custom).
- **Icone topbar / header**: `size-5` (20px).
- **Icona logo sidebar**: `h-5 w-5` (20px, dentro un contenitore `w-9 h-9`).
- **Checkbox check**: `size-3.5` (14px).
- Le icone sono sempre `shrink-0` e `pointer-events-none` (non intercettano click).

### 5.3 Icone per Dominio (Notifiche)

Nel dropdown notifiche (`topbar.tsx`) ogni tipo di notifica ha un'icona e un colore:

| Tipo Notifica | Icona | Colore |
|---|---|---|
| `TICKET_CREATED` / `TICKET_UPDATED` / `TICKET_ASSIGNED` | `Ticket` | Blue (`text-blue-500`) |
| `COMMESSA_STATUS` / `COMMESSA_CREATED` | `Calendar` | Emerald (`text-emerald-500`) |
| `TIMESHEET_APPROVED` / `TIMESHEET_REJECTED` | `Clock` | Amber (`text-amber-500`) |
| `TICKET_CLOSED` / `TICKET_DELETED` | `XCircle` | Red (`text-red-500`) |
| Alert (default) | `AlertTriangle` | Orange (`text-orange-500`) |
| Altro (default) | `MessageSquare` | Purple (`text-purple-500`) |

### 5.4 Icone Navigazione

| Sezione | Icona (lucide) |
|---|---|
| Dashboard | `LayoutDashboard` |
| Commesse | `Briefcase` |
| Tickets | `Ticket` |
| Timesheet | `Clock` |
| Calendario | `CalendarDays` |
| Attività | `ClipboardList` |
| Report | `BarChart3` |
| Notifiche | `Bell` |
| Clienti | `Building2` |
| Prodotti | `Package` |
| Utenti | `Users` |
| Impostazioni | `Settings` |
| Logout | `LogOut` |
| Logo app | `Zap` |
| Toggle sidebar | `ChevronLeft` / `ChevronRight` |

---

## 6. Animazioni e Transizioni

### 6.1 Animazioni Custom (definite in `globals.css`)

| Classe | Descrizione | Durata |
|---|---|---|
| `.animate-fade-in` | Fade-in + slide up 8px | 0.4s ease-out |
| `.animate-slide-in` | Slide da sinistra 16px + fade | 0.3s ease-out |
| `.animate-pulse-gentle` | Pulse opacità (100% → 70%) | 2s ease-in-out infinite |
| `.shimmer` | Effetto shimmer loading (gradient scan) | 1.5s infinite |
| `.animate-wiggle` | Campanella che oscilla (notifiche) | 0.6s ease-in-out |
| `.group-hover:animate-wiggle` | Wiggle al hover del gruppo | 0.6s |
| `.animate-notification-ping` | Ripple rosso su nuova notifica | 0.6s ease-out |

### 6.2 Animazioni shadcn/ui

- **Dialog / Select / Popover / Dropdown**: `animate-in fade-in zoom-in-95` (apertura), `animate-out fade-out zoom-out-95` (chiusura), con `slide-in-from-*` direzionali.
- **Hover transizioni**: `transition-all duration-200` su sidebar item, button, etc.

### 6.3 Animazioni Kanban (Drag & Drop)

- `.kanban-card-dragging`: `opacity-70`, `rotate-2deg`, `shadow-lg` durante il drag di card kanban.

---

## 7. Utility e Effetti Speciali

### 7.1 Glass Effect

```css
.glass {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
```

Usato nella topbar (`bg-background/80 backdrop-blur-lg`).

### 7.2 Scrollbar Custom

- Larghezza: `6px` (sottile)
- Track: trasparente
- Thumb: `oklch(0.55 0.05 250 / 0.3)`, hover `0.5` opacity
- Border-radius thumb: `3px`

### 7.3 Class Merging

Usare `cn()` da `@/lib/utils` per unire classi condizionali:

```tsx
import { cn } from "@/lib/utils";
// Internamente: twMerge(clsx(inputs))
```

### 7.4 Toast (Sonner)

Configurato in `src/app/(app)/layout.tsx`:
- `richColors` abilitato
- Posizione: `bottom-right`

---

## 8. Come Usare il Tema nel Codice

### 8.1 In un Server/Client Component

```tsx
// Usa direttamente le classi Tailwind — i token CSS sono mappati automaticamente
<Button variant="default">Azione</Button>
<Card className="p-6">
  <CardTitle> Titolo </CardTitle>
</Card>
```

### 8.2 Colori Semantici Custom

```tsx
{/* Successo */}
<span className="text-success bg-success/10 px-2 py-1 rounded">Completato</span>

{/* Warning */}
<span className="text-warning bg-warning/10 px-2 py-1 rounded">In attesa</span>
```

### 8.3 Dark Mode

Il toggle dark/light è gestito nella topbar. Per forzare un colore specifico per la dark mode:

```tsx
<div className="bg-card dark:bg-card text-card-foreground">
  {/* Si adatta automaticamente */}
</div>
```

### 8.4 Accesso ai Token via CSS

```css
.custom-element {
  color: var(--primary);
  background: var(--sidebar);
  border-radius: var(--radius);
}
```

---

## 9. Riferimenti File

| File | Ruolo |
|---|---|
| `src/app/globals.css` | Tema completo: token, dark mode, animazioni, utility |
| `src/app/layout.tsx` | Root layout, font Geist, AuthProvider |
| `src/app/(app)/layout.tsx` | Layout autenticato: AppProvider, Sidebar, Topbar, Toaster |
| `src/lib/utils.ts` | Funzione `cn()` (clsx + tailwind-merge) |
| `components.json` | Configurazione shadcn/ui |
| `src/components/ui/*.tsx` | 24 componenti shadcn/ui (new-york style) |
| `src/components/layout/sidebar.tsx` | Sidebar custom dell'app |
| `src/components/layout/topbar.tsx` | Topbar custom dell'app |
| `src/hooks/use-mobile.ts` | Hook rilevamento mobile |
| `src/lib/context.tsx` | AppProvider con stato globale (utente, notifiche, sidebar) |

---
