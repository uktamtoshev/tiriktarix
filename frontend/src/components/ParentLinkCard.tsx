"use client";

/**
 * «Ota-onamga ko'rsat» (B50) — profildagi karta.
 *
 * Ro'yxatdan o'tgan o'quvchi doimiy havola yaratadi va uni ota-onasiga Telegram orqali
 * yuboradi (oddiy t.me/share havolasi — bot va API yo'q). Havolani nusxalash, o'zi ko'rib
 * chiqish (`?preview=1` — hisoblagichga tushmaydi), yangisiga almashtirish va o'chirish
 * mumkin. Ko'rishlar soni — rag'bat: «Ota-onang 3 marta ochdi».
 *
 * Mehmon, o'qituvchi va o'qituvchilikka ariza bergan hisobda karta chizilmaydi.
 * Holat har doim serverdan olinadi — localStorage kaliti yo'q.
 */

import { useEffect, useRef, useState } from "react";
import { getRole, getToken, isTeacherApplicant } from "@/lib/api";
import { ruPlural, Texts, useLang, useT, useUz } from "@/lib/lang";
import { friendlyError, httpStatus } from "@/lib/serverError";
import { useLite } from "@/lib/lite";
import { fmtDate } from "@/lib/teacher";
import {
  createParentLink,
  fetchParentLink,
  parentShareUrl,
  parentUrl,
  revokeParentLink,
  SHARE_TEXT,
  type ParentLinkState,
} from "@/lib/parentLink";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";

const TXT: Texts<{
  cardTitle: string;
  lead: string;
  create: string;
  linkLabel: string;
  sendTg: string;
  copy: string;
  copied: string;
  preview: string;
  rotate: string;
  revoke: string;
  rotateAsk: string;
  revokeAsk: string;
  yes: string;
  yesRevoke: string;
  no: string;
  views: (n: number, date: string) => string;
  notViewed: string;
  failed: string;
  tooMany: string;
}> = {
  uz: {
    cardTitle: "👨‍👩‍👧 Ota-onamga ko'rsat",
    lead: "Haftalik karta: XP, faol kunlar, ustoz maqtovlari. Ism, maktab va sinf ko'rsatilmaydi — faqat taxallusing.",
    create: "Havola yaratish",
    linkLabel: "Havola",
    sendTg: "Telegramda yuborish",
    copy: "Nusxa olish",
    copied: "Nusxalandi ✓",
    preview: "Kartani ko'rish",
    rotate: "Yangi havola",
    revoke: "Havolani o'chirish",
    rotateAsk: "Eski havola ishlamay qoladi. Yangisini yaratamizmi?",
    revokeAsk: "O'chirilsa, ota-onang kartani ko'ra olmaydi.",
    yes: "Ha",
    yesRevoke: "Ha, o'chirish",
    no: "Yo'q",
    views: (n, date) => `Ota-onang ${n} marta ochdi · oxirgi: ${date}`,
    notViewed: "Hali ochilmagan",
    failed: "Bo'lmadi. Keyinroq urinib ko'r.",
    tooMany: "Bugun juda ko'p yangi havola — ertaga urinib ko'r.",
  },
  ru: {
    cardTitle: "👨‍👩‍👧 Показать родителям",
    lead: "Карточка недели: XP, дни занятий, похвалы учителя. Без имени, школы и класса — только твой псевдоним.",
    create: "Создать ссылку",
    linkLabel: "Ссылка",
    sendTg: "Отправить в Telegram",
    copy: "Скопировать",
    copied: "Скопировано ✓",
    preview: "Посмотреть карточку",
    rotate: "Новая ссылка",
    revoke: "Отключить ссылку",
    rotateAsk: "Старая ссылка перестанет работать. Создать новую?",
    revokeAsk: "После отключения родители не смогут открыть карточку.",
    yes: "Да",
    yesRevoke: "Да, отключить",
    no: "Нет",
    views: (n, date) => `Родители открыли ${n} ${ruPlural(n, "раз", "раза", "раз")} · последний: ${date}`,
    notViewed: "Ещё не открывали",
    failed: "Не получилось. Попробуй позже.",
    tooMany: "Сегодня создано слишком много новых ссылок — попробуй завтра.",
  },
  en: {
    cardTitle: "👨‍👩‍👧 Show to parents",
    lead: "A weekly card: XP, days practised, teacher's praise. No name, school or class — only your nickname.",
    create: "Create a link",
    linkLabel: "Link",
    sendTg: "Send on Telegram",
    copy: "Copy",
    copied: "Copied ✓",
    preview: "View the card",
    rotate: "New link",
    revoke: "Turn off the link",
    rotateAsk: "The old link will stop working. Create a new one?",
    revokeAsk: "After turning it off, parents will not be able to open the card.",
    yes: "Yes",
    yesRevoke: "Yes, turn off",
    no: "No",
    views: (n, date) => `Parents opened it ${n} ${n === 1 ? "time" : "times"} · last: ${date}`,
    notViewed: "Not opened yet",
    failed: "It did not work. Try later.",
    tooMany: "Too many new links were created today — try tomorrow.",
  },
  uk: {
    cardTitle: "👨‍👩‍👧 Показати батькам",
    lead: "Картка тижня: XP, дні занять, похвали вчителя. Без імені, школи й класу — лише твій псевдонім.",
    create: "Створити посилання",
    linkLabel: "Посилання",
    sendTg: "Надіслати в Telegram",
    copy: "Скопіювати",
    copied: "Скопійовано ✓",
    preview: "Переглянути картку",
    rotate: "Нове посилання",
    revoke: "Вимкнути посилання",
    rotateAsk: "Старе посилання перестане працювати. Створити нове?",
    revokeAsk: "Після вимкнення батьки не зможуть відкрити картку.",
    yes: "Так",
    yesRevoke: "Так, вимкнути",
    no: "Ні",
    views: (n, date) => `Батьки відкрили разів: ${n} · востаннє: ${date}`,
    notViewed: "Ще не відкривали",
    failed: "Не вдалося. Спробуй пізніше.",
    tooMany: "Сьогодні створено забагато нових посилань — спробуй завтра.",
  },
};

const TAP = "min-h-[44px]";

export default function ParentLinkCard() {
  const t = useT(TXT);
  // Ulashish matni ham tanlangan yozuvda (ЎЗ tanlagan bola ota-onasiga kirillda yuboradi)
  const shareText = useT(SHARE_TEXT);
  const { lang } = useLang();
  const uz = useUz();
  const lite = useLite();
  const [allowed, setAllowed] = useState(false);
  const [link, setLink] = useState<ParentLinkState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"rotate" | "revoke" | null>(null);
  const [copied, setCopied] = useState(false);
  const busyRef = useRef(false);
  const scrolled = useRef(false);
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);

  // Rol va token faqat brauzerda — gidratatsiyadan keyin o'qiladi
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      const ok = !!getToken() && getRole() === "USER" && !isTeacherApplicant();
      setAllowed(ok);
      if (!ok) return;
      fetchParentLink()
        .then((s) => {
          if (!cancelled) setLink(s);
        })
        .catch(() => {
          // Karta bo'lmasa ham profil ishlayveradi
        });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // #ota-ona langari: ma'lumot kelgach bir marta shu kartaga
  useEffect(() => {
    if (!link || scrolled.current) return;
    scrolled.current = true;
    if (window.location.hash === "#ota-ona") {
      rootRef.current?.scrollIntoView?.({ block: "start", behavior: lite ? "auto" : "smooth" });
    }
  }, [link, lite]);

  // Tasdiqlash ochilganda fokus xavfsiz tugmaga — «Yo'q»
  useEffect(() => {
    if (confirm) noRef.current?.focus();
  }, [confirm]);

  async function run(action: () => Promise<ParentLinkState>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const next = await action();
      setLink(next);
      setConfirm(null);
      setCopied(false);
    } catch (e) {
      // Server matni faqat o'zbekcha: 429 — mijozdagi matn (har tilda), qolgani — uz rejimida server matni
      setError(friendlyError(e, httpStatus(e) === 429 ? t.tooMany : null, lang, uz, t.failed));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  if (!allowed || !link) return null;

  const token = link.token;
  const url = token ? parentUrl(window.location.origin, token) : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Bufer yopiq (eski brauzer, http) — bola o'zi nusxalashi uchun maydon belgilanadi
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }

  return (
    <section id="ota-ona" ref={rootRef} aria-labelledby="ota-ona-title" className="scroll-mt-24">
      <Panel corners className="p-6 sm:p-7">
        <h2 id="ota-ona-title" className="font-display text-lg font-bold text-marble sm:text-xl">
          {t.cardTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-parchment/85">{t.lead}</p>

        {!token ? (
          <div className="mt-4">
            <Button variant="zar" size="sm" className={TAP} disabled={busy} onClick={() => run(() => createParentLink())}>
              {t.create}
            </Button>
          </div>
        ) : (
          <>
            <input
              ref={inputRef}
              readOnly
              value={url}
              aria-label={t.linkLabel}
              onFocus={(e) => e.currentTarget.select()}
              className={`mt-4 w-full truncate rounded-md border border-zar/30 bg-basalt/70 px-3 py-2.5 font-mono text-sm text-parchment ${TAP}`}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink
                href={parentShareUrl(url, shareText)}
                target="_blank"
                rel="noopener noreferrer"
                variant="zar"
                size="sm"
                className={TAP}
              >
                {t.sendTg}
              </ButtonLink>
              <Button variant="steel" size="sm" className={TAP} disabled={busy} onClick={copy}>
                {t.copy}
              </Button>
              <ButtonLink
                href={`/ota-ona/${token}?preview=1`}
                target="_blank"
                rel="noopener"
                variant="ghost"
                size="sm"
                className={TAP}
              >
                {t.preview}
              </ButtonLink>
              <Button variant="ghost" size="sm" className={TAP} disabled={busy} onClick={() => setConfirm("rotate")}>
                {t.rotate}
              </Button>
              <Button variant="ghost" size="sm" className={TAP} disabled={busy} onClick={() => setConfirm("revoke")}>
                {t.revoke}
              </Button>
            </div>

            <span aria-live="polite" className="mt-2 block min-h-[1.25rem] text-sm font-semibold text-feruza-bright">
              {copied ? t.copied : ""}
            </span>

            {confirm && (
              <div role="group" aria-label={confirm === "rotate" ? t.rotate : t.revoke} className="mt-2 rounded-md border border-zar/25 bg-basalt/60 p-4">
                <p className="text-sm text-parchment">{confirm === "rotate" ? t.rotateAsk : t.revokeAsk}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant={confirm === "revoke" ? "qon" : "zar"}
                    size="sm"
                    className={TAP}
                    disabled={busy}
                    onClick={() => run(() => (confirm === "rotate" ? createParentLink(true) : revokeParentLink()))}
                  >
                    {confirm === "rotate" ? t.yes : t.yesRevoke}
                  </Button>
                  <Button ref={noRef} variant="ghost" size="sm" className={TAP} disabled={busy} onClick={() => setConfirm(null)}>
                    {t.no}
                  </Button>
                </div>
              </div>
            )}

            <p className="mt-3 text-sm text-dust">
              {link.viewCount > 0 ? t.views(link.viewCount, fmtDate(link.lastViewedAt, lang)) : t.notViewed}
            </p>
          </>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[#e8a99f]">
            {error}
          </p>
        )}
      </Panel>
    </section>
  );
}
