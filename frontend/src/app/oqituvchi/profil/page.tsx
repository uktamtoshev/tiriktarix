"use client";

import { useEffect, useState } from "react";
import {
  changeTeacherPassword,
  errorText,
  fetchTeacherProfile,
  TeacherApiError,
  TeacherProfile,
  updateTeacherProfile,
} from "@/lib/teacher";
import { fetchRegions, OTHER_DISTRICT, Region, districtsOf } from "@/lib/regions";
import { isPersonName } from "@/lib/username";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Notice, Spinner } from "@/components/admin/ui";

const TXT = {
  uz: {
    title: "Profil",
    loading: "Yuklanmoqda…",
    loadFailed: "Profilni yuklab bo'lmadi",
    profile: "Profil",
    username: "Taxallus",
    firstName: "Ism",
    lastName: "Familiya",
    region: "Viloyat",
    district: "Tuman",
    school: "Maktab",
    choose: "Tanlang",
    otherDistrict: "Boshqa tuman",
    districtName: "Tuman nomi",
    schoolHint: "Maktab nomi yangi sinflarga avtomatik yoziladi",
    save: "Saqlash",
    saving: "Saqlanmoqda…",
    saved: "Saqlandi",
    nameBad: "Ism va familiya faqat harflardan iborat bo'lsin",
    fieldsMissing: "Barcha maydonlarni to'ldiring",
    classes: (n: number) => `Sinflar: ${n}`,
    passwordTitle: "Parolni almashtirish",
    current: "Joriy parol",
    next: "Yangi parol",
    repeat: "Yangi parolni takrorlang",
    nextHint: "Kamida 6 ta belgi",
    mismatch: "Yangi parollar mos kelmaydi",
    tooShort: "Yangi parol kamida 6 ta belgidan iborat bo'lsin",
    wrongCurrent: "Joriy parol noto'g'ri",
    change: "Parolni almashtirish",
    changed: "Parol almashtirildi",
    error: "Xatolik",
  },
  ru: {
    title: "Профиль",
    loading: "Загрузка…",
    loadFailed: "Не удалось загрузить профиль",
    profile: "Профиль",
    username: "Логин",
    firstName: "Имя",
    lastName: "Фамилия",
    region: "Область",
    district: "Район",
    school: "Школа",
    choose: "Выберите",
    otherDistrict: "Другой район",
    districtName: "Название района",
    schoolHint: "Название школы автоматически подставляется в новые классы",
    save: "Сохранить",
    saving: "Сохраняем…",
    saved: "Сохранено",
    nameBad: "Имя и фамилия — только буквы",
    fieldsMissing: "Заполните все поля",
    classes: (n: number) => `Классов: ${n}`,
    passwordTitle: "Смена пароля",
    current: "Текущий пароль",
    next: "Новый пароль",
    repeat: "Повторите новый пароль",
    nextHint: "Не короче 6 символов",
    mismatch: "Новые пароли не совпадают",
    tooShort: "Новый пароль — не короче 6 символов",
    wrongCurrent: "Текущий пароль неверный",
    change: "Сменить пароль",
    changed: "Пароль изменён",
    error: "Ошибка",
  },
  en: {
    title: "Profile",
    loading: "Loading…",
    loadFailed: "Could not load the profile",
    profile: "Profile",
    username: "Login",
    firstName: "First name",
    lastName: "Last name",
    region: "Region",
    district: "District",
    school: "School",
    choose: "Choose",
    otherDistrict: "Another district",
    districtName: "District name",
    schoolHint: "The school name is filled into new classes automatically",
    save: "Save",
    saving: "Saving…",
    saved: "Saved",
    nameBad: "First and last name — letters only",
    fieldsMissing: "Fill in all fields",
    classes: (n: number) => `Classes: ${n}`,
    passwordTitle: "Change password",
    current: "Current password",
    next: "New password",
    repeat: "Repeat the new password",
    nextHint: "At least 6 characters",
    mismatch: "The new passwords do not match",
    tooShort: "The new password must be at least 6 characters",
    wrongCurrent: "The current password is wrong",
    change: "Change password",
    changed: "Password changed",
    error: "Error",
  },
};

const INPUT =
  "mt-1.5 w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2.5 text-sm text-parchment outline-none focus:border-zar/70 disabled:opacity-50";
const LABEL = "font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/90";

/**
 * O'qituvchi profili (B52): ism, maktab, hudud va parol. Maktab nomi yangi
 * sinflarga o'tadi (ClassroomService.create profildan oladi); mavjud sinflar o'zgarmaydi.
 */
export default function OqituvchiProfilPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [regions, setRegions] = useState<Region[]>([]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [otherDistrict, setOtherDistrict] = useState("");
  const [school, setSchool] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [changing, setChanging] = useState(false);
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    fetchTeacherProfile()
      .then((p) => {
        if (!alive) return;
        setProfile(p);
        setFirstName(p.firstName ?? "");
        setLastName(p.lastName ?? "");
        setRegion(p.regionUz ?? "");
        setSchool(p.schoolUz ?? "");
        setDistrict(p.districtUz ?? "");
      })
      .catch(() => alive && setLoadError(true));
    fetchRegions().then((r) => alive && setRegions(r));
    return () => {
      alive = false;
    };
  }, []);

  // Saqlangan tuman ro'yxatda bo'lmasa — «Boshqa tuman» va qo'lda yozilgan nom sifatida ko'rsatiladi
  const knownDistricts = districtsOf(regions, region);
  const districtIsListed = district === "" || knownDistricts.includes(district);
  const districtSelect = districtIsListed ? district : OTHER_DISTRICT;
  const otherText = districtIsListed ? otherDistrict : district;
  const districtValue = districtSelect === OTHER_DISTRICT ? otherText.trim() : district;
  const regionOptions = region && !regions.some((r) => r.nameUz === region) ? [{ nameUz: region, districtsUz: [] }, ...regions] : regions;

  async function save() {
    setSaveMsg(null);
    if (![firstName, lastName, region, districtValue, school].every((v) => v.trim().length > 0)) {
      setSaveMsg({ ok: false, text: t.fieldsMissing });
      return;
    }
    if (!isPersonName(firstName) || !isPersonName(lastName)) {
      setSaveMsg({ ok: false, text: t.nameBad });
      return;
    }
    setSaving(true);
    try {
      const saved = await updateTeacherProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        schoolUz: school.trim(),
        regionUz: region,
        districtUz: districtValue,
      });
      setProfile(saved);
      setDistrict(saved.districtUz ?? "");
      setSaveMsg({ ok: true, text: t.saved });
    } catch (e) {
      setSaveMsg({ ok: false, text: errorText(e, t.error, lang) });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    setPassMsg(null);
    if (next.length < 6) {
      setPassMsg({ ok: false, text: t.tooShort });
      return;
    }
    if (next !== repeat) {
      setPassMsg({ ok: false, text: t.mismatch });
      return;
    }
    setChanging(true);
    try {
      await changeTeacherPassword(current, next);
      setCurrent("");
      setNext("");
      setRepeat("");
      setPassMsg({ ok: true, text: t.changed });
    } catch (e) {
      // 401 bu yerda «joriy parol noto'g'ri» degani (sessiya tekshiruvi layoutda)
      const wrong = e instanceof TeacherApiError && e.status === 401;
      setPassMsg({ ok: false, text: wrong ? t.wrongCurrent : errorText(e, t.error, lang) });
    } finally {
      setChanging(false);
    }
  }

  if (loadError) return <Notice>{t.loadFailed}</Notice>;
  if (!profile) return <Spinner label={t.loading} />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-xl font-bold uppercase tracking-[0.14em] text-marble">{t.title}</h1>

      <AdminCard title={t.profile} action={<span className="text-[11px] text-dust">{t.classes(profile.classes)}</span>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-username" className={LABEL}>{t.username}</label>
            <input id="t-username" value={profile.username} readOnly className={INPUT} />
          </div>
          <div className="hidden sm:block" />
          <div>
            <label htmlFor="t-first" className={LABEL}>{t.firstName}</label>
            <input
              id="t-first"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={60}
              autoComplete="given-name"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="t-last" className={LABEL}>{t.lastName}</label>
            <input
              id="t-last"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={60}
              autoComplete="family-name"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="t-region" className={LABEL}>{t.region}</label>
            <select
              id="t-region"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setDistrict("");
                setOtherDistrict("");
              }}
              className={INPUT}
            >
              <option value="">{t.choose}</option>
              {regionOptions.map((r) => (
                <option key={r.nameUz} value={r.nameUz}>
                  {r.nameUz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="t-district" className={LABEL}>{t.district}</label>
            <select
              id="t-district"
              value={districtSelect}
              disabled={!region}
              onChange={(e) => {
                setDistrict(e.target.value);
                setOtherDistrict("");
              }}
              className={INPUT}
            >
              <option value="">{t.choose}</option>
              {knownDistricts.map((d) => (
                <option key={d} value={d}>
                  {d === OTHER_DISTRICT ? t.otherDistrict : d}
                </option>
              ))}
            </select>
            {districtSelect === OTHER_DISTRICT && (
              <input
                value={otherText}
                onChange={(e) => {
                  setOtherDistrict(e.target.value);
                  if (!districtIsListed) setDistrict(e.target.value);
                }}
                maxLength={80}
                aria-label={t.districtName}
                placeholder={t.districtName}
                className={INPUT}
              />
            )}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="t-school" className={LABEL}>{t.school}</label>
            <input
              id="t-school"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              maxLength={120}
              className={INPUT}
            />
            <p className="mt-1.5 text-[11px] text-dust">{t.schoolHint}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <AdminButton variant="zar" className="min-h-11" onClick={save} disabled={saving}>
            {saving ? t.saving : t.save}
          </AdminButton>
          {saveMsg && <Notice tone={saveMsg.ok ? "ok" : "error"}>{saveMsg.text}</Notice>}
        </div>
      </AdminCard>

      <AdminCard title={t.passwordTitle}>
        <form
          className="grid gap-4 sm:max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            changePassword();
          }}
        >
          <div>
            <label htmlFor="t-current" className={LABEL}>{t.current}</label>
            <input
              id="t-current"
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="t-next" className={LABEL}>{t.next}</label>
            <input
              id="t-next"
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              className={INPUT}
            />
            <p className="mt-1.5 text-[11px] text-dust">{t.nextHint}</p>
          </div>
          <div>
            <label htmlFor="t-repeat" className={LABEL}>{t.repeat}</label>
            <input
              id="t-repeat"
              type="password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              autoComplete="new-password"
              className={INPUT}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <AdminButton type="submit" variant="zar" className="min-h-11" disabled={changing || !current || !next}>
              {t.change}
            </AdminButton>
            {passMsg && <Notice tone={passMsg.ok ? "ok" : "error"}>{passMsg.text}</Notice>}
          </div>
        </form>
      </AdminCard>
    </div>
  );
}
