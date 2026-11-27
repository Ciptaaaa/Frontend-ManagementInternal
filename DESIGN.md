# DESIGN.md — Internal Leave & Reimbursement Workspace

## Identity & Character
- **Concept:** "Buku Kas & Arsip Personalia" (Warm Editorial Ledger). Built for a tight 11-20 person Indonesian team submitting leave requests, uploading medical certificates, and tracking expense reimbursements.
- **Dials:** `Dial: ENERGY 2 / RHYTHM 2 / MOTION 2`
- **Identity Motif:**
  1. **Perforated Receipt & Ledger Rule:** Key vouchers (Leave Preview Voucher and Reimbursement Slip) use a dashed horizontal rule (`border-dashed`) separating header metadata from calculated figures, paired with tabular monospace numbers (`font-mono tabular-nums`).
  2. **Quota Ledger Meter:** Leave balance is presented as a segmented horizontal bar showing `Disetujui` (solid forest), `Menunggu` (amber stripes), and `Sisa Kuota` (paper surface), never a generic circular chart.

## Color Palette (2 Core + 1 Accent + Neutrals)
All pairings verified with `contrast-check.py` for WCAG AA (4.5:1 normal, 3:1 large & UI boundaries).

### Light Mode ("Kertas Arsip")
- **Canvas Background:** `#F7F5F0` (Warm Archive Paper)
- **Elevated Surface:** `#FFFFFF` (Pure Sheet)
- **Muted Surface:** `#EFECE4` (Ledger Row Tint)
- **Primary Ink (Core 1):** `#161816` (16.4:1 on `#F7F5F0`, 17.9:1 on `#FFFFFF`)
- **Secondary Ink:** `#474B45` (7.9:1 on `#F7F5F0`, 8.6:1 on `#FFFFFF`)
- **Structural Border (3:1 Non-Text):** `#807C72` (3.76:1 on `#F7F5F0`, 4.10:1 on `#FFFFFF`)
- **Subtle Divider:** `#D8D3C8` (decorative row separator, always paired with text alignment)
- **Brand Primary (Core 2 - Emerald Forest):** `#0F5338` (8.94:1 with `#FFFFFF` text)
- **Deliberate Accent (Terracotta Stamp):** `#9E3B16` (6.67:1 with `#FFFFFF` text) — used only for primary urgency markers (e.g. "Wajib Ganti Password", "Saldo Minus", or primary submit stamp).

### Dark Mode ("Arsip Malam")
- **Canvas Background:** `#111412` (Deep Slate Ink)
- **Elevated Surface:** `#181C19` (Card Sheet)
- **Muted Surface:** `#202622` (Row Tint)
- **Primary Ink:** `#F2EFE9` (15.8:1 on `#111412`, 14.3:1 on `#181C19`)
- **Secondary Ink:** `#B8B4AA` (8.5:1 on `#111412`, 7.7:1 on `#181C19`)
- **Structural Border (3:1 Non-Text):** `#6B736D` (3.65:1 on `#111412`, 3.30:1 on `#181C19`)
- **Subtle Divider:** `#2A312C`
- **Brand Primary (Emerald Light):** `#5EEAD4` on dark badge (`#0D2E22` bg, 10.6:1) or `#146B48` button with `#FFFFFF` text (6.36:1)
- **Deliberate Accent (Terracotta Warm):** `#FDBA74` on `#2E160B` (9.2:1)

### Semantic Status Pairings (Text + Icon + Border >= 3:1)
- **PENDING:** Light `#78350F` text on `#FEF3C7` bg, border `#B45309` | Dark `#FDE68A` text on `#2E1F08` bg, border `#D97706`
- **APPROVED / VALID:** Light `#064E3B` text on `#D1FAE5` bg, border `#047857` | Dark `#A7F3D0` text on `#072B20` bg, border `#10B981`
- **REJECTED / INVALID:** Light `#7F1D1D` text on `#FEE2E2` bg, border `#B91C1C` | Dark `#FECACA` text on `#300D0D` bg, border `#EF4444`
- **PAID:** Light `#1E3A8A` text on `#DBEAFE` bg, border `#1D4ED8` | Dark `#BFDBFE` text on `#0F2042` bg, border `#3B82F6`
- **CANCELLED:** Light `#374151` text on `#E5E7EB` bg, border `#6B7280` | Dark `#D1D5DB` text on `#1F2937` bg, border `#9CA3AF`

## Typography (R-06, R-31)
- **Heading & Body:** `'Plus Jakarta Sans'`, system sans fallback. Chosen for Indonesian corporate readability and warm geometric proportions.
- **Numeric & Ledger Data:** `'JetBrains Mono'`, monospace fallback. Chosen strictly for IDR currency amounts (`Rp 1.250.000`), working-day counts (`3 hari`), dates (`2026-11-27`), and SHA/ID references so digits align vertically in tables.

## Radius, Elevation & Motion (R-10, R-11, R-12, R-13, R-19)
- **Border Radius Hierarchy:**
  - Containers & Ledger Sheets: `8px` (`rounded-lg`)
  - Inputs & Buttons: `6px` (`rounded-md`)
  - Status Stamps: `4px` (`rounded`) — rectangular stamp aesthetic, never pill-shaped (`rounded-full` is forbidden).
- **Shadow:** Flat surface hierarchy with crisp `1px` borders. Elevation shadow (`shadow-lg`) is reserved strictly for modal dialogs and mobile navigation drawer.
- **Glassmorphism & Glow:** Zero glassmorphism. Zero decorative glow.
- **Motion (Dial 2):** Purposeful interactive transitions:
  1. Magic UI `AnimatedThemeToggler` (View Transitions API circular clip-path reveal on explicit theme toggle click).
  2. Landing Login interactive policy slip switcher (`motion/react` spring `layoutId` tab indicator + `AnimatePresence` slip crossfade + staggered entrance) so employees can inspect H-1 leave, H+1 sick note, and SHA-256 receipt rules before signing in.
  3. All motion checks `useReducedMotion()` and `@media (prefers-reduced-motion: reduce)`.

## Decision Log (R-31)
1. **Why warm archive paper (`#F7F5F0`) & deep forest (`#0F5338`)?** Evokes physical Indonesian HR/finance ledger books and tax receipts rather than a generic tech SaaS blue/purple palette.
2. **Why decision-first layout instead of 4 stat cards + chart?** Users open this app to submit leave/reimbursement or approve pending queues; the top of the dashboard directly pairs the quota balance bar with the active submission queue.
3. **Why Plus Jakarta Sans + JetBrains Mono?** Plus Jakarta Sans is crafted for Indonesian multi-syllable words, while JetBrains Mono aligns Rupiah figures and day deductions in ledger columns.
4. **Why varied spacing (RHYTHM 2)?** Dense `12px` padding inside data tables maximizes scannable rows, while `24px–32px` breathing room around form vouchers separates input from historical logs.
5. **Why rectangular stamp badges (`4px` radius)?** Mimics physical "LUNAS / DISETUJUI" ink stamps on reimbursement receipts and avoids AI capsule-pill clichés.
6. **Why Lucide React icons + BrandLogo mark (R-04 / R-23 / R-37 owner override)?** Explicitly requested by the product owner: `BrandLogo` combines a deep-forest ledger bookmark (`BookMarked`) with a terracotta corner stamp dot, and semantic `lucide-react` icons (`BookOpenCheck`, `CalendarDays`, `ReceiptText`, `CalendarClock`, `UserCheck`, `FileCheck2`, `WalletCards`, `Users`, `ScrollText`) represent each HR/finance workflow without generic sparkles.
