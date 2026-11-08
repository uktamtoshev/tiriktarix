"use client";

import { type ComponentProps, lazy, Suspense } from "react";
import type CharacterType from "@/components/art/Character";

/**
 * Qahramon figurasi — kerak bo'lganda yuklanadi (B44).
 *
 * Character.tsx katta SVG lug'ati (barcha jihozlar) bo'lib, sarlavha va o'qituvchi
 * sahifalarida faqat kichik "bosh" ko'rinishi uchun kerak. Sinxron import qilinsa u
 * har sahifaning birinchi JS bo'lagiga kirib, sust telefonda ochilishni sekinlashtirardi.
 * Yuklanguncha o'sha o'lchamdagi doira turadi — maket sakramaydi.
 *
 * NEGA `lazy` + Suspense, `next/dynamic` emas: `next/dynamic` ning `loading` komponenti
 * propslarni olmaydi, ya'ni o'lchamni bilmaydi. Natija bir xil — alohida JS bo'lagi.
 *
 * Qahramon darrov kerak joylar (profil, qurolxona, ro'yxat) to'g'ridan-to'g'ri
 * `Character` ni import qiladi — ularga bu o'ram kerak emas.
 */
type Props = ComponentProps<typeof CharacterType>;

const Character = lazy(() => import("@/components/art/Character"));

export default function CharacterLazy(props: Props) {
  const size = props.size ?? 240;
  return (
    <Suspense
      fallback={
        <span
          aria-hidden
          style={{ width: size, height: size }}
          className="block rounded-full bg-steel/60"
        />
      }
    >
      <Character {...props} />
    </Suspense>
  );
}
