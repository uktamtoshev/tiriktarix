"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GirihMandala } from "@/components/ui/Ornament";
import { useLite } from "@/lib/lite";

/** Pardaning umumiy davomiyligi (CSS bilan bir xil — globals.css). */
const SPIN_MS = 620;

/**
 * Sahifa almashinuvi — qisqa «girdob» effekti.
 *
 * Havola bosilgach yangi sahifa darhol render bo'ladi (Next shunday ishlaydi),
 * lekin aynan shu lahzada ekranni girih mandalasi bosib, aylanib-kichrayib
 * yopadi — foydalanuvchi eski va yangi sahifa orasidagi sakrashni ko'rmaydi,
 * parda ochilganda allaqachon boshqa manzara turadi.
 *
 * Faqat YO'NALISH o'zgarganda ishlaydi (usePathname), shuning uchun bir xil
 * sahifada filtr/chip bosish kabi ichki holat o'zgarishlari pardani
 * qo'zg'atmaydi. Sust qurilma yoki «harakatni qisqartirish» yoqilgan bo'lsa —
 * parda umuman chiqmaydi (lib/lite.tsx bilan bir xil qoida).
 *
 * «Yo'l o'zgardimi — pardani yoq» qarori RENDER vaqtida qabul qilinadi
 * (EraBackdrop.tsx dagi kabi: React'ning «oldingi renderdan ma'lumot
 * saqlash» usuli), effekt esa faqat pardani BIR SONIYADAN KEYIN o'chiradi —
 * shunda effekt ichida sinxron setState chaqirilmaydi.
 */
export default function PageTransition() {
  const pathname = usePathname();
  const lite = useLite();
  const [shown, setShown] = useState({ path: pathname, spinning: false });

  if (shown.path !== pathname) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setShown({ path: pathname, spinning: !lite && !reduced });
  }

  useEffect(() => {
    if (!shown.spinning) return;
    const t = window.setTimeout(() => setShown((s) => ({ ...s, spinning: false })), SPIN_MS);
    return () => window.clearTimeout(t);
  }, [shown.spinning, shown.path]);

  if (!shown.spinning) return null;

  return (
    <div aria-hidden className="tt-page-spin pointer-events-none fixed inset-0 z-[80]">
      <div className="tt-page-spin-glyph absolute left-1/2 top-1/2 h-[46vmax] w-[46vmax] -translate-x-1/2 -translate-y-1/2 text-zar">
        <GirihMandala className="h-full w-full" />
      </div>
    </div>
  );
}
