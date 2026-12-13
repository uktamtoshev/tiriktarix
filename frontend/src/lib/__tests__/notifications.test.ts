import { describe, expect, it } from "vitest";
import type { NotificationItem } from "@/lib/api";
import { badgeLabel, emojiFor, fmtAgo, itemBody, itemTitle, POLL_INTERVAL_MS, shouldPoll } from "../notifications";

const NOW = Date.parse("2026-11-06T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("shouldPoll", () => {
  it("yashirin varaqda so'ralmaydi", () => {
    expect(shouldPoll(false, 0, NOW)).toBe(false);
  });

  it("interval o'tmagan bo'lsa so'ralmaydi", () => {
    expect(shouldPoll(true, NOW - POLL_INTERVAL_MS + 1, NOW)).toBe(false);
  });

  it("ko'rinadigan varaqda va interval o'tgach so'raladi", () => {
    expect(shouldPoll(true, NOW - POLL_INTERVAL_MS, NOW)).toBe(true);
    expect(shouldPoll(true, 0, NOW)).toBe(true);
  });

  it("interval tashqaridan beriladi", () => {
    expect(shouldPoll(true, NOW - 5_000, NOW, 5_000)).toBe(true);
    expect(shouldPoll(true, NOW - 4_999, NOW, 5_000)).toBe(false);
  });
});

describe("fmtAgo", () => {
  it("o'zbekcha: daqiqa, soat, kecha, kun", () => {
    expect(fmtAgo(ago(30_000), "uz", NOW)).toBe("hozirgina");
    expect(fmtAgo(ago(5 * MIN), "uz", NOW)).toBe("5 daqiqa oldin");
    expect(fmtAgo(ago(3 * HOUR), "uz", NOW)).toBe("3 soat oldin");
    expect(fmtAgo(ago(30 * HOUR), "uz", NOW)).toBe("kecha");
    expect(fmtAgo(ago(4 * DAY), "uz", NOW)).toBe("4 kun oldin");
  });

  it("ruscha: to'g'ri son shakllari", () => {
    expect(fmtAgo(ago(30_000), "ru", NOW)).toBe("только что");
    expect(fmtAgo(ago(1 * MIN), "ru", NOW)).toBe("1 минуту назад");
    expect(fmtAgo(ago(2 * MIN), "ru", NOW)).toBe("2 минуты назад");
    expect(fmtAgo(ago(5 * MIN), "ru", NOW)).toBe("5 минут назад");
    expect(fmtAgo(ago(11 * MIN), "ru", NOW)).toBe("11 минут назад");
    expect(fmtAgo(ago(21 * MIN), "ru", NOW)).toBe("21 минуту назад");
    expect(fmtAgo(ago(1 * HOUR), "ru", NOW)).toBe("1 час назад");
    expect(fmtAgo(ago(3 * HOUR), "ru", NOW)).toBe("3 часа назад");
    expect(fmtAgo(ago(30 * HOUR), "ru", NOW)).toBe("вчера");
    expect(fmtAgo(ago(3 * DAY), "ru", NOW)).toBe("3 дня назад");
    expect(fmtAgo(ago(6 * DAY), "ru", NOW)).toBe("6 дней назад");
  });

  it("30 kundan keyin — oddiy sana", () => {
    expect(fmtAgo(ago(40 * DAY), "uz", NOW)).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
  });

  it("yaroqsiz yoki bo'sh vaqt — bo'sh matn; kelajak — hozirgina", () => {
    expect(fmtAgo("", "uz", NOW)).toBe("");
    expect(fmtAgo(null, "ru", NOW)).toBe("");
    expect(fmtAgo("kecha-ertalab", "uz", NOW)).toBe("");
    expect(fmtAgo(new Date(NOW + HOUR).toISOString(), "uz", NOW)).toBe("hozirgina");
  });
});

describe("matn va emoji", () => {
  const item: NotificationItem = {
    id: 1,
    kind: "ASSIGNMENT_NEW",
    titleUz: "Yangi topshiriq: Amir Temur",
    titleRu: "Новое задание: Амир Темур",
    bodyUz: null,
    bodyRu: null,
    link: "/vazifalar",
    createdAt: ago(MIN),
    read: false,
  };

  it("sarlavha tilga qarab; ruscha yo'q bo'lsa — o'zbekcha", () => {
    expect(itemTitle(item, "uz")).toBe("Yangi topshiriq: Amir Temur");
    expect(itemTitle(item, "ru")).toBe("Новое задание: Амир Темур");
    expect(itemTitle({ ...item, titleRu: null }, "ru")).toBe("Yangi topshiriq: Amir Temur");
  });

  it("matn: bo'sh bo'lsa null", () => {
    expect(itemBody(item, "uz")).toBeNull();
    expect(itemBody({ ...item, bodyUz: "Matn", bodyRu: "Текст" }, "ru")).toBe("Текст");
    expect(itemBody({ ...item, bodyUz: "Matn", bodyRu: null }, "ru")).toBe("Matn");
  });

  it("emoji: tur bo'yicha, noma'lumi uchun qo'ng'iroq", () => {
    expect(emojiFor("ACHIEVEMENT")).toBe("🏆");
    expect(emojiFor("SOMETHING_NEW")).toBe("🔔");
    // Halol nazorat (B91): javoblar ochildi
    expect(emojiFor("ASSIGNMENT_REVEALED")).toBe("🔓");
  });

  it("belgi: 99 dan ko'p — 99+", () => {
    expect(badgeLabel(3)).toBe("3");
    expect(badgeLabel(99)).toBe("99");
    expect(badgeLabel(100)).toBe("99+");
  });
});
