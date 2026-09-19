"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { authApi, ClassPupil, ClassReport } from "@/lib/api";
import { useT } from "@/lib/lang";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const TXT = {
  ru: {
    back: "← Мои классы", code: "Код класса", codeHint: "Ученик вводит этот код у себя в профиле, раздел «Класс».",
    pupils: (n: number) => `Учеников: ${n}`, empty: "Пока никто не присоединился. Дайте ученикам код класса.",
    th: { name: "Ученик", level: "Уровень", xp: "XP", streak: "Серия", week: "За 7 дней", heroes: "Предков", last: "Был(а)" },
    weekCell: (q: number, c: number) => `${q} тестов · ${c} бесед`, never: "ещё не заходил(а)",
    remove: "Убрать", loadFailed: "Не удалось загрузить класс.", days: (n: number) => `${n} дн.`,
    sort: { xp: "По XP", week: "По активности за неделю", name: "По имени" },
  },
  uz: {
    back: "← Mening sinflarim", code: "Sinf kodi", codeHint: "O'quvchi bu kodni o'z profilida, «Sinf» bo'limida kiritadi.",
    pupils: (n: number) => `O'quvchilar: ${n}`, empty: "Hali hech kim qo'shilmadi. O'quvchilarga sinf kodini bering.",
    th: { name: "O'quvchi", level: "Daraja", xp: "XP", streak: "Seriya", week: "7 kunda", heroes: "Ajdodlar", last: "Oxirgi faollik" },
    weekCell: (q: number, c: number) => `${q} test · ${c} suhbat`, never: "hali kirmagan",
    remove: "Chiqarish", loadFailed: "Sinfni yuklab bo'lmadi.", days: (n: number) => `${n} kun`,
    sort: { xp: "XP bo'yicha", week: "Haftalik faollik bo'yicha", name: "Ism bo'yicha" },
  },
  uk: {
    back: "← Мої класи", code: "Код класу", codeHint: "Учень вводить цей код у своєму профілі, розділ «Клас».",
    pupils: (n: number) => `Учнів: ${n}`, empty: "Поки ніхто не приєднався. Дайте учням код класу.",
    th: { name: "Учень", level: "Рівень", xp: "XP", streak: "Серія", week: "За 7 днів", heroes: "Предків", last: "Був(ла)" },
    weekCell: (q: number, c: number) => `${q} тестів · ${c} бесід`, never: "ще не заходив(ла)",
    remove: "Прибрати", loadFailed: "Не вдалося завантажити клас.", days: (n: number) => `${n} дн.`,
    sort: { xp: "За XP", week: "За активністю за тиждень", name: "За ім'ям" },
  },
};

type Sort = "xp" | "week" | "name";

function fullName(p: ClassPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  return real ? `${real} (${p.displayName})` : p.displayName;
}

/**
 * Sinf hisoboti (V320). Jadval — o'qituvchi haftada bir marta qaraydi:
 * kim shug'ullanmoqda, kim to'xtab qolgan. Shuning uchun «7 kunda» ustuni
 * va oxirgi faollik sanasi — asosiy, XP esa umumiy fon.
 */
export default function SinfPage() {
  const t = useT(TXT);
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ClassReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("week");

  const load = useCallback(() => {
    authApi<ClassReport>(`/api/teacher/classes/${id}`)
      .then((r) => {
        setReport(r);
        setError(null);
      })
      .catch((e: Error) => setError(e.message || t.loadFailed));
  }, [id, t.loadFailed]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (p: ClassPupil) => {
    if (!window.confirm(`${t.remove}: ${fullName(p)}?`)) return;
    await authApi(`/api/teacher/classes/${id}/pupils/${p.profileId}`, { method: "DELETE" });
    load();
  };

  const pupils = [...(report?.pupils ?? [])].sort((a, b) => {
    if (sort === "xp") return b.xp - a.xp;
    if (sort === "week") return b.quizzesWeek + b.chatsWeek - (a.quizzesWeek + a.chatsWeek) || b.xp - a.xp;
    return fullName(a).localeCompare(fullName(b));
  });

  return (
    <div className="space-y-8">
      <Link href="/oqituvchi" className="inline-flex min-h-[44px] items-center font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust hover:text-zar">
        {t.back}
      </Link>

      {error && (
        <Panel tone="hollow" className="p-6 text-center">
          <p className="text-sm text-[#e0a094]">{error}</p>
        </Panel>
      )}

      {report && (
        <>
          <SectionTitle
            overline={report.classroom.schoolUz ?? ""}
            title={report.classroom.nameUz}
            subtitle={t.pupils(report.pupils.length)}
          />

          <Panel corners className="p-6 text-center">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.code}</p>
            <p className="mt-2 font-mono text-4xl font-bold tracking-[0.35em] text-zar-bright">{report.classroom.code}</p>
            <p className="mx-auto mt-3 max-w-md text-xs text-dust">{t.codeHint}</p>
          </Panel>

          {pupils.length === 0 ? (
            <Panel tone="hollow" className="p-8 text-center">
              <p className="text-sm text-dust">{t.empty}</p>
            </Panel>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {(["week", "xp", "name"] as Sort[]).map((s) => (
                  <Button key={s} size="sm" variant={sort === s ? "zar" : "steel"} onClick={() => setSort(s)}>
                    {t.sort[s]}
                  </Button>
                ))}
              </div>

              <Panel corners className="overflow-x-auto p-2 sm:p-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left font-display text-[10px] uppercase tracking-[0.2em] text-zar/85">
                      <th className="px-3 py-2">{t.th.name}</th>
                      <th className="px-3 py-2">{t.th.level}</th>
                      <th className="px-3 py-2">{t.th.xp}</th>
                      <th className="px-3 py-2">{t.th.streak}</th>
                      <th className="px-3 py-2">{t.th.week}</th>
                      <th className="px-3 py-2">{t.th.heroes}</th>
                      <th className="px-3 py-2">{t.th.last}</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {pupils.map((p) => {
                      const idle = p.quizzesWeek + p.chatsWeek === 0;
                      return (
                        <tr key={p.profileId} className="border-t border-steel-2/60">
                          <td className="px-3 py-3 font-semibold text-marble">{fullName(p)}</td>
                          <td className="px-3 py-3 text-dust">{p.level} · {p.rankUz}</td>
                          <td className="px-3 py-3 text-marble">{p.xp}</td>
                          <td className="px-3 py-3 text-dust">{t.days(p.streakDays)}</td>
                          <td className="px-3 py-3">
                            {/* Haftada hech narsa qilmagan bola alohida ko'rinsin */}
                            <Badge tone={idle ? "dust" : "zar"}>{t.weekCell(p.quizzesWeek, p.chatsWeek)}</Badge>
                          </td>
                          <td className="px-3 py-3 text-dust">{p.heroesTalked}</td>
                          <td className="px-3 py-3 text-dust">{p.lastActiveDate ?? t.never}</td>
                          <td className="px-3 py-3 text-right">
                            <button onClick={() => remove(p)} className="text-[11px] uppercase tracking-[0.16em] text-dust/70 hover:text-[#e0a094]">
                              {t.remove}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Panel>
            </>
          )}
        </>
      )}
    </div>
  );
}
