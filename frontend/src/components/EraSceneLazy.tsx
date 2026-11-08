"use client";

import dynamic from "next/dynamic";

/**
 * Davr manzarasi — alohida JS bo'lagidan yuklanadi (B44).
 *
 * eraScenes.tsx (1600+ qator SVG) ilgari lending kartochkalari (GateCard) va butun ichki
 * qobiq (EraBackdrop) tomonidan sinxron import qilinardi, ya'ni har sahifaning birinchi JS
 * bo'lagiga kirardi. Endi bu bo'lak sahifa interaktiv bo'lgach yuklanadi; birinchi kadrda
 * orqa fon oddiy obsidian — sahna keyin sekin yonib chiqadi. Serverda chizilmaydi.
 */
const EraSceneLazy = dynamic<{ code: string | null; id: string }>(
  () => import("@/components/eraScenes"),
  { ssr: false, loading: () => null },
);

export default EraSceneLazy;
