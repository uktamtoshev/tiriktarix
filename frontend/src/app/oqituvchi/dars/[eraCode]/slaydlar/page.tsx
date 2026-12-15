"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import KitSlides from "@/components/teacher/KitSlides";
import { Empty, Notice, Spinner } from "@/components/admin/ui";
import { useLang, useT } from "@/lib/lang";
import { errorText, LessonKit, TeacherApiError, teacherApi } from "@/lib/teacher";

const TXT = {
  uz: { loading: "Yuklanmoqda…", notFound: "Bunday davr topilmadi", failed: "To'plamni yuklab bo'lmadi" },
  ru: { loading: "Загрузка…", notFound: "Такая эпоха не найдена", failed: "Не удалось загрузить набор" },
  en: { loading: "Loading…", notFound: "No such era found", failed: "Could not load the kit" },
};

/** «Slaydlar» sahifasi (B92): /oqituvchi/dars/{davr}/slaydlar — proyektor uchun. ?hero=slug — shu ajdod savollari birinchi. */
export default function SlaydlarPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const params = useParams<{ eraCode: string }>();
  const eraCode = decodeURIComponent(String(params?.eraCode ?? ""));
  const [kit, setKit] = useState<LessonKit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    const hero = new URLSearchParams(window.location.search).get("hero");
    const qs = hero ? `?hero=${encodeURIComponent(hero)}` : "";
    teacherApi<LessonKit>(`/api/teacher/kit/${encodeURIComponent(eraCode)}${qs}`)
      .then((k) => alive && setKit(k))
      .catch((e: unknown) => {
        if (!alive) return;
        if (e instanceof TeacherApiError && e.status === 404) setMissing(true);
        else setError(errorText(e, t.failed, lang));
      });
    return () => {
      alive = false;
    };
  }, [eraCode, lang, t.failed]);

  if (missing) return <Empty>{t.notFound}</Empty>;
  if (error) return <Notice>{error}</Notice>;
  if (!kit) return <Spinner label={t.loading} />;
  return <KitSlides kit={kit} backHref={`/oqituvchi/dars/${eraCode}`} />;
}
