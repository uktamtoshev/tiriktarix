"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ClassPupil } from "@/lib/api";
import {
  AssignmentView,
  attachGuestResult,
  ddmmyyyy,
  fetchGuestResults,
  guestUrl,
  GuestResult,
  isGuestSolvable,
  pupilName,
  removeGuestResult,
  TeacherApiError,
} from "@/lib/teacher";
import { copyText } from "@/lib/classInvite";
import { isHonest } from "@/lib/assignments";
import { Texts, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Empty, Notice, Pill, Spinner } from "@/components/admin/ui";
import Toast from "@/components/ui/Toast";

const TOUCH = "min-h-[44px]";
const FIELD =
  "min-h-[44px] w-full min-w-0 rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 text-sm text-parchment outline-none focus:border-zar/70";

const TXT: Texts<{
  linkTitle: string;
  linkHint: string;
  codeLabel: string;
  copy: string;
  copyAria: string;
  copied: string;
  copyFailed: string;
  open: string;
  unsupported: string;
  honestUnsupported: string;
  guestsTitle: string;
  loading: string;
  empty: string;
  refresh: string;
  guestWord: string;
  attach: string;
  attaching: string;
  pick: string;
  pickAria: (name: string) => string;
  attached: string;
  attachedTo: (name: string) => string;
  noPupils: string;
  attachedOk: string;
  attachedLow: string;
  alreadyAttached: string;
  notFound: string;
  failed: string;
  remove: string;
  removeAria: (name: string) => string;
  removeSure: string;
  removeYes: string;
  removeNo: string;
  removing: string;
  removed: string;
  removeFailed: string;
  xp: (n: number) => string;
}> = {
  uz: {
    linkTitle: "Kirishsiz havola",
    linkHint: "Bola ism yozadi va yechadi — hisob shart emas",
    codeLabel: "Havola kodi",
    copy: "Nusxa olish",
    copyAria: "Kirishsiz havolani nusxalash",
    copied: "Havola nusxalandi",
    copyFailed: "Nusxalab bo'lmadi — havolani qo'lda belgilab ko'chiring",
    open: "Ochib ko'rish",
    unsupported: "Suhbat, kartalar va o'yin topshirig'i havola orqali yechilmaydi — u faqat hisobli o'quvchilarga.",
    honestUnsupported:
      "Halol nazorat havola orqali yechilmaydi — faqat sinf o'quvchilari o'z hisobidan.",
    guestsTitle: "Mehmonlar",
    loading: "Yuklanmoqda…",
    empty: "Hali mehmon natijasi yo'q",
    refresh: "Yangilash",
    guestWord: "mehmon",
    attach: "Hisobga bog'lash",
    attaching: "Bog'lanmoqda…",
    pick: "O'quvchini tanlang…",
    pickAria: (name) => `${name} natijasini qaysi o'quvchiga bog'lash`,
    attached: "bog'langan",
    attachedTo: (name) => `bog'langan: ${name}`,
    noPupils: "Sinfda hali o'quvchi yo'q — bog'lash uchun avval o'quvchi qo'shing.",
    attachedOk: "Natija o'quvchiga bog'landi va topshiriq jadvaliga tushdi",
    attachedLow: "Natija bog'landi, lekin chegaradan past — jadvalga tushmaydi",
    alreadyAttached: "Bu natija allaqachon bog'langan",
    notFound: "O'quvchi yoki natija topilmadi — sahifani yangilang",
    failed: "Bog'lab bo'lmadi: ",
    remove: "O'chirish",
    removeAria: (name) => `${name} mehmon natijasini o'chirish`,
    removeSure: "Natija butunlay o'chiriladi. Davom etasizmi?",
    removeYes: "Ha, o'chirish",
    removeNo: "Bekor qilish",
    removing: "O'chirilmoqda…",
    removed: "Mehmon natijasi o'chirildi",
    removeFailed: "O'chirib bo'lmadi: ",
    xp: (n) => `+${n} XP`,
  },
  ru: {
    linkTitle: "Ссылка без входа",
    linkHint: "Ребёнок пишет имя и решает — аккаунт не нужен",
    codeLabel: "Код ссылки",
    copy: "Копировать",
    copyAria: "Копировать ссылку без входа",
    copied: "Ссылка скопирована",
    copyFailed: "Не удалось скопировать — выделите ссылку вручную",
    open: "Открыть для пробы",
    unsupported: "Задание с беседой, карточками или игрой по ссылке не решается — только для учеников с аккаунтом.",
    honestUnsupported:
      "Честная контрольная по ссылке не решается — только ученики класса со своего аккаунта.",
    guestsTitle: "Гости",
    loading: "Загрузка…",
    empty: "Гостевых результатов пока нет",
    refresh: "Обновить",
    guestWord: "гость",
    attach: "Привязать к аккаунту",
    attaching: "Привязываем…",
    pick: "Выберите ученика…",
    pickAria: (name) => `К какому ученику привязать результат: ${name}`,
    attached: "привязан",
    attachedTo: (name) => `привязан: ${name}`,
    noPupils: "В классе пока нет учеников — сначала добавьте учеников, чтобы привязать результат.",
    attachedOk: "Результат привязан к ученику и попал в таблицу задания",
    attachedLow: "Результат привязан, но ниже порога — в таблицу он не попадёт",
    alreadyAttached: "Этот результат уже привязан",
    notFound: "Ученик или результат не найден — обновите страницу",
    failed: "Не удалось привязать: ",
    remove: "Удалить",
    removeAria: (name) => `Удалить гостевой результат: ${name}`,
    removeSure: "Результат будет удалён навсегда. Продолжить?",
    removeYes: "Да, удалить",
    removeNo: "Отмена",
    removing: "Удаляем…",
    removed: "Гостевой результат удалён",
    removeFailed: "Не удалось удалить: ",
    xp: (n) => `+${n} XP`,
  },
  en: {
    linkTitle: "Link without sign-in",
    linkHint: "The child types a name and solves — no account needed",
    codeLabel: "Link code",
    copy: "Copy",
    copyAria: "Copy the link without sign-in",
    copied: "Link copied",
    copyFailed: "Could not copy — select the link manually",
    open: "Open to try",
    unsupported: "An assignment with a chat, cards or a game cannot be solved by link — only for pupils with an account.",
    honestUnsupported:
      "The honest test cannot be solved by link — only the class pupils from their own account.",
    guestsTitle: "Guests",
    loading: "Loading…",
    empty: "No guest results yet",
    refresh: "Refresh",
    guestWord: "guest",
    attach: "Attach to an account",
    attaching: "Attaching…",
    pick: "Pick a pupil…",
    pickAria: (name) => `Which pupil to attach the result to: ${name}`,
    attached: "attached",
    attachedTo: (name) => `attached: ${name}`,
    noPupils: "The class has no pupils yet — add pupils first to attach a result.",
    attachedOk: "The result is attached to the pupil and is in the assignment table",
    attachedLow: "The result is attached but below the threshold — it will not appear in the table",
    alreadyAttached: "This result is already attached",
    notFound: "The pupil or result was not found — refresh the page",
    failed: "Could not attach: ",
    remove: "Delete",
    removeAria: (name) => `Delete the guest result: ${name}`,
    removeSure: "The result will be deleted permanently. Continue?",
    removeYes: "Yes, delete",
    removeNo: "Cancel",
    removing: "Deleting…",
    removed: "Guest result deleted",
    removeFailed: "Could not delete: ",
    xp: (n) => `+${n} XP`,
  },
};

/**
 * Kirishsiz havola (B77): kod, nusxalash tugmasi va «Mehmonlar» — havola orqali ism yozib
 * yechgan bolalar. Mehmon natijasini o'qituvchi ro'yxatdagi bolaga bog'laydi
 * («Hisobga bog'lash»); bola o'zi shu brauzerdan ro'yxatdan o'tsa, qator o'zi «bog'langan» bo'ladi.
 */
export default function GuestResults({
  assignment,
  pupils,
  onAttached,
}: {
  assignment: AssignmentView;
  pupils: ClassPupil[];
  /** Bog'lashdan keyin: topshiriq jadvalini qayta yuklash uchun. */
  onAttached?: () => void;
}) {
  const t = useT(TXT);
  const [rows, setRows] = useState<GuestResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [choice, setChoice] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  /** «O'chirish» ikki bosqichli: avval tasdiq so'raladi, tasodifiy bosish natijani yo'qotmasin. */
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const dropToast = useCallback(() => setToast(null), []);

  // Halol nazorat (B91): mehmonda variant uchun profil yo'q, /v/ esa javobni darrov ko'rsatadi
  const honest = isHonest(assignment);
  const solvable = isGuestSolvable(assignment.kind, honest);
  const code = assignment.guestCode ?? null;
  const assignmentId = assignment.id;

  /** `keepMessage` — ro'yxat jimgina yangilanadi, ko'rinib turgan xabar o'chmaydi. */
  const load = useCallback(
    (keepMessage = false) => {
      fetchGuestResults(assignmentId)
        .then((r) => {
          setRows(r);
          if (!keepMessage) setError(null);
        })
        .catch((e: Error) => setError(e.message));
    },
    [assignmentId],
  );

  useEffect(() => {
    if (solvable) load();
  }, [load, solvable]);

  const roster = useMemo(
    () =>
      pupils
        .map((p) => ({ id: p.profileId, name: pupilName(p) }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [pupils],
  );

  if (!solvable) {
    return (
      <AdminCard title={t.linkTitle}>
        <p className="text-xs text-dust">{honest ? t.honestUnsupported : t.unsupported}</p>
      </AdminCard>
    );
  }

  const url = code ? guestUrl(code) : null;

  const copy = async () => {
    if (!url) return;
    setToast((await copyText(url)) ? t.copied : t.copyFailed);
  };

  const attach = async (g: GuestResult) => {
    const profileId = Number(choice[g.id]);
    if (!profileId) return;
    setBusyId(g.id);
    setInfo(null);
    setError(null);
    try {
      const r = await attachGuestResult(assignmentId, g.id, profileId);
      setInfo(r.counted ? t.attachedOk : t.attachedLow);
      load(true);
      onAttached?.();
    } catch (e) {
      if (e instanceof TeacherApiError && e.status === 409) {
        setError(t.alreadyAttached);
        load(true);
      } else if (e instanceof TeacherApiError && e.status === 404) {
        setError(t.notFound);
      } else {
        setError(t.failed + (e instanceof Error ? e.message : ""));
      }
    } finally {
      setBusyId(null);
    }
  };

  /** Keraksiz (masalan, haqoratli ismli) mehmon qatorini o'chirish. */
  const remove = async (g: GuestResult) => {
    setBusyId(g.id);
    setInfo(null);
    setError(null);
    try {
      await removeGuestResult(assignmentId, g.id);
      setConfirmId(null);
      setInfo(t.removed);
      load(true);
    } catch (e) {
      setConfirmId(null);
      if (e instanceof TeacherApiError && e.status === 404) {
        // Qator allaqachon yo'q (boshqa oynada o'chirilgan) — ro'yxat yangilanadi
        setError(t.notFound);
        load(true);
      } else {
        setError(t.removeFailed + (e instanceof Error ? e.message : ""));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      {url && code && (
        <AdminCard title={t.linkTitle}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.codeLabel}</p>
              <p className="mt-1 font-mono text-4xl font-bold tracking-[0.3em] text-zar-bright" data-testid="guest-code">
                {code}
              </p>
            </div>
            <div className="min-w-0 flex-1 basis-56">
              <p className="break-all font-mono text-sm text-parchment" data-testid="guest-url">
                {url}
              </p>
              <p className="mt-1 text-[11px] text-dust">{t.linkHint}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <AdminButton variant="zar" className={TOUCH} onClick={copy} aria-label={t.copyAria}>
                  <span aria-hidden>⧉</span> {t.copy}
                </AdminButton>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${TOUCH} inline-flex items-center rounded-sm border border-zar/30 px-3 text-sm text-parchment hover:border-zar/70`}
                >
                  {t.open}
                </a>
              </div>
            </div>
          </div>
        </AdminCard>
      )}

      <AdminCard
        title={`${t.guestsTitle}${rows && rows.length > 0 ? ` · ${rows.length}` : ""}`}
        action={
          <AdminButton size="sm" className={TOUCH} onClick={() => load()}>
            {t.refresh}
          </AdminButton>
        }
      >
        {info && <Notice tone="ok">{info}</Notice>}
        {error && <Notice>{error}</Notice>}
        {rows === null && !error ? (
          <Spinner label={t.loading} />
        ) : rows && rows.length === 0 ? (
          <Empty>{t.empty}</Empty>
        ) : (
          <ul className="space-y-3">
            {(rows ?? []).map((g) => (
              <li key={g.id} className="rounded-sm border border-steel-2/70 bg-steel/30 p-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="min-w-0 break-words font-semibold text-marble">
                    {t.guestWord}: {g.displayName}
                  </p>
                  <span className="text-sm text-parchment">
                    {g.score}/{g.total}
                  </span>
                  <span className="text-[11px] text-dust">{ddmmyyyy(g.at)}</span>
                  {g.xpEarned > 0 && <span className="text-[11px] text-dust">{t.xp(g.xpEarned)}</span>}
                  {g.attachedProfileId !== null && (
                    <Pill tone="ok">{g.attachedName ? t.attachedTo(g.attachedName) : t.attached}</Pill>
                  )}
                </div>
                {g.attachedProfileId === null && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                    {roster.length === 0 ? (
                      <p className="text-[11px] text-dust">{t.noPupils}</p>
                    ) : (
                      <>
                        <select
                          className={FIELD}
                          value={choice[g.id] ?? ""}
                          aria-label={t.pickAria(g.displayName)}
                          onChange={(e) => setChoice((c) => ({ ...c, [g.id]: e.target.value }))}
                        >
                          <option value="">{t.pick}</option>
                          {roster.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <AdminButton
                          className={TOUCH}
                          disabled={!choice[g.id] || busyId === g.id}
                          onClick={() => attach(g)}
                        >
                          {busyId === g.id ? t.attaching : t.attach}
                        </AdminButton>
                      </>
                    )}
                  </div>
                )}
                {g.attachedProfileId === null && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {confirmId === g.id ? (
                      <>
                        <p role="alert" className="min-w-0 text-[11px] text-dust">
                          {t.removeSure}
                        </p>
                        <AdminButton
                          className={TOUCH}
                          variant="qon"
                          disabled={busyId === g.id}
                          onClick={() => remove(g)}
                        >
                          {busyId === g.id ? t.removing : t.removeYes}
                        </AdminButton>
                        <AdminButton className={TOUCH} disabled={busyId === g.id} onClick={() => setConfirmId(null)}>
                          {t.removeNo}
                        </AdminButton>
                      </>
                    ) : (
                      <AdminButton
                        size="sm"
                        className={TOUCH}
                        aria-label={t.removeAria(g.displayName)}
                        disabled={busyId !== null}
                        onClick={() => setConfirmId(g.id)}
                      >
                        {t.remove}
                      </AdminButton>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
      {toast && <Toast message={toast} onDone={dropToast} />}
    </>
  );
}
