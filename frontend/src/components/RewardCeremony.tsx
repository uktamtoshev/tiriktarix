"use client";

import type { Achievement, Rank } from "@/lib/api";
import { useLang, useT, useUz } from "@/lib/lang";
import { byLang, rankText } from "@/lib/pickText";
import Ceremony from "@/components/ui/Ceremony";
import Medal from "@/components/ui/Medal";
import StreakMilestone from "@/components/StreakMilestone";

/**
 * Navbatdagi bitta mukofot marosimi (W4). Alohida bo'lak: RewardWatcher uni
 * faqat kerak bo'lganda yuklaydi — 57 ta sahifaning umumiy paketiga kirmaydi.
 */

export type RewardItem =
  | { kind: "streak"; milestone: number }
  | { kind: "rank"; rank: Rank; level: number }
  | { kind: "medal"; medal: Achievement; more: number };

const TXT = {
  uz: {
    rankOver: "Yangi unvon",
    rankText: (level: number) => `${level}-darajaga yetding. Tarix seni yangi nom bilan chaqiradi.`,
    medalOver: "Yangi nishon",
    more: (n: number) => `Yana ${n} ta nishon — profilingda`,
    go: "Davom etish",
  },
  ru: {
    rankOver: "Новое звание",
    rankText: (level: number) => `Ты достиг ${level}-го уровня. История зовёт тебя новым именем.`,
    medalOver: "Новый знак",
    more: (n: number) => `И ещё ${n} — в твоём профиле`,
    go: "Продолжить",
  },
  en: {
    rankOver: "New title",
    rankText: (level: number) => `You reached level ${level}. History calls you by a new name.`,
    medalOver: "New badge",
    more: (n: number) => `${n} more in your profile`,
    go: "Continue",
  },
};

export default function RewardCeremony({ item, onClose }: { item: RewardItem; onClose: () => void }) {
  const t = useT(TXT);
  const { lang } = useLang();
  // Bazadan kelgan o'zbekcha matn — tanlangan yozuvda (kirill/yangi lotin)
  const uz = useUz();
  const db = (s: string) => (lang === "uz" ? uz(s) : s);

  if (item.kind === "streak") {
    return <StreakMilestone milestone={item.milestone} onClose={onClose} />;
  }

  if (item.kind === "rank") {
    const name = db(rankText(lang, item.rank.nameUz, item.rank.nameRu));
    return (
      <Ceremony
        testId="rank-ceremony"
        overline={t.rankOver}
        title={name}
        text={t.rankText(item.level)}
        emblem={<Medal emoji={item.rank.emoji} label={name} engrave={name} size="lg" />}
        actionLabel={t.go}
        onClose={onClose}
      />
    );
  }

  const m = item.medal;
  const title = db(byLang(lang, m.titleUz, m.titleRu, m.titleEn));
  return (
    <Ceremony
      testId="medal-ceremony"
      overline={t.medalOver}
      title={title}
      text={db(byLang(lang, m.descriptionUz, m.descriptionRu, m.descriptionEn))}
      emblem={<Medal emoji={m.emoji} label={title} engrave={title} size="lg" />}
      extra={item.more > 0 ? <p className="text-xs uppercase tracking-[0.2em] text-zar">{t.more(item.more)}</p> : undefined}
      actionLabel={t.go}
      onClose={onClose}
    />
  );
}
