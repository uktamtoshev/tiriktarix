// Ro'yxatdan o'tish yo'llari (B52): o'quvchi — 5 qadam, o'qituvchi — 2 qadam.
//
// Sof mantiq alohida faylda turadi: sahifa (royxat/page.tsx) katta, uni sinab
// bo'lmaydi, bu yerdagi funksiyalar esa vitest bilan tekshiriladi.

export type RegisterRole = "pupil" | "teacher";

/**
 * Yo'l qadamlari. O'quvchi: hisob, ma'lumotlar, qahramon, tip, maskot.
 * O'qituvchi: hisob va ma'lumotlar — qahramon, tip va maskot yo'q.
 */
export function stepsFor(role: RegisterRole): number[] {
  return role === "teacher" ? [1, 2] : [1, 2, 3, 4, 5];
}

/** Berilgan qadam yo'lning oxirgisimi (shu yerda yuboriladi). */
export function isLastStep(role: RegisterRole, step: number): boolean {
  const steps = stepsFor(role);
  return step === steps[steps.length - 1];
}

/** O'qituvchi arizasi uchun shakl qiymatlari. */
export type TeacherForm = {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  region: string;
  district: string;
  school: string;
};

/**
 * POST /api/auth/register tanasi «Men o'qituvchiman» uchun. Tug'ilgan sana,
 * jins, tip va maskot YUBORILMAYDI; mehmon clientId ham yo'q — bolaning
 * to'plagan XP si kattalar hisobiga o'tib ketmasin.
 */
export function teacherPayload(form: TeacherForm) {
  return {
    username: form.username.trim(),
    password: form.password,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    region: form.region,
    district: form.district.trim(),
    school: form.school.trim(),
    teacher: true as const,
  };
}
