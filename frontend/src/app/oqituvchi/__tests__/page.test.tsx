import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import OqituvchiBoshPage from "../page";
import { VISIT_KEY } from "@/lib/insights";

/**
 * Panel bosh sahifasi (B55): har 5 daqiqada avto-yangilash faqat tab ko'rinib
 * turganda; «Yangilash» tugmasi; topshiriqlar xato bersa ham sahifa ishlaydi;
 * tashrif metkasi sahifadan chiqqandagina yoziladi.
 */
const apiMock = vi.fn();
const assignmentsMock = vi.fn();

vi.mock("@/lib/teacher", async () => {
  const actual = await vi.importActual<typeof import("@/lib/teacher")>("@/lib/teacher");
  return { ...actual, teacherApi: (...a: unknown[]) => apiMock(...a), fetchOpenAssignments: (...a: unknown[]) => assignmentsMock(...a) };
});
vi.mock("@/components/teacher/FirstLessonChecklist", () => ({ default: () => null }));
vi.mock("@/components/teacher/ClassInvite", () => ({ default: () => null }));

const CLASSES = [{ id: 1, code: "ABC123", nameUz: "7-A", schoolUz: null, pupils: 10, activeWeek: 4 }];
const OVERVIEW = {
  classes: 1, pupils: 10, activeWeek: 4, idleWeek: 6, quizzesWeek: 0, chatsWeek: 0, xpWeek: 0, avgScorePct: 70,
  quizzesTotal: 30, chatsTotal: 20,
  perClass: [{ id: 1, code: "ABC123", nameUz: "7-A", schoolUz: null, pupils: 10, activeWeek: 4, quizzesWeek: 0, chatsWeek: 0, xpWeek: 0, avgScorePct: 70 }],
  weeks: [], topics: [], topWeek: [], topAll: [], heroes: [],
};

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
}

const overviewCalls = () => apiMock.mock.calls.filter((c) => c[0] === "/api/teacher/overview").length;

async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe("Panel bosh sahifasi: Diqqat talab", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    setVisibility("visible");
    apiMock.mockReset();
    assignmentsMock.mockReset();
    apiMock.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/teacher/overview" ? OVERVIEW : CLASSES),
    );
    assignmentsMock.mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    setVisibility("visible");
  });

  it("birinchi yuklash: karta va kirmaganlar havolasi", async () => {
    render(<OqituvchiBoshPage />);
    await flush();
    expect(screen.getByText("Diqqat talab")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /6 o'quvchi 7 kun kirmadi/ })).toHaveAttribute("href", "/oqituvchi/sinf/1#oquvchilar");
  });

  it("tab ko'rinib turganda 5 daqiqadan keyin qayta yuklaydi, yashirin bo'lsa — yo'q", async () => {
    render(<OqituvchiBoshPage />);
    await flush();
    expect(overviewCalls()).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300_000);
    });
    expect(overviewCalls()).toBe(2);

    setVisibility("hidden");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600_000);
    });
    expect(overviewCalls()).toBe(2);
  });

  it("«Yangilash» darrov qayta yuklaydi", async () => {
    render(<OqituvchiBoshPage />);
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "Yangilash" }));
    await flush();
    expect(overviewCalls()).toBe(2);
  });

  it("topshiriqlar yiqilsa ham karta chiqadi", async () => {
    assignmentsMock.mockRejectedValue(new Error("404"));
    render(<OqituvchiBoshPage />);
    await flush();
    expect(screen.getByText("Diqqat talab")).toBeInTheDocument();
    expect(screen.queryByText("404")).toBeNull();
  });

  it("umumiy ko'rsatkichlar yiqilsa — sinflar ko'rinadi, karta yo'q", async () => {
    apiMock.mockImplementation((path: string) =>
      path === "/api/teacher/overview" ? Promise.reject(new Error("500")) : Promise.resolve(CLASSES),
    );
    render(<OqituvchiBoshPage />);
    await flush();
    expect(screen.queryByText("Diqqat talab")).toBeNull();
    expect(screen.getByText("7-A")).toBeInTheDocument();
  });

  it("baner: eski metka bor; metka avto-yangilashda emas, chiqqanda yoziladi", async () => {
    const old = { at: new Date(Date.now() - 5 * 3_600_000).toISOString(), quizzesTotal: 20, chatsTotal: 15, activeWeek: 9 };
    window.localStorage.setItem(VISIT_KEY, JSON.stringify(old));
    const { unmount } = render(<OqituvchiBoshPage />);
    await flush();
    const banner = screen.getByText(/O'tgan tashrifdan/);
    expect(banner.textContent).toContain("+10 test");
    expect(banner.textContent).toContain("+5 suhbat");
    expect(banner.textContent).toContain("5 bola to'xtadi");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300_000);
    });
    expect(JSON.parse(window.localStorage.getItem(VISIT_KEY) ?? "{}")).toEqual(old);
    expect(screen.getByText(/O'tgan tashrifdan/)).toBeInTheDocument();

    unmount();
    expect(JSON.parse(window.localStorage.getItem(VISIT_KEY) ?? "{}")).toMatchObject({ quizzesTotal: 30, chatsTotal: 20, activeWeek: 4 });
  });
});
