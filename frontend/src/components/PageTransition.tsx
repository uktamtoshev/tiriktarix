"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GirihMandala } from "@/components/ui/Ornament";
import { useMotionLevel } from "@/lib/lite";
import { wasViewTransitionNavigation, isViewTransitionRunning } from "@/lib/viewTransition";

/** Pardaning umumiy davomiyligi (CSS bilan bir xil — globals.css). */
const SPIN_MS = 620;
/** O'rtacha Android uchun qisqa variant (tt-page-spin-short, globals.css). */
const SPIN_SHORT_MS = 320;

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
 * parda umuman chiqmaydi (lib/lite.tsx bilan bir xil qoida); o'rtacha Androidda
 * u qisqa (320 ms) variantda chiqadi (`useMotionLevel`).
 *
 * «Yo'l o'zgardimi — pardani yoq» qarori RENDER vaqtida qabul qilinadi
 * (EraBackdrop.tsx dagi kabi: React'ning «oldingi renderdan ma'lumot
 * saqlash» usuli), effekt esa faqat pardani BIR SONIYADAN KEYIN o'chiradi —
 * shunda effekt ichida sinxron setState chaqirilmaydi.
 */
export default function PageTransition() {
  const pathname = usePathname();
  const level = useMotionLevel();
  const [shown, setShown] = useState({ path: pathname, spinning: false });

  if (shown.path !== pathname) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // View transition (darvozadan modulga, lib/viewTransition.ts) o'zi animatsiya qiladi — parda kerak emas
    setShown({
      path: pathname,
      spinning: level !== "none" && !reduced && !isViewTransitionRunning() && !wasViewTransitionNavigation(pathname),
    });
  }

  useEffect(() => {
    if (!shown.spinning) return;
    const ms = level === "short" ? SPIN_SHORT_MS : SPIN_MS;
    const t = window.setTimeout(() => setShown((s) => ({ ...s, spinning: false })), ms);
    return () => window.clearTimeout(t);
  }, [shown.spinning, shown.path, level]);

  if (!shown.spinning) return null;

  return (
    <div
      aria-hidden
      className={`${level === "short" ? "tt-page-spin-short" : "tt-page-spin"} pointer-events-none fixed inset-0 z-[80]`}
    >
      <div className="tt-page-spin-glyph absolute left-1/2 top-1/2 h-[46vmax] w-[46vmax] -translate-x-1/2 -translate-y-1/2 text-zar">
        <GirihMandala className="h-full w-full" />
      </div>
    </div>
  );
}
