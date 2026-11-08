"use client";

import { type ComponentProps, lazy, Suspense } from "react";
import type WarriorFigureType from "@/components/art/WarriorFigure";

/**
 * Jangchi siluet — kerak bo'lganda yuklanadi (B44). Sabablari CharacterLazy.tsx dagi bilan
 * bir xil: katta SVG lug'ati bellashuv va 3D-avatar sahifalarining birinchi JS bo'lagiga
 * kirmasin. Yuklanguncha o'sha o'lchamdagi bo'sh doira turadi.
 */
type Props = ComponentProps<typeof WarriorFigureType>;

const WarriorFigure = lazy(() => import("@/components/art/WarriorFigure"));

export default function WarriorFigureLazy(props: Props) {
  const size = props.size ?? 200;
  return (
    <Suspense
      fallback={
        <span
          aria-hidden
          style={{ width: size, height: size }}
          className={`block rounded-full bg-steel/60 ${props.className ?? ""}`}
        />
      }
    >
      <WarriorFigure {...props} />
    </Suspense>
  );
}
