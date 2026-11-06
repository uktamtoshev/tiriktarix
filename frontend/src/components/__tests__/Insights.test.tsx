import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import Insights from "../teacher/Insights";
import { Lang, useLang } from "@/lib/lang";
import type { AssignmentSummary, ClassSummary, TeacherOverview } from "@/lib/teacher";

/**
 * «Diqqat talab» kartasi (B55): bo'sh holat, havola-qatorlar, «Yangilash»,
 * «o'tgan tashrifdan» banneri.
 */
const NOW = new Date(2026, 10, 6, 14, 5);

const cls = (over: Partial<ClassSummary> = {}): ClassSummary => ({
  id: 1, code: "ABC123", nameUz: "7-A", schoolUz: null, pupils: 10, activeWeek: 10,
  quizzesWeek: 0, chatsWeek: 0, xpWeek: 0, avgScorePct: 70, ...over,
});

const overview = (over: Partial<TeacherOverview> = {}): TeacherOverview => ({
  classes: 1, pupils: 10, activeWeek: 10, idleWeek: 0, quizzesWeek: 0, chatsWeek: 0, xpWeek: 0, avgScorePct: 70,
  quizzesTotal: 0, chatsTotal: 0, perClass: [cls()], weeks: [], topics: [], topWeek: [], topAll: [], heroes: [],
  ...over,
});

const asg: AssignmentSummary = {
  id: 5, classroomId: 1, titleUz: "Temuriylar testi", titleRu: "Тест по Тимуридам",
  dueAt: new Date(NOW.getTime() + 5 * 3_600_000).toISOString(), done: 18, total: 33,
};

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

const base = { loadedAt: NOW, onRefresh: () => {}, refreshing: false };

describe("Insights", () => {
  beforeEach(() => {
    window.localStorage.clear();
    switchLang("uz");
  });

  it("hech narsa yo'q — «Hammasi joyida»", () => {
    render(<Insights overview={overview()} assignments={[]} {...base} />);
    expect(screen.getByText(/Hammasi joyida/)).toBeTruthy();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("qatorlar — havola; vaqt «Yangilangan: 14:05»", () => {
    render(<Insights overview={overview({ idleWeek: 3, perClass: [cls({ id: 4, activeWeek: 7 })] })} assignments={[asg]} {...base} />);
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/oqituvchi/sinf/1#topshiriqlar", "/oqituvchi/sinf/4#oquvchilar"]);
    expect(links[0].textContent).toContain("18/33");
    expect(screen.getByText("Yangilangan: 14:05")).toBeTruthy();
  });

  it("ruscha matnlar", () => {
    switchLang("ru");
    render(<Insights overview={overview()} assignments={[asg]} {...base} />);
    expect(screen.getByText(/Срок задания сегодня: 18\/33/)).toBeTruthy();
    expect(screen.getByText("Обновлено: 14:05")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Обновить" })).toBeTruthy();
  });

  it("«Yangilash» onRefresh ni chaqiradi; yangilanayotganda o'chiq", () => {
    const onRefresh = vi.fn();
    const { rerender } = render(<Insights overview={overview()} assignments={[]} {...base} onRefresh={onRefresh} />);
    fireEvent.click(screen.getByRole("button", { name: "Yangilash" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    rerender(<Insights overview={overview()} assignments={[]} {...base} onRefresh={onRefresh} refreshing />);
    expect((screen.getByRole("button", { name: /Yangilanmoqda/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("baner: +N test, +M suhbat, K bola to'xtadi; «Yopish»", () => {
    const onDismissSince = vi.fn();
    const since = { quizzes: 12, chats: 7, stopped: 3, at: new Date(2026, 10, 1, 9).toISOString() };
    render(<Insights overview={overview()} assignments={[]} {...base} since={since} onDismissSince={onDismissSince} />);
    const banner = screen.getByText(/O'tgan tashrifdan/);
    expect(banner.textContent).toContain("+12 test");
    expect(banner.textContent).toContain("+7 suhbat");
    expect(banner.textContent).toContain("3 bola to'xtadi");
    fireEvent.click(screen.getByRole("button", { name: "Yopish" }));
    expect(onDismissSince).toHaveBeenCalledTimes(1);
  });

  it("baner: to'xtaganlar 0 bo'lsa — shu qism yo'q", () => {
    const since = { quizzes: 1, chats: 0, stopped: 0, at: new Date(2026, 10, 1, 9).toISOString() };
    render(<Insights overview={overview()} assignments={[]} {...base} since={since} />);
    expect(screen.getByText(/O'tgan tashrifdan/).textContent).not.toContain("to'xtadi");
  });
});
