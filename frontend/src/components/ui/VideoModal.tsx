"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VideoSource } from "@/lib/video";
import { useT } from "@/lib/lang";

const YT_NOCOOKIE_ORIGIN = "https://www.youtube-nocookie.com";

const TXT = {
  ru: { close: "Закрыть", author: "Автор", openOnYoutube: "Открыть на YouTube" },
  en: { close: "Close", author: "Author", openOnYoutube: "Open on YouTube" },
  uz: { close: "Yopish", author: "Muallif", openOnYoutube: "YouTube'da ochish" },
  uk: { close: "Закрити", author: "Автор", openOnYoutube: "Відкрити на YouTube" },
};

/**
 * Video oynasi. Iframe faqat shu oyna ochilganda paydo bo'ladi — sahifa
 * yuklanganda YouTube skriptlari umuman so'ralmaydi (fasad naqshi).
 *
 * youtube-nocookie ishlatiladi: bola videoni ko'rmaguncha kuzatuv kukisi
 * qo'yilmaydi. Bu bolalar mahsuloti, shuning uchun standart domen emas.
 *
 * Pleer holati YouTube IFrame API ning postMessage protokoli orqali kuzatiladi
 * (enablejsapi=1) — tashqi skript ham, npm paketi ham kerak emas. `onEnded`
 * video oxiriga yetganda (ENDED) BIR MARTA chaqiriladi; XP ning halolligini
 * baribir server tekshiradi (start/complete orasidagi vaqt).
 */
export default function VideoModal({
  video,
  titleUz,
  attributionUz,
  onClose,
  onEnded,
}: {
  video: VideoSource;
  titleUz: string;
  /** Kanal/muallif — atributsiya majburiy. */
  attributionUz: string;
  onClose: () => void;
  /** Video to'liq tugaganda (ENDED) bir marta chaqiriladi. */
  onEnded?: () => void;
}) {
  const t = useT(TXT);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<Element | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const endedRef = useRef(false);
  const onEndedRef = useRef(onEnded);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  // YouTube pleeri bilan «qo'l berishish»: iframe'ga listening yuboriladi,
  // javoban pleer holat xabarlarini (infoDelivery / onStateChange) yubora boshlaydi.
  useEffect(() => {
    if (video.kind !== "YOUTUBE") return;

    const post = (message: object) => {
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify(message), YT_NOCOOKIE_ORIGIN);
    };
    const fireEnded = () => {
      if (endedRef.current) return;
      endedRef.current = true;
      onEndedRef.current?.();
    };
    let connected = false;
    const handshake = setInterval(() => {
      post({ event: "listening", id: "tt-film", channel: "widget" });
    }, 500);

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT_NOCOOKIE_ORIGIN) return;
      let data: { event?: string; info?: number | { playerState?: number } };
      try {
        data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!connected) {
        connected = true;
        clearInterval(handshake);
        post({ event: "command", func: "addEventListener", args: ["onStateChange"], id: "tt-film", channel: "widget" });
      }
      // 0 = ENDED (YouTube IFrame API holat kodi)
      if (data.event === "onStateChange" && data.info === 0) fireEnded();
      if (
        data.event === "infoDelivery" &&
        typeof data.info === "object" &&
        data.info?.playerState === 0
      ) {
        fireEnded();
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      clearInterval(handshake);
      window.removeEventListener("message", onMessage);
    };
  }, [video]);

  /** Sarlavhani pastga tortish (px) — 100 dan oshsa oyna yopiladi. */
  const [dragY, setDragY] = useState(0);
  const dragStart = useRef<number | null>(null);
  // Tortish paytida pleyer (boshqa domendagi iframe) barmoq hodisalarini «yutib» qo'ymasin
  const [dragging, setDragging] = useState(false);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    previouslyFocused.current = document.activeElement;
    closeRef.current?.focus();
    document.addEventListener("keydown", handleKey);
    // Orqa fon aylanmasin
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = overflow;
      (previouslyFocused.current as HTMLElement | null)?.focus?.();
    };
  }, [handleKey]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titleUz}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-obsidian/90 sm:p-4"
      onClick={onClose}
    >
      {/* Telefonda (M6.8) butun ekran; sarlavhani pastga tortish — yopadi */}
      <div
        className="tt-rise flex w-full max-w-4xl flex-col overflow-hidden bg-obsidian max-sm:h-dvh max-sm:justify-center max-sm:pb-safe max-sm:pt-safe sm:rounded-md sm:border sm:border-zar/40"
        style={dragY > 0 ? { transform: `translateY(${dragY}px)`, transition: "none" } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex touch-none items-start justify-between gap-4 border-b border-steel-2 px-5 py-3 max-sm:order-first"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button, a")) return;
            dragStart.current = e.clientY;
            setDragging(true);
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (dragStart.current === null) return;
            setDragY(Math.max(0, e.clientY - dragStart.current));
          }}
          onPointerUp={(e) => {
            // Masofa hodisadan: tez tortishda holat hali yangilanmagan bo'ladi
            const pulled = dragStart.current === null ? 0 : e.clientY - dragStart.current;
            dragStart.current = null;
            setDragging(false);
            setDragY(0);
            if (pulled > 100) onClose();
          }}
          onPointerCancel={() => {
            dragStart.current = null;
            setDragging(false);
            setDragY(0);
          }}
        >
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold uppercase tracking-[0.06em] text-marble">
              {titleUz}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-dust">
              {video.platformUz} · {attributionUz}
            </p>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label={t.close}
            className="min-h-11 shrink-0 rounded-sm border border-zar/40 px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-zar transition-colors hover:border-zar hover:text-zar-bright"
          >
            {t.close} ✕
          </button>
        </div>

        {video.kind === "OWN" ? (
          <video
            src={video.url}
            controls
            autoPlay
            onEnded={() => {
              if (!endedRef.current) {
                endedRef.current = true;
                onEndedRef.current?.();
              }
            }}
            className={`h-auto w-full bg-black ${dragging ? "pointer-events-none" : ""}`}
          />
        ) : video.kind === "YOUTUBE" ? (
          <div className={`relative aspect-video w-full bg-black ${dragging ? "pointer-events-none" : ""}`}>
            <iframe
              ref={iframeRef}
              src={`${video.embedUrl}&autoplay=1&enablejsapi=1${
                typeof window === "undefined" ? "" : `&origin=${encodeURIComponent(window.location.origin)}`
              }`}
              title={titleUz}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 h-full w-full"
            />
          </div>
        ) : null}

        {video.kind === "YOUTUBE" && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-dust">
            <span>
              {t.author}: {attributionUz}
            </span>
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-zar transition-colors hover:text-zar-bright"
            >
              {t.openOnYoutube} →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
