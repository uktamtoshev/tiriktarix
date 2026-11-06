import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import AssignmentCard from "../AssignmentCard";
import { Lang, useLang } from "@/lib/lang";
import type { MyAssignment } from "@/lib/api";

/**
 * «Ustoz topshirig'i» kartasi: mehmonga, sinfsiz va topshiriqsiz bolaga
 * ko'rinmaydi; topshiriq bo'lsa muddat va «Boshlash» havolasi chiqadi,
 * muddati o'tgan bajarilmagani birinchi turadi.
 */
const tokenMock = vi.fn<() => string | null>(() => null);
const fetchMock = vi.fn<() => Promise<MyAssignment[]>>();

vi.mock("@/lib/api", () => ({
  getToken: () => tokenMock(),
  fetchMyAssignments: () => fetchMock(),
}));

/** Bugundan `n` kun keyingi kun oxiri (mahalliy vaqt). */
const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
};

const base: MyAssignment = {
  id: 1, kind: "QUIZ_ERA", scope: "era:temuriylar", titleUz: "Temuriylar davri", titleRu: "Эпоха Тимуридов",
  dueAt: inDays(2), minScore: 80, bonusXp: 20, status: "NOT_STARTED", bestScorePct: null,
  completedAt: null, late: false, href: "/testlar?era=temuriylar",
};

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

describe("AssignmentCard", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    tokenMock.mockReturnValue(null);
    fetchMock.mockReset();
    fetchMock.mockResolvedValue([]);
  });

  it("token bo'lmasa — bo'sh va so'rov yuborilmaydi", () => {
    const { container } = render(<AssignmentCard />);
    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("token bor, topshiriq yo'q — bo'sh", async () => {
    tokenMock.mockReturnValue("jwt");
    const { container } = render(<AssignmentCard />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("sinfsiz bola (so'rov xato) — bo'sh, xatosiz", async () => {
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockRejectedValue(Object.assign(new Error("x"), { status: 404 }));
    const { container } = render(<AssignmentCard />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("topshiriq: muddat qatori va «Boshlash» havolasi sinovga olib boradi", async () => {
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([base]);
    render(<AssignmentCard />);

    expect(await screen.findByText("Temuriylar davri — 2 kun qoldi")).toBeInTheDocument();
    expect(screen.getByText("Ustoz topshirig'i")).toBeInTheDocument();
    expect(screen.getByText("Kamida 80% kerak")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Boshlash/ })).toHaveAttribute("href", "/testlar?era=temuriylar");
  });

  it("muddati o'tgan bajarilmagan topshiriq birinchi turadi", async () => {
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([
      { ...base, id: 1, titleUz: "Kelgusi", dueAt: inDays(3) },
      { ...base, id: 2, titleUz: "Kechikkan", dueAt: inDays(-1) },
    ]);
    render(<AssignmentCard />);

    const items = await screen.findAllByRole("listitem");
    expect(within(items[0]).getByText("Kechikkan — Muddat o'tdi (1 kun)")).toBeInTheDocument();
    expect(within(items[1]).getByText("Kelgusi — 3 kun qoldi")).toBeInTheDocument();
  });

  it("bugun oxirgi kun", async () => {
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([{ ...base, dueAt: inDays(0) }]);
    render(<AssignmentCard />);
    expect(await screen.findByText("Temuriylar davri — Bugun oxirgi kun")).toBeInTheDocument();
  });

  it("bajarilgan: bonus belgisi, havola yo'q; kech bo'lsa yarmi", async () => {
    tokenMock.mockReturnValue("jwt");
    const done = { ...base, status: "DONE_THRESHOLD" as const, completedAt: new Date().toISOString(), bestScorePct: 90 };
    fetchMock.mockResolvedValue([done, { ...done, id: 2, late: true, titleUz: "Ikkinchi" }]);
    render(<AssignmentCard />);

    expect(await screen.findByText("Bajarildi ✓ +20 XP")).toBeInTheDocument();
    expect(screen.getByText("Bajarildi (kech) +10 XP")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("natija chegaradan past: foiz va «Qayta urinish»", async () => {
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([{ ...base, status: "DONE", bestScorePct: 60 }]);
    render(<AssignmentCard />);

    expect(await screen.findByText("Natija pastroq: 60%")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Qayta urinish/ })).toHaveAttribute("href", "/testlar?era=temuriylar");
  });

  it("ruscha tilda ruscha sarlavha va matnlar", async () => {
    switchLang("ru");
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([base]);
    render(<AssignmentCard />);

    expect(await screen.findByText("Эпоха Тимуридов — осталось 2 дня")).toBeInTheDocument();
    expect(screen.getByText("Задание учителя")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Начать/ })).toBeInTheDocument();
  });

  it("ruscha sarlavha yo'q bo'lsa — o'qituvchining o'zbekcha so'zi", async () => {
    switchLang("ru");
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([{ ...base, titleRu: null, titleUz: "Uyga vazifa" }]);
    render(<AssignmentCard />);
    expect(await screen.findByText(/Uyga vazifa — осталось 2 дня/)).toBeInTheDocument();
  });

  it("compact — bosh sahifada ko'pi bilan 2 qator", async () => {
    tokenMock.mockReturnValue("jwt");
    fetchMock.mockResolvedValue([1, 2, 3].map((i) => ({ ...base, id: i, titleUz: `T${i}`, dueAt: inDays(i) })));
    render(<AssignmentCard compact />);
    expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  });
});
