"use client";

import { useEffect, useState } from "react";
import { getClientId } from "@/lib/api";
import { Album, fetchAlbum, readSeen, unseenCount } from "@/lib/album";
import { useCountry } from "@/lib/country";
import { ruPlural, useT } from "@/lib/lang";
import Badge from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";

const TXT = {
  uz: {
    title: "Ajdodlar albomi",
    collected: "karta yig'ildi",
    fresh: (n: number) => `+${n} yangi karta`,
    open: "Albomni ochish",
    progress: "Yig'ilgan kartalar",
  },
  ru: {
    title: "Альбом предков",
    collected: "карточек собрано",
    fresh: (n: number) => `+${n} ${ruPlural(n, "новая карточка", "новые карточки", "новых карточек")}`,
    open: "Открыть альбом",
    progress: "Собранные карточки",
  },
  en: {
    title: "Album of ancestors",
    collected: "cards collected",
    fresh: (n: number) => `+${n} new ${n === 1 ? "card" : "cards"}`,
    open: "Open the album",
    progress: "Collected cards",
  },
  uk: {
    title: "Альбом предків",
    collected: "карток зібрано",
    fresh: (n: number) => `+${n} нових карток`,
    open: "Відкрити альбом",
    progress: "Зібрані картки",
  },
};

/**
 * Profildagi «Ajdodlar albomi · 12/121» plitkasi (B48). Javob kelguncha yoki
 * xato bo'lsa hech narsa chizilmaydi — profil usiz ham to'liq ishlaydi.
 */
export default function AlbumCounter() {
  const t = useT(TXT);
  const { country } = useCountry();
  const [state, setState] = useState<{ album: Album; unseen: number } | null>(null);

  useEffect(() => {
    let live = true;
    fetchAlbum(country)
      .then((album) => {
        if (live) setState({ album, unseen: unseenCount(album, readSeen(getClientId())) });
      })
      .catch(() => {
        if (live) setState(null);
      });
    return () => {
      live = false;
    };
  }, [country]);

  if (!state) return null;
  const { album, unseen } = state;
  const pct = album.total > 0 ? Math.round((album.opened / album.total) * 100) : 0;

  return (
    <Panel corners className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.24em] text-zar/90">
            📖 {t.title}
          </h2>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="tt-gold-text font-display text-3xl font-bold">
              {album.opened}/{album.total}
            </span>
            <span className="text-sm text-dust">{t.collected}</span>
          </p>
        </div>
        {unseen > 0 && <Badge tone="zar">{t.fresh(unseen)}</Badge>}
      </div>
      <div
        role="progressbar"
        aria-label={t.progress}
        aria-valuenow={album.opened}
        aria-valuemin={0}
        aria-valuemax={album.total}
        className="mt-4 h-2 overflow-hidden rounded-full bg-steel-2/70"
      >
        <div className="h-full rounded-full bg-zar" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-5">
        <ButtonLink href="/albom" variant="zar" size="sm" className="min-h-[44px]">
          {t.open}
        </ButtonLink>
      </div>
    </Panel>
  );
}
