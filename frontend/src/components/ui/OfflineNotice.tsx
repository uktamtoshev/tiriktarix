"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, apiErrorText, isOffline } from "@/lib/api";
import { useLang, useT, type Texts } from "@/lib/lang";
import Panel from "./Panel";
import Button from "./Button";

const TXT: Texts<{ retry: string; retrying: string; back: string }> = {
  uz: {
    retry: "Qayta urinish",
    retrying: "Urinilmoqda…",
    back: "Internet qaytdi — qayta yuklanmoqda",
  },
  ru: {
    retry: "Попробовать снова",
    retrying: "Пробуем…",
    back: "Интернет вернулся — загружаем",
  },
};

/** «Uzilgan zanjir» belgisi — aloqa yo'qligini matnsiz ham tushuntiradi. */
function BrokenChain() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="mx-auto h-10 w-10 text-zar"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M20 14l3-3a7 7 0 0110 10l-3 3" />
      <path d="M28 34l-3 3A7 7 0 0115 27l3-3" />
      <path d="M8 8l4 4M40 40l-4-4M36 6l-2 5M12 42l2-5" />
    </svg>
  );
}

/**
 * Yuklash xatosi: bolalarcha matn + «Qayta urinish». Internet qaytganda
 * (window 'online') bir marta o'zi qayta urinadi.
 *
 * `error` — api() tashlagan ApiError bo'lsa, uning turiga qarab matn
 * tanlanadi; boshqa xato yoki bo'sh bo'lsa — «aloqa yo'q» matni.
 */
export default function OfflineNotice({
  error,
  onRetry,
  retrying = false,
}: {
  error?: unknown;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const t = useT(TXT);
  const { lang } = useLang();

  // onRetry har renderda yangi funksiya bo'lishi mumkin — obunani qayta qurmaslik uchun ref.
  const retryRef = useRef(onRetry);
  useEffect(() => {
    retryRef.current = onRetry;
  });
  const autoFired = useRef(false);
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    function handleOnline() {
      if (autoFired.current) return;
      autoFired.current = true;
      setAuto(true);
      retryRef.current();
    }
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  const apiErr = error instanceof ApiError ? error : null;
  const message = apiErr
    ? apiErrorText(apiErr.kind, lang, apiErr.status)
    : apiErrorText("offline", lang);
  // Brauzer hozir ham «offline» desa — sababi aniq: internet yo'q.
  const text = isOffline() ? apiErrorText("offline", lang) : message;

  return (
    <div role="alert">
      <Panel tone="hollow" corners className="space-y-4 p-6 text-center">
        <BrokenChain />
        <p className="text-sm leading-relaxed text-[#e8a99f]">{text}</p>
        {auto && (
          <p className="text-xs text-dust" role="status">
            {t.back}
          </p>
        )}
        <Button variant="zar" size="sm" onClick={onRetry} disabled={retrying} className="min-h-[44px]">
          {retrying ? t.retrying : t.retry}
        </Button>
      </Panel>
    </div>
  );
}
