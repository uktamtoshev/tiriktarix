"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  bulkCreatePupils, BulkResult, Credential, fetchPupilLogins, loginCardText, MAX_BULK_PUPILS, parsePupilLines,
  previewUsername, PupilLogin, remainingText, resetPupilPassword, ruPlural, teacherApi, TeacherApiError, TeacherClass,
} from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, Table } from "@/components/admin/ui";
import LoginCards from "@/components/teacher/LoginCards";

const TXT = {
  uz: {
    loading: "Yuklanmoqda…",
    back: "← Sinf",
    classFallback: "Sinf",
    classCode: "Sinf kodi",
    addTitle: "O'quvchilarni qo'shish",
    addHint: "Har qatorga bitta o'quvchi: «Ism Familiya». Bo'sh joy, vergul yoki nuqta-vergul bilan ajrating. Bola birinchi kirishda faqat taxallus va maskotni tanlaydi.",
    placeholder: "Ali Valiyev\nMadina Karimova",
    textareaLabel: "O'quvchilar ro'yxati",
    preview: "Oldindan ko'rish",
    previewHead: ["№", "Ism", "Familiya", "Taxminiy login"],
    badLine: (line: number, text: string) => `${line}-qator: «${text}» — ism va familiya kerak`,
    tooMany: (n: number) => `Bir martada ${n} tadan ko'p o'quvchi qo'shib bo'lmaydi — ro'yxatni bo'ling`,
    create: (n: number) => `Hisoblarni yaratish (${n})`,
    creating: "Yaratilmoqda…",
    createdN: (n: number) => `${n} ta hisob yaratildi`,
    skippedTitle: "O'tkazib yuborilganlar",
    skippedLine: (line: number) => `${line}-qator`,
    warnOnce: "Parollar faqat hozir ko'rinadi — chop eting yoki saqlang.",
    resultHead: ["O'quvchi", "Login", "Parol", ""],
    copy: "Nusxa olish",
    copied: "Nusxalandi",
    copyFail: "Nusxa olinmadi — qo'lda belgilab oling",
    print: "Kartochkalarni chop etish",
    printHint: "A4 sahifaga 8 tadan, kesish uchun punktir chiziq bilan",
    loginsTitle: "Loginlar",
    loginsHint: "Parollar saqlanmaydi va ko'rsatilmaydi — unutilsa, «Parolni tiklash» yangisini beradi.",
    loginsHead: ["O'quvchi", "Login", "Taxallus", "Parol", ""],
    nickChosen: "tanlangan",
    nickPending: "tanlanmagan",
    noLogins: "Hali hisob yaratilmagan.",
    reset: "Parolni tiklash",
    confirmReset: (name: string) => `${name} uchun yangi parol beriladi, eskisi ishlamaydi. Davom etasizmi?`,
    newPassword: "Yangi parol",
    shownOnce: "faqat hozir ko'rinadi",
    loadFail: "Sinf topilmadi",
    errorsAria: "Xatolar",
    skipReasons: {
      BAD_NAME: "ism faqat harflardan iborat bo'lsin",
      DUPLICATE_IN_LIST: "ro'yxatda takrorlangan",
      ALREADY_IN_CLASS: "bu sinfda allaqachon bor",
    } as Record<string, string>,
    errForbidden: "Bu hisobning parolini tiklab bo'lmaydi",
    errNotFound: "Sinf yoki o'quvchi topilmadi",
    errBad: "So'rovni bajarib bo'lmadi — ma'lumotlarni tekshiring",
    errTooMany: "Juda ko'p urinish — birozdan keyin qayta urinib ko'ring",
  },
  ru: {
    loading: "Загрузка…",
    back: "← Класс",
    classFallback: "Класс",
    classCode: "Код класса",
    addTitle: "Добавить учеников",
    addHint: "По одному ученику в строке: «Имя Фамилия». Разделитель — пробел, запятая или точка с запятой. При первом входе ребёнок выбирает только псевдоним и маскота.",
    placeholder: "Ali Valiyev\nMadina Karimova",
    textareaLabel: "Список учеников",
    preview: "Предпросмотр",
    previewHead: ["№", "Имя", "Фамилия", "Примерный логин"],
    badLine: (line: number, text: string) => `Строка ${line}: «${text}» — нужны имя и фамилия`,
    tooMany: (n: number) => `За один раз нельзя добавить больше ${n} учеников — разделите список`,
    create: (n: number) => `Создать аккаунты (${n})`,
    creating: "Создаём…",
    createdN: (n: number) => `Создано ${n} ${ruPlural(n, "аккаунт", "аккаунта", "аккаунтов")}`,
    skippedTitle: "Пропущены",
    skippedLine: (line: number) => `строка ${line}`,
    warnOnce: "Пароли видны только сейчас — распечатайте или сохраните.",
    resultHead: ["Ученик", "Логин", "Пароль", ""],
    copy: "Копировать",
    copied: "Скопировано",
    copyFail: "Не удалось скопировать — выделите вручную",
    print: "Распечатать карточки",
    printHint: "По 8 на листе A4, с пунктиром для разрезания",
    loginsTitle: "Логины",
    loginsHint: "Пароли не хранятся и не показываются — если забыли, «Сбросить пароль» выдаст новый.",
    loginsHead: ["Ученик", "Логин", "Псевдоним", "Пароль", ""],
    nickChosen: "выбран",
    nickPending: "не выбран",
    noLogins: "Аккаунтов пока нет.",
    reset: "Сбросить пароль",
    confirmReset: (name: string) => `Для ${name} будет выдан новый пароль, старый перестанет работать. Продолжить?`,
    newPassword: "Новый пароль",
    shownOnce: "виден только сейчас",
    loadFail: "Класс не найден",
    errorsAria: "Ошибки",
    skipReasons: {
      BAD_NAME: "имя и фамилия должны состоять только из букв",
      DUPLICATE_IN_LIST: "повтор в списке",
      ALREADY_IN_CLASS: "уже есть в этом классе",
    } as Record<string, string>,
    errForbidden: "Для этого аккаунта нельзя сбросить пароль",
    errNotFound: "Класс или ученик не найден",
    errBad: "Не удалось выполнить запрос — проверьте данные",
    errTooMany: "Слишком много попыток — попробуйте чуть позже",
  },
  en: {
    loading: "Loading…",
    back: "← Class",
    classFallback: "Class",
    classCode: "Class code",
    addTitle: "Add pupils",
    addHint: "One pupil per line: \"First name Last name\". The separator is a space, comma or semicolon. On first sign-in the child only picks a nickname and a mascot.",
    placeholder: "Ali Valiyev\nMadina Karimova",
    textareaLabel: "List of pupils",
    preview: "Preview",
    previewHead: ["No.", "First name", "Last name", "Example login"],
    badLine: (line: number, text: string) => `Line ${line}: "${text}" — a first and last name are needed`,
    tooMany: (n: number) => `You cannot add more than ${n} pupils at once — split the list`,
    create: (n: number) => `Create accounts (${n})`,
    creating: "Creating…",
    createdN: (n: number) => `Created ${n} ${n === 1 ? "account" : "accounts"}`,
    skippedTitle: "Skipped",
    skippedLine: (line: number) => `line ${line}`,
    warnOnce: "The passwords are visible only now — print or save them.",
    resultHead: ["Pupil", "Login", "Password", ""],
    copy: "Copy",
    copied: "Copied",
    copyFail: "Could not copy — select manually",
    print: "Print the cards",
    printHint: "8 per A4 sheet, with a dotted line for cutting",
    loginsTitle: "Logins",
    loginsHint: "Passwords are not stored or shown — if forgotten, \"Reset password\" gives a new one.",
    loginsHead: ["Pupil", "Login", "Nickname", "Password", ""],
    nickChosen: "chosen",
    nickPending: "not chosen",
    noLogins: "No accounts yet.",
    reset: "Reset password",
    confirmReset: (name: string) => `A new password will be issued for ${name}, the old one will stop working. Continue?`,
    newPassword: "New password",
    shownOnce: "visible only now",
    loadFail: "Class not found",
    errorsAria: "Errors",
    skipReasons: {
      BAD_NAME: "the first and last name must consist of letters only",
      DUPLICATE_IN_LIST: "a duplicate in the list",
      ALREADY_IN_CLASS: "already in this class",
    } as Record<string, string>,
    errForbidden: "The password cannot be reset for this account",
    errNotFound: "Class or pupil not found",
    errBad: "Could not complete the request — check the data",
    errTooMany: "Too many attempts — try a little later",
  },
};

type Banner = { tone: "ok" | "error" | "info"; text: string } | null;

/**
 * O'quvchilarni ommaviy qo'shish (B53): ro'yxat → oldindan ko'rish → hisoblar,
 * login kartochkalarini chop etish va parolni tiklash. Parollar serverda faqat
 * xesh bilan saqlanadi, shuning uchun ular FAQAT yaratilgan/tiklangan zahoti
 * shu sahifa xotirasida turadi — sahifa yangilansa, yo'qoladi.
 */
export default function OquvchilarPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { id } = useParams<{ id: string }>();
  const [klass, setKlass] = useState<TeacherClass | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [logins, setLogins] = useState<PupilLogin[] | null>(null);
  const [resetShown, setResetShown] = useState<Record<number, string>>({});
  const [banner, setBanner] = useState<Banner>(null);
  /* Chop etish QR tayyor bo'lgach ochiladi (QR faqat sayt manziliga bog'liq — bir marta yetadi) */
  const [qrReady, setQrReady] = useState(false);

  /* Chop etishda faqat kartochkalar qoladi: sarlavha/menyuni yashirish qoidasi
     (globals.css) shu klassga bog'liq, boshqa sahifalar chop etilishiga tegmaydi */
  useEffect(() => {
    document.body.classList.add("tt-printing-cards");
    return () => document.body.classList.remove("tt-printing-cards");
  }, []);

  useEffect(() => {
    teacherApi<TeacherClass[]>("/api/teacher/classes")
      .then((list) => {
        const found = list.find((c) => String(c.id) === id);
        if (found) setKlass(found);
        else setError(t.loadFail);
      })
      .catch((e: Error) => setError(e.message));
    // t — til o'zgarganda qayta yuklash kerak emas; sinf faqat id bo'yicha
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /** Server xabarlari o'zbekcha: ruscha interfeysda holat kodi bo'yicha o'z tilimizda ko'rsatamiz. */
  const errorText = (e: unknown): string => {
    if (e instanceof TeacherApiError && lang !== "uz") {
      if (e.status === 403) return t.errForbidden;
      if (e.status === 404) return t.errNotFound;
      if (e.status === 429) return t.errTooMany;
      if (e.status === 400) return t.errBad;
    }
    return e instanceof Error ? e.message : String(e);
  };

  const loadLogins = useCallback(() => {
    fetchPupilLogins(id)
      .then(setLogins)
      .catch((e: unknown) => setBanner({ tone: "error", text: errorText(e) }));
    // errorText til bo'yicha o'zgaradi; ro'yxat faqat id bo'yicha qayta yuklanadi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    loadLogins();
  }, [loadLogins]);

  const parsed = useMemo(() => parsePupilLines(text), [text]);
  const tooMany = parsed.ok.length > MAX_BULK_PUPILS;
  const canCreate = parsed.ok.length > 0 && !tooMany && !busy;

  const create = async () => {
    setBusy(true);
    setBanner(null);
    try {
      const r = await bulkCreatePupils(id, parsed.ok);
      setResult(r);
      // Yaratilganlar ro'yxatdan olib tashlanadi; o'tkazib yuborilgan va yaroqsiz
      // qatorlar qoladi — o'qituvchi ularni tuzatib qayta yuboradi
      setText(remainingText(text, r.skipped.map((s) => s.line), parsed.bad.map((b) => b.line)));
      loadLogins();
    } catch (e) {
      setBanner({ tone: "error", text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setBanner({ tone: "info", text: t.copied });
    } catch {
      setBanner({ tone: "error", text: t.copyFail });
    }
  };

  const reset = async (p: PupilLogin) => {
    const name = `${p.firstName} ${p.lastName}`;
    if (!window.confirm(t.confirmReset(name))) return;
    try {
      const c = await resetPupilPassword(id, p.profileId);
      setResetShown((s) => ({ ...s, [p.profileId]: c.password }));
      setBanner(null);
    } catch (e) {
      setBanner({ tone: "error", text: errorText(e) });
    }
  };

  const cardFor = (c: Credential) => loginCardText(c, klass?.code ?? "", lang);
  const created = result?.created ?? [];

  return (
    <>
      <div className="tt-no-print space-y-8">
        <Link href={`/oqituvchi/sinf/${id}`} className="inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">{t.back}</Link>

        {error && <Notice>{error}</Notice>}
        {!klass && !error && <Spinner label={t.loading} />}

        {klass && (
          <>
            <header className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{klass.schoolUz ?? t.classFallback}</p>
                <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{klass.nameUz}</h1>
              </div>
              <div className="text-right">
                <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.classCode}</p>
                <p className="font-mono text-2xl font-bold tracking-[0.3em] text-zar-bright">{klass.code}</p>
              </div>
            </header>

            {banner && <Notice tone={banner.tone}>{banner.text}</Notice>}

            {/* ===================== Qo'shish ===================== */}
            <AdminCard title={t.addTitle}>
              <p className="mb-3 text-[12px] leading-relaxed text-dust">{t.addHint}</p>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.placeholder}
                aria-label={t.textareaLabel}
                rows={8}
                spellCheck={false}
                className="w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 font-mono text-sm text-parchment outline-none focus:border-zar/70"
              />

              {parsed.bad.length > 0 && (
                <ul className="mt-3 space-y-1" aria-label={t.errorsAria}>
                  {parsed.bad.map((b) => (
                    <li key={b.line} className="text-[12px] text-[#e8a99f]">{t.badLine(b.line, b.text)}</li>
                  ))}
                </ul>
              )}
              {tooMany && <p className="mt-3 text-[12px] text-[#e8a99f]">{t.tooMany(MAX_BULK_PUPILS)}</p>}

              {parsed.ok.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zar/80">{t.preview}</p>
                  <Table head={t.previewHead}>
                    {parsed.ok.map((p, i) => (
                      <Row key={i}>
                        <Cell className="text-dust">{i + 1}</Cell>
                        <Cell className="font-semibold">{p.firstName}</Cell>
                        <Cell className="font-semibold">{p.lastName}</Cell>
                        <Cell><code className="font-mono text-[12px] text-dust">{previewUsername(p.firstName, p.lastName)}</code></Cell>
                      </Row>
                    ))}
                  </Table>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <AdminButton variant="zar" className="min-h-[44px]" disabled={!canCreate} onClick={create}>
                  {busy ? t.creating : t.create(parsed.ok.length)}
                </AdminButton>
              </div>
            </AdminCard>

            {/* ===================== Natija ===================== */}
            {result && (
              <AdminCard
                title={t.createdN(created.length)}
                action={
                  created.length > 0 ? (
                    <AdminButton variant="zar" className="min-h-[44px]" disabled={!qrReady} onClick={() => window.print()}>
                      🖨 {t.print}
                    </AdminButton>
                  ) : undefined
                }
              >
                {created.length > 0 && (
                  <>
                    <Notice tone="info">{t.warnOnce}</Notice>
                    <p className="mt-2 text-[11px] text-dust">{t.printHint}</p>
                    <div className="mt-3">
                      <Table head={t.resultHead}>
                        {created.map((c) => (
                          <Row key={c.profileId}>
                            <Cell className="font-semibold">{c.firstName} {c.lastName}</Cell>
                            <Cell><code className="font-mono text-[13px]">{c.username}</code></Cell>
                            <Cell><code className="font-mono text-[15px] font-bold text-zar-bright">{c.password}</code></Cell>
                            <Cell className="text-right">
                              <AdminButton size="sm" className="min-h-[44px]" onClick={() => copy(cardFor(c))}>{t.copy}</AdminButton>
                            </Cell>
                          </Row>
                        ))}
                      </Table>
                    </div>
                  </>
                )}
                {result.skipped.length > 0 && (
                  <div className={created.length > 0 ? "mt-5" : ""}>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zar/80">{t.skippedTitle}</p>
                    <ul className="space-y-1">
                      {result.skipped.map((s) => (
                        <li key={s.line} className="text-[12px] text-[#e8a99f]">
                          {t.skippedLine(s.line)}: {s.firstName} {s.lastName} — {(s.code && t.skipReasons[s.code]) || s.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </AdminCard>
            )}

            {/* ===================== Loginlar ===================== */}
            <AdminCard title={t.loginsTitle} action={<span className="text-[11px] text-dust">{t.loginsHint}</span>}>
              {logins === null ? (
                <Spinner label={t.loading} />
              ) : logins.length === 0 ? (
                <Empty>{t.noLogins}</Empty>
              ) : (
                <Table head={t.loginsHead}>
                  {logins.map((p) => {
                    const fresh = resetShown[p.profileId];
                    return (
                      <Row key={p.profileId}>
                        <Cell className="font-semibold">{p.firstName} {p.lastName}</Cell>
                        <Cell><code className="font-mono text-[13px]">{p.username}</code></Cell>
                        <Cell>
                          <Pill tone={p.nicknameChosen ? "ok" : "dust"}>
                            {p.nicknameChosen ? `${t.nickChosen}${p.displayName ? `: ${p.displayName}` : ""}` : t.nickPending}
                          </Pill>
                        </Cell>
                        <Cell>
                          {fresh ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="sr-only">{t.newPassword}: </span>
                              <code className="font-mono text-[15px] font-bold text-zar-bright">{fresh}</code>
                              <span className="text-[10px] text-dust">{t.shownOnce}</span>
                              <AdminButton
                                size="sm"
                                className="min-h-[44px]"
                                onClick={() => copy(cardFor({ profileId: p.profileId, firstName: p.firstName, lastName: p.lastName, username: p.username, password: fresh }))}
                              >
                                {t.copy}
                              </AdminButton>
                            </div>
                          ) : (
                            <span className="text-dust">—</span>
                          )}
                        </Cell>
                        <Cell className="text-right">
                          <AdminButton size="sm" className="min-h-[44px]" onClick={() => reset(p)}>{t.reset}</AdminButton>
                        </Cell>
                      </Row>
                    );
                  })}
                </Table>
              )}
            </AdminCard>
          </>
        )}
      </div>

      {klass && <LoginCards cards={created} classCode={klass.code} className={klass.nameUz} onQrSettled={() => setQrReady(true)} />}
    </>
  );
}
