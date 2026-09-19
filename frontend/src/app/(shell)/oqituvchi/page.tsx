"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authApi, getRole, getToken, TeacherClass } from "@/lib/api";
import { useT } from "@/lib/lang";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";

const TXT = {
  ru: {
    overline: "Кабинет учителя", title: "Мои классы",
    subtitle: "Создайте класс, дайте ученикам код — и вы увидите, кто занимался и сколько.",
    notTeacher: "Эта страница для учителей. Попросите методиста включить учительский доступ для вашего аккаунта.",
    signIn: "Сначала войдите в аккаунт.", create: "Создать класс", namePlaceholder: "7-A",
    nameLabel: "Название класса", pupils: (n: number) => `${n} учеников`, open: "Открыть",
    empty: "Классов пока нет. Создайте первый.", code: "Код класса", loadFailed: "Не удалось загрузить классы.",
  },
  uz: {
    overline: "O'qituvchi kabineti", title: "Mening sinflarim",
    subtitle: "Sinf yarating, o'quvchilarga kodni bering — kim qancha shug'ullanganini ko'rasiz.",
    notTeacher: "Bu sahifa o'qituvchilar uchun. Hisobingizga o'qituvchi ruxsatini metodistdan so'rang.",
    signIn: "Avval hisobingizga kiring.", create: "Sinf yaratish", namePlaceholder: "7-A",
    nameLabel: "Sinf nomi", pupils: (n: number) => `${n} o'quvchi`, open: "Ochish",
    empty: "Hali sinf yo'q. Birinchisini yarating.", code: "Sinf kodi", loadFailed: "Sinflarni yuklab bo'lmadi.",
  },
  uk: {
    overline: "Кабінет учителя", title: "Мої класи",
    subtitle: "Створіть клас, дайте учням код — і побачите, хто займався і скільки.",
    notTeacher: "Ця сторінка для вчителів. Попросіть методиста увімкнути вчительський доступ.",
    signIn: "Спочатку увійдіть в акаунт.", create: "Створити клас", namePlaceholder: "7-A",
    nameLabel: "Назва класу", pupils: (n: number) => `${n} учнів`, open: "Відкрити",
    empty: "Класів ще немає. Створіть перший.", code: "Код класу", loadFailed: "Не вдалося завантажити класи.",
  },
};

/**
 * O'qituvchi kabineti — sinflar ro'yxati (V320).
 *
 * Pilot uyda o'tadi: bola o'zi shug'ullanadi, o'qituvchi esa haftada bir
 * kirib, kim qancha ishlaganini ko'radi. Shuning uchun bu yerda faqat ikki
 * amal: sinf yaratish va kodni berish. Hisobot — sinf sahifasida.
 */
export default function OqituvchiPage() {
  const t = useT(TXT);
  const [classes, setClasses] = useState<TeacherClass[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const signedIn = typeof window !== "undefined" && Boolean(getToken());
  const teacher = getRole() !== "USER";

  const load = useCallback(() => {
    authApi<TeacherClass[]>("/api/teacher/classes")
      .then((list) => {
        setClasses(list);
        setError(null);
      })
      .catch((e: Error) => setError(e.message || t.loadFailed));
  }, [t.loadFailed]);

  useEffect(() => {
    if (signedIn && teacher) load();
  }, [signedIn, teacher, load]);

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await authApi<TeacherClass>("/api/teacher/classes", {
        method: "POST",
        body: JSON.stringify({ nameUz: name.trim() }),
      });
      setName("");
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {!signedIn && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="text-sm text-dust">{t.signIn}</p>
        </Panel>
      )}

      {signedIn && !teacher && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="text-sm text-dust">{t.notTeacher}</p>
        </Panel>
      )}

      {signedIn && teacher && (
        <>
          {/* Yangi sinf */}
          <Panel corners className="p-6">
            <label className="block font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">
              {t.nameLabel}
            </label>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && create()}
                placeholder={t.namePlaceholder}
                maxLength={60}
                className="flex-1 rounded-sm border border-steel-2 bg-obsidian/60 px-4 py-3 text-sm text-marble outline-none focus:border-zar/60"
              />
              <Button variant="zar" onClick={create} disabled={busy || !name.trim()}>
                {t.create}
              </Button>
            </div>
          </Panel>

          {error && (
            <Panel tone="hollow" className="p-6 text-center">
              <p className="text-sm text-[#e0a094]">{error}</p>
            </Panel>
          )}

          {classes && classes.length === 0 && (
            <Panel tone="hollow" className="p-8 text-center">
              <p className="text-sm text-dust">{t.empty}</p>
            </Panel>
          )}

          {classes && classes.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {classes.map((c) => (
                <Panel key={c.id} corners className="p-6">
                  <h2 className="font-display text-lg font-bold uppercase tracking-[0.06em] text-marble">
                    {c.nameUz}
                  </h2>
                  <p className="mt-1 text-xs text-dust">{t.pupils(c.pupils)}</p>
                  <p className="mt-4 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">
                    {t.code}
                  </p>
                  {/* Kod katta va bo'sh joysiz — doskaga yozish uchun */}
                  <p className="mt-1 font-mono text-3xl font-bold tracking-[0.3em] text-zar-bright">{c.code}</p>
                  <div className="mt-5">
                    <Link href={`/oqituvchi/${c.id}`}>
                      <Button variant="steel" size="sm">{t.open} →</Button>
                    </Link>
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
