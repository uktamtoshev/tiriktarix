"use client";

import Link from "next/link";
import { ReactNode } from "react";
import type { TeacherClass } from "@/lib/api";
import { useT } from "@/lib/lang";
import { allDone, deriveSteps, doneCount, firstClassId, hideChecklist, StepId, STEPS, useOnboarding } from "@/lib/teacherOnboarding";
import { AdminButton, AdminCard, Pill } from "@/components/admin/ui";

const TXT = {
  uz: {
    title: "Birinchi dars: 4 qadam",
    hide: "Yashirish",
    hideLabel: "Cheklistni yashirish",
    progress: (n: number) => `${n} / 4`,
    done: "Bajarildi",
    steps: {
      sinf: { title: "Sinf yaratish", hint: "Nomini yozing — kod avtomatik beriladi", action: "Sinf yaratish" },
      oquvchi: {
        title: "O'quvchilarni qo'shish yoki kod/QR berish",
        hint: "Sinf sahifasida: ommaviy login yaratish yoki sinf kodini bolalarga ayting",
        action: "Sinf sahifasi",
      },
      jang: { title: "Sinf jangini o'tkazish", hint: "Bitta ekranda, bolalarning telefonisiz", action: "Sinf jangi" },
      hisobot: { title: "Hisobotni ko'rish", hint: "Kim to'xtab qoldi va eng zaif mavzu", action: "Hisobot" },
    },
    guide: "Qo'llanma: birinchi dars 45 daqiqada →",
  },
  ru: {
    title: "Первый урок: 4 шага",
    hide: "Скрыть",
    hideLabel: "Скрыть чек-лист",
    progress: (n: number) => `${n} / 4`,
    done: "Готово",
    steps: {
      sinf: { title: "Создать класс", hint: "Введите название — код выдаётся автоматически", action: "Создать класс" },
      oquvchi: {
        title: "Добавить учеников или выдать код/QR",
        hint: "На странице класса: массовое создание логинов или назовите детям код класса",
        action: "Страница класса",
      },
      jang: { title: "Провести «Битву класса»", hint: "На одном экране, без телефонов у детей", action: "Битва класса" },
      hisobot: { title: "Посмотреть отчёт", hint: "Кто остановился и самая слабая тема", action: "Отчёт" },
    },
    guide: "Памятка: первый урок за 45 минут →",
  },
  en: {
    title: "First lesson: 4 steps",
    hide: "Hide",
    hideLabel: "Hide the checklist",
    progress: (n: number) => `${n} / 4`,
    done: "Done",
    steps: {
      sinf: { title: "Create a class", hint: "Enter a name — the code is generated automatically", action: "Create class" },
      oquvchi: {
        title: "Add pupils or hand out the code/QR",
        hint: "On the class page: create logins in bulk or tell the children the class code",
        action: "Class page",
      },
      jang: { title: "Run a \"Class battle\"", hint: "On one screen, without phones for the children", action: "Class battle" },
      hisobot: { title: "View the report", hint: "Who has stopped and the weakest topic", action: "Report" },
    },
    guide: "Cheat sheet: the first lesson in 45 minutes →",
  },
};

const ACTION_CLASS =
  "inline-flex min-h-[44px] items-center justify-center rounded-sm border px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.12em] transition";
const ACTION_ON = `${ACTION_CLASS} border-zar/25 bg-steel/80 text-parchment hover:border-zar/60 hover:text-marble`;

/**
 * «Birinchi dars» cheklisti (B81) — /oqituvchi da bo'sh «sinf yo'q» o'rniga.
 * Sinf va o'quvchi qadamlari ma'lumotdan hisoblanadi, jang va hisobot —
 * brauzerda belgilanadi (lib/teacherOnboarding.ts). Yashirilgan yoki
 * 4/4 bo'lsa — hech narsa chizmaydi.
 */
export default function FirstLessonChecklist({
  classes,
  onCreateClass,
}: {
  classes: TeacherClass[];
  onCreateClass: () => void;
}) {
  const t = useT(TXT);
  const state = useOnboarding();
  const steps = deriveSteps(classes, state.manual);

  if (state.hidden || allDone(steps)) return null;

  const classId = firstClassId(classes);
  const classHref = classId === null ? null : `/oqituvchi/sinf/${classId}`;

  /** Qadam tugmasi: sinf kerak bo'lgan qadamlarda sinf yo'q bo'lsa — o'chirilgan. */
  const action = (id: StepId): ReactNode => {
    const label = t.steps[id].action;
    const testId = `step-${id}-action`;
    if (id === "sinf") {
      return (
        <AdminButton variant="zar" onClick={onCreateClass} data-testid={testId} className="min-h-[44px]">
          {label}
        </AdminButton>
      );
    }
    const href = id === "jang" ? "/oqituvchi/jang" : classHref;
    if (href === null) {
      return (
        <button type="button" disabled data-testid={testId} className={`${ACTION_ON} cursor-not-allowed opacity-40`}>
          {label}
        </button>
      );
    }
    return (
      <Link href={href} data-testid={testId} className={ACTION_ON}>
        {label}
      </Link>
    );
  };

  return (
    <div data-testid="first-lesson-checklist">
      <AdminCard
        title={t.title}
        action={
          <div className="flex items-center gap-2">
            <Pill tone="info">{t.progress(doneCount(steps))}</Pill>
            <AdminButton size="sm" variant="ghost" onClick={hideChecklist} aria-label={t.hideLabel} className="min-h-[44px]">
              {t.hide}
            </AdminButton>
          </div>
        }
      >
        <ol className="space-y-3">
          {STEPS.map((id, i) => {
            const ok = steps[id];
            const s = t.steps[id];
            return (
              <li
                key={id}
                data-testid={`step-${id}`}
                data-done={ok}
                className="flex flex-wrap items-center gap-3 rounded-sm border border-steel-2/70 bg-steel/30 px-3 py-2"
              >
                <span
                  aria-hidden
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border font-display text-xs font-bold ${
                    ok ? "border-feruza/60 bg-feruza/25 text-feruza-bright" : "border-zar/40 text-zar-bright"
                  }`}
                >
                  {ok ? "✓" : i + 1}
                </span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className={`text-sm font-semibold ${ok ? "text-dust line-through" : "text-marble"}`}>{s.title}</p>
                  <p className="text-[11px] text-dust">{s.hint}</p>
                </div>
                {ok ? <Pill tone="ok">{t.done}</Pill> : action(id)}
              </li>
            );
          })}
        </ol>
        <p className="mt-4">
          <Link
            href="/oqituvchi/qollanma"
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline"
          >
            {t.guide}
          </Link>
        </p>
      </AdminCard>
    </div>
  );
}
