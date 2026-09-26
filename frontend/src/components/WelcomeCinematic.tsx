"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/lang";

/**
 * Kirish/ro'yxatdan keyin bir martalik kinematik kirish — Active Theory
 * (activetheory.net) uslubida: qorong'i sahna, chang-zarrachalar maydoni,
 * markazda yorug' «orb», harfma-harf ochiladigan sarlavha, kinoning qora
 * chiziqlari (letterbox) va sichqonchaga ergashuvchi chuqurlik (parallax).
 *
 * Fonda — «mini-film»: loyihaning o'z tasvirlari (davr xaritasi va ajdodlar
 * portretlari) sekin kattalashib, bir-biriga o'tib boradi. Oldinda — «TIRIK
 * TARIX» harflari xiralikdan tiniqlashib chiqadi, so'ng butun yozuv kichikdan
 * kattaga o'sadi, ustidan yorug'lik chizig'i o'tadi. Zarrachalar — oddiy
 * Canvas 2D: WebGL kutubxonasi yo'q, maktab kompyuterida ham yengil.
 *
 * QACHON. Faqat kirish/ro'yxat muvaffaqiyatli bo'lganda: forma
 * {@link armWelcome} ni chaqiradi — bayroq (to'liq qayta yuklanganda ham
 * ishlaydi) va hodisa (qobiq sahifalar orasida qayta chizilmaydi, shuning
 * uchun bayroqni bir marta tekshirish yetmasdi). Takrorlanmaydi.
 *
 * O'TKAZIB YUBORISH. Istalgan joyga bosish, Escape yoki tugma. Harakat
 * qisqartirilgan rejimda (prefers-reduced-motion): zarrachalar, naplivlar va
 * harf animatsiyasi yo'q — bitta kadr, yozuv, ikki yarim soniya.
 */

const FLAG = "tirik-welcome";
/** Forma bayroqni qo'ygach shu hodisani yuboradi — komponent allaqachon chizilgan bo'lsa ham uyg'onsin. */
export const WELCOME_EVENT = "tirik-welcome";

export function armWelcome() {
  try {
    sessionStorage.setItem(FLAG, "1");
  } catch {
    // sessionStorage yopiq (maxfiy rejim) — hodisa baribir ketadi
  }
  window.dispatchEvent(new Event(WELCOME_EVENT));
}

function takeFlag(): boolean {
  try {
    const armed = sessionStorage.getItem(FLAG) === "1";
    if (armed) sessionStorage.removeItem(FLAG);
    return armed;
  } catch {
    return false;
  }
}

/**
 * Fon kadrlari — faqat HAQIQIY tarixiy tasvirlar: davr miniaturalari, jang
 * sahnalari, qo'lyozma sahifalari, fotosuratlar va xarita. AI yordamida
 * chizilgan «uslubiy byust»lar filmga olinmadi: katta ekranda ular tasvir
 * emas, plastmassa haykalga o'xshaydi (V327 dan keyin ular ajdod
 * sahifalaridan ham deyarli ketdi — 24 tasi haqiqiy tasvirga almashdi). Portretlar `public/portretlar/` dan (litsenziya bazada,
 * heroes.portrait_source), jang sahnalari va yuzlar `public/film/` dan
 * (litsenziya `public/film/MANBALAR.md` da; Amir Temur yuzi CC BY-SA —
 * muallif izohda ko'rsatilgan, bu shart).
 *
 * Hikoya tartibi: xarita → Jaloliddin (Sind) → Amir Temur yuzi → uning
 * janglari (Anqara, Bag'dod, Muzaffariylar) → Ulug'bek → Navoiy yuzi →
 * Bobur → Panipat → Qodiriy. `focus` — Ken Burns yo'nalishi, `fit` — kadr
 * ekranni to'ldiradimi (keng miniatura) yoki butunligicha ko'rinadimi (tik
 * portret).
 */
type Slide = { src: string; caption: string; focus: "tl" | "tr" | "bl" | "br" | "c"; fit: "cover" | "contain" };
const SLIDES: Slide[] = [
  { src: "/map3d/base.webp", caption: "O'zbekiston — ming yillik tarix", focus: "c", fit: "cover" },
  { src: "/portretlar/jaloliddin-manguberdi.webp", caption: "Jaloliddin Manguberdi · Sind daryosidan o'tish, qo'lyozma miniaturasi, 1596–1600", focus: "tl", fit: "contain" },
  { src: "/film/amir-temur-yuz.jpg", caption: "Amir Temur · M. Gerasimov rekonstruksiyasi (1941), rang: T. Fominykh, CC BY-SA 4.0", focus: "c", fit: "contain" },
  { src: "/film/ankara-1402.jpg", caption: "Anqara jangi, 1402 · Temur va Boyazid qo'shinlari, «Zafarnoma», 1436", focus: "tr", fit: "cover" },
  { src: "/film/bagdod-qamali-1401.jpg", caption: "Bag'dod qamali, 1401 · Temur qo'shin boshida, «Zafarnoma», 1435–36", focus: "bl", fit: "contain" },
  { src: "/film/temur-muzaffariylar-1573.jpg", caption: "Temur va Muzaffariylar jangi · «Nigoriston», Sheroz, 1573–74", focus: "br", fit: "contain" },
  { src: "/portretlar/mirzo-ulugbek.webp", caption: "Mirzo Ulug'bek · davr miniaturasi, 1425–1450", focus: "tl", fit: "contain" },
  { src: "/film/navoiy-portret-xv.jpg", caption: "Alisher Navoiy · XV asr portreti", focus: "c", fit: "contain" },
  { src: "/portretlar/bobur-qunduz-1598.jpg", caption: "Bobur · «Boburnoma» miniaturasi, 1598", focus: "tr", fit: "contain" },
  { src: "/film/panipat-1526.jpg", caption: "Panipat jangi, 1526 · Bobur to'plari, «Boburnoma», 1598", focus: "bl", fit: "cover" },
  { src: "/portretlar/abdulla-qodiriy.webp", caption: "Abdulla Qodiriy · fotosurat, 1938-yilgacha", focus: "c", fit: "contain" },
];

const TITLE = "TIRIK TARIX";
/** Bir kadr necha soniya turadi (keyingisi shu vaqtdan keyin boshlanadi). */
const SLIDE_MS = 1500;
/**
 * Kadrlar bir-biriga QO'SHILIB o'tadi (cross-dissolve): keyingi kadr
 * oldingisi so'nib bo'lguncha paydo bo'ladi. Ilgari ikkalasi bir nuqtada
 * nolga tushardi — har o'tishda qorong'i «chuqurcha» bo'lardi.
 */
const XFADE_MS = 900;
const TOTAL_MS = SLIDES.length * SLIDE_MS + XFADE_MS;
/** Harflar orasidagi kechikish — harfma-harf ochilish. */
const LETTER_STAGGER_MS = 90;
/** Chiqish so'nishi. */
const OUT_MS = 800;
/** Harakat qisqartirilgan rejimda — statik ko'rinish shuncha turadi. */
const REDUCED_MS = 2500;

const TXT = {
  ru: { subtitle: "Говори с предками", skip: "Пропустить", label: "Заставка Tirik tarix", cue: "Нажми, чтобы продолжить" },
  uz: { subtitle: "Ajdodlar bilan gaplash", skip: "O'tkazib yuborish", label: "Tirik tarix kirish sahnasi", cue: "Davom etish uchun bos" },
  uk: { subtitle: "Говори з предками", skip: "Пропустити", label: "Заставка Tirik tarix", cue: "Натисни, щоб продовжити" },
};

// ============================ Zarrachalar (Canvas 2D) ============================

type Particle = { x: number; y: number; z: number; r: number; vx: number; vy: number; tw: number };

/**
 * Oltin chang: uch qatlam chuqurlik (z), sekin ko'tarilish, miltillash.
 * Sichqoncha siljiganda yaqin zarrachalar ko'proq siljiydi — parallaks.
 */
function startParticles(canvas: HTMLCanvasElement, pointer: { x: number; y: number }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  let w = 0;
  let h = 0;
  let particles: Particle[] = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(220, (w * h) / 9000));
    particles = Array.from({ length: count }, () => {
      const z = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        r: 0.6 + z * 1.8,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -(0.05 + z * 0.22),
        tw: Math.random() * Math.PI * 2,
      };
    });
  };
  resize();
  window.addEventListener("resize", resize);

  let raf = 0;
  let t = 0;
  const draw = () => {
    t += 1;
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -4) {
        p.y = h + 4;
        p.x = Math.random() * w;
      }
      if (p.x < -4) p.x = w + 4;
      if (p.x > w + 4) p.x = -4;
      const px = p.x + pointer.x * 18 * p.z;
      const py = p.y + pointer.y * 12 * p.z;
      const alpha = 0.18 + p.z * 0.5 * (0.6 + 0.4 * Math.sin(t * 0.03 + p.tw));
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(243, 217, 139, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
    raf = window.requestAnimationFrame(draw);
  };
  raf = window.requestAnimationFrame(draw);
  return () => {
    window.cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}

// ================================ Komponent ================================

export default function WelcomeCinematic() {
  const t = useT(TXT);
  const pathname = usePathname();
  const [phase, setPhase] = useState<"hidden" | "playing" | "leaving">("hidden");
  const [reduced, setReduced] = useState(false);
  const timers = useRef<number[]>([]);
  const playing = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  /** Sichqoncha/barmoq o'rni, −1…1 — zarrachalar va kadrlar parallaksi uchun. */
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const play = () => {
      if (playing.current) return;
      playing.current = true;
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setReduced(prefersReduced);
      setPhase("playing");
      timers.current.push(window.setTimeout(() => setPhase("leaving"), prefersReduced ? REDUCED_MS : TOTAL_MS));
    };
    // Bayroq faqat brauzerda bor — holat effektda, lekin taymer orqali
    // (effekt tanasida sinxron setState chaqirilmasin). Har manzil
    // o'zgarishida qayta tekshiriladi — qobiq sahifalar orasida qolaveradi.
    const start = window.setTimeout(() => {
      if (takeFlag()) play();
    }, 0);
    const onArm = () => {
      takeFlag();
      play();
    };
    window.addEventListener(WELCOME_EVENT, onArm);
    return () => {
      window.clearTimeout(start);
      window.removeEventListener(WELCOME_EVENT, onArm);
    };
  }, [pathname]);

  // Yo'qolganda qayta ko'rsatishga ruxsat va taymerlarni tozalash
  useEffect(() => {
    if (phase !== "hidden") return;
    playing.current = false;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, [phase]);

  // Chiqish so'nishi tugagach — DOM dan olib tashlanadi
  useEffect(() => {
    if (phase !== "leaving") return;
    const id = window.setTimeout(() => setPhase("hidden"), OUT_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Ko'rsatilayotganda sahifa surilmasin, Escape — o'tkazib yuborish
  useEffect(() => {
    if (phase === "hidden") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPhase("leaving");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  // Zarrachalar va parallaks — faqat to'liq rejimda
  useEffect(() => {
    if (phase !== "playing" || reduced) return;
    const canvas = canvasRef.current;
    const stop = canvas ? startParticles(canvas, pointer.current) : () => {};
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      stageRef.current?.style.setProperty("--tt-px", pointer.current.x.toFixed(3));
      stageRef.current?.style.setProperty("--tt-py", pointer.current.y.toFixed(3));
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      stop();
      window.removeEventListener("pointermove", onMove);
    };
  }, [phase, reduced]);

  if (phase === "hidden") return null;

  const skip = () => setPhase("leaving");
  const letters = Array.from(TITLE);

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-label={t.label}
      onClick={skip}
      className={`fixed inset-0 z-[90] cursor-pointer overflow-hidden bg-[#05070b] text-parchment ${phase === "leaving" ? "tt-intro-out" : ""}`}
      style={{
        ["--tt-intro-slide-ms" as string]: `${SLIDE_MS + XFADE_MS}ms`,
        ["--tt-intro-total-ms" as string]: `${TOTAL_MS}ms`,
        ["--tt-px" as string]: "0",
        ["--tt-py" as string]: "0",
      }}
    >
      {/* ===== Fon-film: kadrlar chuqurlikda, sichqonchaga qarab siljiydi ===== */}
      <div className="tt-intro-parallax absolute inset-[-4%]" aria-hidden>
        {(reduced ? SLIDES.slice(0, 1) : SLIDES).map((s, i) => (
          <figure
            key={s.src}
            data-focus={s.focus}
            className={`absolute inset-0 m-0 ${reduced ? "opacity-60" : "tt-intro-slide opacity-0"}`}
            style={reduced ? undefined : { animationDelay: `${i * SLIDE_MS}ms` }}
          >
            {/*
              Hujjatli film usuli: arxiv tasvir ekranni to'ldirmaydi — orqada
              uning xira, qoraytirilgan va kattalashtirilgan nusxasi, oldinda
              esa asl rasm butunligicha (object-contain). Shunda 336×800 li
              miniatura cho'zilmaydi va bulanmaydi, kadr esa bo'sh qolmaydi.
            */}
            <img src={s.src} alt="" draggable={false} aria-hidden className="tt-intro-backdrop absolute inset-0 h-full w-full object-cover" />
            <img src={s.src} alt="" draggable={false} className={`tt-intro-photo absolute inset-0 h-full w-full ${s.fit === "cover" ? "object-cover" : "object-contain"}`} />
            <figcaption className="absolute bottom-[12%] left-[8%] max-w-[70%] font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/75 sm:text-[11px]">
              {s.caption}
            </figcaption>
          </figure>
        ))}
      </div>
      {/* Qorong'i vinyetka — yozuv o'qilsin, tasvir esa «film» bo'lib qolsin */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,7,11,0.2)_0%,rgba(5,7,11,0.75)_58%,rgba(5,7,11,0.97)_100%)]" aria-hidden />
      {/* Markazdagi yorug' «orb» — Active Theory sahnasidagi kabi nafas oladi */}
      {!reduced && <div className="tt-intro-orb absolute left-1/2 top-1/2 h-[46vmin] w-[46vmin] -translate-x-1/2 -translate-y-1/2 rounded-full" aria-hidden />}
      {/* Oltin chang */}
      {!reduced && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />}
      <div className="tt-grain absolute inset-0 opacity-40" aria-hidden />

      {/* ===== Kino chiziqlari (letterbox) — ochiladi ===== */}
      {!reduced && (
        <>
          <div className="tt-intro-bar absolute inset-x-0 top-0 h-[9vh] origin-top bg-[#05070b]" aria-hidden />
          <div className="tt-intro-bar absolute inset-x-0 bottom-0 h-[9vh] origin-bottom bg-[#05070b]" aria-hidden />
        </>
      )}

      {/* ===== Sarlavha: harfma-harf, so'ng o'sish va yorug'lik chizig'i ===== */}
      <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
        <h1
          aria-label={TITLE}
          className={`tt-intro-heading max-w-full whitespace-nowrap px-4 font-display text-[clamp(1.9rem,6.4vw,5.2rem)] font-bold uppercase leading-none ${reduced ? "tracking-[0.3em]" : "tt-intro-title"}`}
        >
          {letters.map((ch, i) => (
            <span
              key={i}
              aria-hidden
              className={`tt-intro-glyph inline-block ${ch === " " ? "w-[0.35em]" : ""} ${reduced ? "" : "tt-intro-letter"}`}
              style={reduced ? undefined : { animationDelay: `${300 + i * LETTER_STAGGER_MS}ms` }}
            >
              {ch === " " ? " " : ch}
            </span>
          ))}
          {!reduced && <span className="tt-intro-sweep pointer-events-none absolute inset-0" aria-hidden />}
        </h1>
        <p className={`mt-6 font-quote text-lg italic text-parchment/85 sm:text-2xl ${reduced ? "" : "tt-intro-sub"}`}>
          {t.subtitle}
        </p>
      </div>

      {/* ===== Pastki qator: jarayon chizig'i, taklif, o'tkazib yuborish ===== */}
      {!reduced && <div className="tt-intro-progress absolute bottom-0 left-0 h-px bg-[linear-gradient(90deg,transparent,#f3d98b)]" aria-hidden />}
      <p className="tt-intro-cue absolute bottom-[11vh] left-1/2 -translate-x-1/2 font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-parchment/50" aria-hidden>
        {t.cue}
      </p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
        className="absolute bottom-[11vh] right-6 rounded-full border border-zar/40 bg-obsidian/50 px-4 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-zar/90 backdrop-blur transition hover:border-zar hover:text-zar-bright sm:right-10"
      >
        {t.skip} →
      </button>
    </div>
  );
}
