"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { authApi, type NotificationFeed, type NotificationItem } from "@/lib/api";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { badgeLabel, emojiFor, fmtAgo, itemBody, itemTitle, POLL_INTERVAL_MS, shouldPoll } from "@/lib/notifications";
import Panel from "@/components/ui/Panel";
import { AdminCard } from "@/components/admin/ui";

const TXT = {
  uz: {
    aria: "Bildirishnomalar",
    ariaCount: (n: number) => `Bildirishnomalar — ${n} ta yangi`,
    title: "Bildirishnomalar",
    empty: "Hali xabar yo'q",
    markAll: "Hammasini o'qildi deb belgilash",
    loading: "Yuklanmoqda…",
    failed: "Yuklab bo'lmadi. Keyinroq urinib ko'ring.",
    unreadMark: "Yangi",
  },
  ru: {
    aria: "Уведомления",
    ariaCount: (n: number) => `Уведомления — новых: ${n}`,
    title: "Уведомления",
    empty: "Пока нет уведомлений",
    markAll: "Отметить все прочитанными",
    loading: "Загрузка…",
    failed: "Не удалось загрузить. Попробуйте позже.",
    unreadMark: "Новое",
  },
  en: {
    aria: "Notifications",
    ariaCount: (n: number) => `Notifications — new: ${n}`,
    title: "Notifications",
    empty: "No notifications yet",
    markAll: "Mark all as read",
    loading: "Loading…",
    failed: "Could not load. Try later.",
    unreadMark: "New",
  },
};

const BASE = "/api/me/notifications";
/** Kutilgan 2 daqiqalik tikdan biroz oldin kelgan taymer «hali erta» deb o'tkazib yuborilmasin. */
const POLL_SLACK_MS = 5_000;
/** Lentadagi qatorlar soni (server ham 30 dan oshirmaydi). */
const FEED_LIMIT = 30;

/**
 * So'rov mijozi: o'qituvchi paneli o'z tokeni bilan (teacherApi), o'quvchi sayt tokeni bilan
 * (authApi). Teacher moduli faqat kerak bo'lganda yuklanadi — bola sahifalariga tushmaydi.
 */
async function call<T>(mode: "pupil" | "teacher", path: string, init?: RequestInit): Promise<T> {
  if (mode === "teacher") {
    const { teacherApi } = await import("@/lib/teacher");
    return teacherApi<T>(path, init);
  }
  return authApi<T>(path, init);
}

/** Faqat sayt ichidagi manzillar havola bo'ladi (server yozadi, lekin baribir himoya). */
function safeLink(link: string | null): string | null {
  return link && link.startsWith("/") && !link.startsWith("//") ? link : null;
}

function BellIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

/**
 * Qo'ng'iroqcha (B29): sayt ichidagi bildirishnomalar. Push, e-mail va SMS yo'q.
 *
 * SO'ROV. O'qilmaganlar soni (arzon GET /count) mount da va keyin har 2 daqiqada, FAQAT ochiq
 * varaqda so'raladi; yashirin varaq jim, qaytganda (2 daqiqadan ko'p o'tgan bo'lsa) darrov
 * yangilanadi. Ro'yxat — faqat qo'ng'iroqcha ochilganda; shundan keyin hammasi «o'qildi» deb
 * belgilanadi (yangilari bu ochilish davomida ajratib ko'rsatiladi).
 *
 * `variant="row"` — telefon menyusida: tugma butun qator, ro'yxat uning ostida ochiladi.
 */
export default function NotificationBell({
  mode,
  variant = "icon",
  onUnread,
}: {
  mode: "pupil" | "teacher";
  variant?: "icon" | "row";
  /** O'qilmaganlar soni o'zgarganda (masalan, telefonda burgerdagi nuqta uchun). */
  onUnread?: (count: number) => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Shu ochilishda yangi bo'lgan qatorlar (id) — ajratib ko'rsatiladi. */
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const [seenSent, setSeenSent] = useState(true);
  /** «x oldin» matni uchun joriy vaqt: ochilganda olinadi (render paytida Date.now() chaqirilmaydi). */
  const [nowTs, setNowTs] = useState(0);
  const lastAt = useRef(0);
  const openRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    onUnread?.(unread);
  }, [unread, onUnread]);

  // ---------- Son: mount da, har 2 daqiqada va varaq qaytganda ----------
  useEffect(() => {
    let alive = true;
    const visible = () => document.visibilityState === "visible";
    const refresh = () => {
      lastAt.current = Date.now();
      call<{ unread?: number }>(mode, `${BASE}/count`)
        .then((r) => {
          // Ro'yxat ochiq turganda son ko'rsatilmaydi — hammasi allaqachon ko'rilgan
          if (alive && !openRef.current && typeof r?.unread === "number") setUnread(r.unread);
        })
        .catch(() => {
          // tarmoq yo'q yoki sessiya tugagan — qo'ng'iroqcha jim turadi, keyingi tikda qayta urinadi
        });
    };
    if (visible()) refresh();
    const timer = window.setInterval(() => {
      if (shouldPoll(visible(), lastAt.current, Date.now(), POLL_INTERVAL_MS - POLL_SLACK_MS)) refresh();
    }, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (shouldPoll(visible(), lastAt.current, Date.now())) refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mode]);

  const markSeen = useCallback(() => {
    return call<void>(mode, `${BASE}/seen`, { method: "POST", body: JSON.stringify({}) })
      .then(() => {
        setSeenSent(true);
        setUnread(0);
      })
      .catch(() => setSeenSent(false));
  }, [mode]);

  const close = useCallback((refocus: boolean) => {
    openRef.current = false;
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }, []);

  // ---------- Ochish: ro'yxat, keyin «o'qildi» ----------
  const openPanel = () => {
    openRef.current = true;
    setOpen(true);
    setFailed(false);
    setNowTs(Date.now());
    call<NotificationFeed>(mode, `${BASE}?limit=${FEED_LIMIT}`)
      .then((feed) => {
        const list = Array.isArray(feed?.items) ? feed.items : [];
        setItems(list);
        setFresh(new Set(list.filter((i) => !i.read).map((i) => i.id)));
        setNowTs(Date.now());
        if (list.some((i) => !i.read)) {
          setSeenSent(false);
          void markSeen();
          // Yangi topshiriq belgisi (Vazifalar) ham yangilansin
          window.dispatchEvent(new Event("tirik-notify"));
        } else {
          setUnread(0);
        }
      })
      .catch(() => setFailed(true));
  };

  const toggle = () => {
    if (open) close(false);
    else openPanel();
  };

  const markAll = () => {
    setFresh(new Set());
    if (!seenSent) void markSeen();
  };

  // ---------- Tashqarida bosish va Escape bilan yopish ----------
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const label = unread > 0 ? t.ariaCount(unread) : t.aria;
  const badge =
    unread > 0 ? (
      <span
        data-testid="bell-badge"
        aria-hidden
        className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-qon px-1 text-[11px] font-bold leading-none text-white"
      >
        {badgeLabel(unread)}
      </span>
    ) : null;
  const ring = unread > 0 && !lite ? "tt-ember" : "";

  const list = (
    <div className="max-h-[70dvh] overflow-y-auto normal-case font-normal tracking-normal" aria-live="polite">
      {failed ? (
        <p className="px-4 py-6 text-center text-sm text-dust">{t.failed}</p>
      ) : items === null ? (
        <p className="px-4 py-6 text-center text-sm text-dust">{t.loading}</p>
      ) : items.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-dust">{t.empty}</p>
      ) : (
        <ul className="divide-y divide-steel-2/60">
          {items.map((item) => {
            const href = safeLink(item.link);
            const body = itemBody(item, lang);
            const isFresh = fresh.has(item.id);
            const content = (
              <>
                <span aria-hidden className="mt-0.5 text-lg leading-none">
                  {emojiFor(item.kind)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug text-marble">
                    {itemTitle(item, lang)}
                    {isFresh && <span className="sr-only"> — {t.unreadMark}</span>}
                  </span>
                  {body && <span className="mt-0.5 block text-xs leading-snug text-dust">{body}</span>}
                  <span className="mt-1 block text-[11px] text-dust/80">{fmtAgo(item.createdAt, lang, nowTs)}</span>
                </span>
              </>
            );
            const cls = `flex min-h-[44px] items-start gap-3 px-4 py-3 text-start transition ${
              isFresh ? "bg-zar/10" : ""
            } ${href ? "hover:bg-zar/15 focus-visible:bg-zar/15" : ""}`;
            return (
              <li key={item.id} data-testid="bell-item" data-fresh={isFresh ? "1" : "0"}>
                {href ? (
                  <Link href={href} onClick={() => close(false)} className={cls}>
                    {content}
                  </Link>
                ) : (
                  <div className={cls}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {(fresh.size > 0 || !seenSent) && items && items.length > 0 && (
        <div className="border-t border-steel-2/60 p-2">
          <button
            type="button"
            onClick={markAll}
            className="min-h-[44px] w-full rounded-sm px-3 text-xs font-semibold uppercase tracking-[0.12em] text-zar hover:text-zar-bright"
          >
            {t.markAll}
          </button>
        </div>
      )}
    </div>
  );

  // AdminCard o'z ichki bo'shlig'ini (p-4) qo'shadi — ro'yxat chetgacha cho'zilsin (-m-4)
  const card =
    mode === "teacher" ? (
      <AdminCard title={t.title}>
        <div className="-m-4">{list}</div>
      </AdminCard>
    ) : (
      <Panel tone="hollow">
        <h2 className="border-b border-steel-2/60 px-4 py-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/90">
          {t.title}
        </h2>
        {list}
      </Panel>
    );

  if (variant === "row") {
    return (
      <div ref={rootRef} className="w-full">
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          aria-label={label}
          aria-expanded={open}
          className="flex min-h-[44px] w-full items-center justify-between rounded-sm border border-steel-2 bg-steel/50 px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.18em] text-dust transition hover:border-zar/40 hover:text-marble"
        >
          <span className="flex items-center gap-2">
            <BellIcon className={`h-4 w-4 text-zar ${ring}`} />
            {t.title}
            {unread > 0 && (
              <span
                data-testid="bell-badge"
                aria-hidden
                className="grid h-5 min-w-5 place-items-center rounded-full bg-qon px-1 text-[11px] font-bold leading-none text-white"
              >
                {badgeLabel(unread)}
              </span>
            )}
          </span>
          <span aria-hidden className="text-zar/60">
            {open ? "–" : "+"}
          </span>
        </button>
        {open && (
          <div role="region" aria-label={t.title} className="mt-2 rounded-lg bg-obsidian normal-case font-normal tracking-normal">
            {card}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={t.title}
        className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full border bg-steel/70 text-zar transition hover:border-zar ${
          open ? "border-zar" : "border-zar/50"
        }`}
      >
        <BellIcon className={`h-5 w-5 ${ring}`} />
        {badge}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={t.title}
          className="fixed inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 rounded-lg bg-obsidian normal-case font-normal tracking-normal shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)] sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2 sm:w-96"
        >
          {card}
        </div>
      )}
    </div>
  );
}
