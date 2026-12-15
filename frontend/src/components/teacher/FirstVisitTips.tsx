"use client";

import { useT } from "@/lib/lang";
import { markTipsSeen, useOnboarding } from "@/lib/teacherOnboarding";
import { AdminButton, AdminCard } from "@/components/admin/ui";

const TXT = {
  uz: {
    title: "Sinf sahifasi: 3 maslahat",
    tips: [
      ["🔑", "Kod, havola va QR — yuqori o'ngda"],
      ["📅", "Reyting davrini (hafta/oy) almashtiring"],
      ["👆", "Bolaning ismiga bosing — batafsil sahifa"],
    ],
    ok: "Tushunarli",
  },
  ru: {
    title: "Страница класса: 3 подсказки",
    tips: [
      ["🔑", "Код, ссылка и QR — справа вверху"],
      ["📅", "Переключайте период рейтинга (неделя/месяц)"],
      ["👆", "Нажмите на имя ребёнка — подробная страница"],
    ],
    ok: "Понятно",
  },
  en: {
    title: "Class page: 3 tips",
    tips: [
      ["🔑", "Code, link and QR — top right"],
      ["📅", "Switch the ranking period (week/month)"],
      ["👆", "Tap a child's name for their detail page"],
    ],
    ok: "Got it",
  },
};

/**
 * Sinf sahifasiga birinchi kirishdagi uchta maslahat (B81). «Tushunarli»
 * bosilgach shu brauzerda boshqa ko'rsatilmaydi.
 */
export default function FirstVisitTips() {
  const t = useT(TXT);
  const { tipsSeen } = useOnboarding();
  if (tipsSeen) return null;

  return (
    <div data-testid="first-visit-tips">
      <AdminCard
        title={t.title}
        action={
          <AdminButton variant="zar" size="sm" onClick={markTipsSeen} className="min-h-[44px]">
            {t.ok}
          </AdminButton>
        }
      >
        <ul className="grid gap-3 sm:grid-cols-3">
          {t.tips.map(([icon, text]) => (
            <li key={text} className="flex items-start gap-3 rounded-sm border border-steel-2/70 bg-steel/30 px-3 py-2 text-sm text-parchment">
              <span aria-hidden className="text-lg leading-none">{icon}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </AdminCard>
    </div>
  );
}
