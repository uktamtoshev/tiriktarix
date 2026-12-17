"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import HeroMedallion, { MedallionAccent } from "@/components/ui/HeroMedallion";
import { heroMorphStyle } from "@/lib/heroMorph";
import { SHRINE_SIZES } from "@/lib/heroShrine";

/**
 * W3.1 «Ajdod uyg'onadi» — suhbat sahifasidagi portret.
 *
 * Ikki ko'rinish:
 * - `shrine` — kompyuterdagi chap ustun: kvadrat «mehrob». Tasvir bo'lsa
 *   (to'liq bo'yli yoki yaqin kadr) — o'sha, faqat belgisi bo'lsa — katta
 *   medalyon. Kvadrat o'lchami oldindan ma'lum: portret yuklanganda karta
 *   sakramaydi (CLS). Portretlarning aksariyati kvadrat, qolgani kesilmaydi.
 * - `compact` — telefondagi ixcham qator: kichik medalyon.
 *
 * Uyg'onish: tasvir sekin yaqinlashadi (Ken Burns), orqada mash'al nuri
 * nafas oladi, ramka burchakdan yonib chiqadi. Engil rejim va «harakatni
 * kamaytirish» — statik kadr, ramka darrov to'liq (globals.css, W3).
 */

/** Mash'al rangi — medalyon rangiga mos, iliqroq. */
const TORCH: Record<MedallionAccent, string> = {
  zar: "rgba(236,176,84,0.42)",
  feruza: "rgba(79,199,194,0.32)",
  nil: "rgba(110,150,220,0.36)",
  qon: "rgba(196,84,52,0.38)",
};

type Common = {
  emoji: string;
  portraitUrl?: string | null;
  alt: string;
  accent: MedallionAccent;
  /** Zal → suhbat o'tishida beriladi (lib/heroMorph.ts), boshqa paytda yo'q. */
  morphName?: string;
};

function torchStyle(accent: MedallionAccent): CSSProperties {
  return { "--tt-torch-color": TORCH[accent] } as CSSProperties;
}

export function HeroShrine({
  emoji,
  portraitUrl,
  fullUrl,
  alt,
  accent,
  morphName,
  children,
}: Common & {
  /** To'liq bo'yli kadr — bo'lmasa medalyon chiziladi. */
  fullUrl?: string | null;
  /** Tasvir ustidagi qatlam (tugmalar, soya). */
  children?: ReactNode;
}) {
  const morph = heroMorphStyle(morphName);
  return (
    <div className="relative aspect-square w-full overflow-hidden" style={fullUrl ? morph : undefined}>
      <div aria-hidden className="tt-torch absolute inset-0" style={torchStyle(accent)} />
      {fullUrl ? (
        <Image
          src={fullUrl}
          alt={alt}
          fill
          /* Kadr kesilmaydi: kvadrat bo'lmagan portret chetlarda bo'sh joy qoldiradi */
          className="tt-kenburns object-contain"
          sizes={SHRINE_SIZES}
          priority
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center pb-10">
          <HeroMedallion
            emoji={emoji}
            portraitUrl={portraitUrl}
            alt={alt}
            size="lg"
            accent={accent}
            className="tt-awake"
            style={morph}
          />
        </div>
      )}
      {/* Ramka chap yuqori burchakdan yonib chiqadi */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="tt-frame-ignite pointer-events-none absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)] text-zar"
        fill="none"
        stroke="currentColor"
      >
        <rect x="0.5" y="0.5" width="99" height="99" pathLength={1} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      {children}
    </div>
  );
}

export function HeroCompactPortrait({ emoji, portraitUrl, alt, accent, morphName }: Common) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center">
      <span aria-hidden className="tt-torch absolute -inset-2 rounded-full" style={torchStyle(accent)} />
      <HeroMedallion
        emoji={emoji}
        portraitUrl={portraitUrl}
        alt={alt}
        size="sm"
        accent={accent}
        className="tt-awake"
        style={heroMorphStyle(morphName)}
      />
      {/* Halqa tepadan yonib aylanadi */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        className="tt-frame-ignite pointer-events-none absolute inset-0 h-full w-full -rotate-90 text-zar-bright"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="50" cy="50" r="48.5" pathLength={1} strokeWidth="1.6" />
      </svg>
    </span>
  );
}
