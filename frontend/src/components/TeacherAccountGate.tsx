"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { authApi, AuthResponse, getRole, getToken, logout, reapplyTeacher, refreshSession, saveSession, setTeacherStatus, tellMascot } from "@/lib/api";
import { supportLink } from "@/lib/support";
import { adoptSiteSession } from "@/lib/teacher";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import { useT } from "@/lib/lang";

const TXT = {
  ru: {
    loading: "Загрузка…",
    overline: "Профиль",
    title: "Учительский аккаунт",
    subtitle: "Здесь нет героя, маскота и рейтинга: они нужны только ученикам.",
    pending:
      "Заявка рассматривается. Мы не пишем на почту и не звоним: загляните сюда позже — после подтверждения методистом здесь появится ссылка на панель учителя.",
    rejected:
      "Заявка отклонена. Если это ошибка, подайте её ещё раз — или напишите методисту и назовите свой логин.",
    reapply: "Подать заявку ещё раз",
    reapplying: "Отправляем…",
    reapplyFailed: "Не получилось отправить заявку. Попробуйте ещё раз чуть позже.",
    contactLead: "Вопросы по заявке:",
    contactNone: "Вопросы по заявке — к методисту вашей школы или администратору проекта.",
    approved: "Аккаунт подтверждён. Классы, задания и отчёты — в панели учителя.",
    open: "Перейти в панель учителя",
    signOut: "Выйти",
    welcome: "Теперь вы учитель! 🎓",
    login: "Логин",
  },
  en: {
    loading: "Loading…",
    overline: "Profile",
    title: "Teacher account",
    subtitle: "There is no hero, mascot or ranking here: they are only for pupils.",
    pending:
      "Your application is under review. We do not email or call: check back later — once the methodologist confirms it, a link to the teacher panel will appear here.",
    rejected:
      "The application was rejected. If this is a mistake, apply again — or write to the methodologist and give your login.",
    reapply: "Apply again",
    reapplying: "Sending…",
    reapplyFailed: "Could not send the application. Please try again a little later.",
    contactLead: "Questions about the application:",
    contactNone: "Questions about the application — ask your school's methodologist or the project administrator.",
    approved: "The account is confirmed. Classes, assignments and reports are in the teacher panel.",
    open: "Go to the teacher panel",
    signOut: "Sign out",
    welcome: "You are a teacher now! 🎓",
    login: "Login",
  },
  uz: {
    loading: "Yuklanmoqda…",
    overline: "Profil",
    title: "O'qituvchi hisobi",
    subtitle: "Bu yerda qahramon, maskot va reyting yo'q: ular faqat o'quvchilar uchun.",
    pending:
      "Arizangiz ko'rib chiqilmoqda. Xat yoki qo'ng'iroq bo'lmaydi: keyinroq shu sahifaga qaytib kiring — metodist tasdiqlagach, bu yerda o'qituvchi paneli havolasi paydo bo'ladi.",
    rejected:
      "Ariza rad etildi. Agar xato bo'lsa, uni qayta yuboring — yoki metodistga yozing va taxallusingizni ayting.",
    reapply: "Arizani qayta yuborish",
    reapplying: "Yuborilmoqda…",
    reapplyFailed: "Arizani yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring.",
    contactLead: "Ariza bo'yicha savollar:",
    contactNone: "Ariza bo'yicha savollar uchun maktabingiz metodistiga yoki loyiha administratoriga murojaat qiling.",
    approved: "Hisob tasdiqlandi. Sinflar, topshiriqlar va hisobotlar — o'qituvchi panelida.",
    open: "O'qituvchi paneliga o'tish",
    signOut: "Chiqish",
    welcome: "Siz endi o'qituvchisiz! 🎓",
    login: "Taxallus",
  },
};

/** Hisob o'qituvchi sifatida ko'rsatiladimi: ariza bor yoki rol TEACHER. */
export function isTeacherAccount(me: AuthResponse | null): boolean {
  return !!me && (me.teacherStatus != null || me.role === "TEACHER");
}

/**
 * Profil sahifasi eshigi (B52). Hisob o'qituvchi bo'lsa (ariza yoki TEACHER roli),
 * qahramon sahnasi, maskot, «Mening sinfim» va reyting o'rniga ariza holati
 * ko'rsatiladi. Qolgan hollarda — oddiy o'quvchi profili (children).
 *
 * Metodist rol bergach, token eski rolni olib yurardi. Server rolni bazadan
 * qaytaradi (/api/auth/me); saqlangan rol undan farq qilsa token chiqmasdan
 * yangilanadi va kabinet qayta parol so'ramay ochiladi.
 */
export default function TeacherAccountGate({ children }: { children: ReactNode }) {
  const t = useT(TXT);
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<AuthResponse | null>(null);
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitFailed, setResubmitFailed] = useState(false);
  const refreshed = useRef(false);

  /** Rad etilgan arizani qayta yuborish: shu hisob yana PENDING bo'ladi, yangi hisob kerak emas. */
  async function resubmit() {
    setResubmitting(true);
    setResubmitFailed(false);
    try {
      const next = await reapplyTeacher();
      setTeacherStatus(next.teacherStatus);
      setMe((prev) => (prev ? { ...prev, role: next.role, teacherStatus: next.teacherStatus } : prev));
    } catch {
      setResubmitFailed(true);
    } finally {
      setResubmitting(false);
    }
  }

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!getToken()) {
        if (alive) setReady(true);
        return;
      }
      try {
        let current = await authApi<AuthResponse>("/api/auth/me");
        const wasTeacher = getRole() === "TEACHER";
        if (current.role !== getRole() && !refreshed.current) {
          refreshed.current = true;
          try {
            const fresh = await refreshSession();
            if (fresh.token) saveSession(fresh.token, fresh.clientId, fresh.role, fresh.teacherStatus);
            if (fresh.role === "TEACHER") {
              adoptSiteSession();
              if (!wasTeacher) tellMascot("celebrate", t.welcome);
            }
            current = { ...current, role: fresh.role, teacherStatus: fresh.teacherStatus ?? current.teacherStatus };
          } catch {
            // yangilab bo'lmadi — keyingi ochilishda qayta uriniladi
          }
        }
        // Sarlavha va bosh sahifa bolalar bloklarini yashirishi uchun ariza holati eslab qolinadi
        setTeacherStatus(current.role === "TEACHER" ? null : current.teacherStatus);
        if (alive) setMe(current);
      } catch {
        // /me yiqildi — oddiy o'quvchi profili ko'rsatiladi (avvalgi xatti-harakat)
      }
      if (alive) setReady(true);
    }
    load();
    return () => {
      alive = false;
    };
    // t faqat xabar matni uchun; til almashganda qayta yuklash kerak emas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ready) {
    return (
      <p className="py-20 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
        {t.loading}
      </p>
    );
  }
  if (!me || !isTeacherAccount(me)) return <>{children}</>;

  const status = me.role === "TEACHER" || me.teacherStatus === "APPROVED" ? "APPROVED" : me.teacherStatus;
  const contact = supportLink();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <SectionTitle align="left" overline={t.overline} title={t.title} subtitle={t.subtitle} />
      <Panel corners girih className="space-y-5 p-7 sm:p-9">
        {me.username && (
          <p className="text-xs uppercase tracking-[0.2em] text-dust">
            {t.login}: <span className="font-semibold text-parchment">{me.username}</span>
          </p>
        )}
        <p role="status" className="text-sm leading-relaxed text-parchment">
          {status === "PENDING" ? t.pending : status === "REJECTED" ? t.rejected : t.approved}
        </p>
        {(status === "PENDING" || status === "REJECTED") && (
          <p className="text-sm leading-relaxed text-dust" data-testid="support-contact">
            {contact ? (
              <>
                {t.contactLead}{" "}
                <a
                  href={contact.href}
                  className="inline-flex min-h-11 items-center text-zar underline underline-offset-2 hover:text-zar-bright"
                  {...(contact.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {contact.label}
                </a>
              </>
            ) : (
              t.contactNone
            )}
          </p>
        )}
        {resubmitFailed && (
          <p role="alert" className="text-sm leading-relaxed text-red-300">
            {t.reapplyFailed}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {status === "APPROVED" && (
            <ButtonLink href="/oqituvchi" variant="zar" size="md">
              {t.open}
            </ButtonLink>
          )}
          {status === "REJECTED" && (
            <Button variant="zar" size="md" className="min-h-11" disabled={resubmitting} onClick={resubmit}>
              {resubmitting ? t.reapplying : t.reapply}
            </Button>
          )}
          <Button
            variant="steel"
            size="md"
            className="min-h-11"
            onClick={() => {
              logout();
              window.location.href = "/";
            }}
          >
            {t.signOut}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
