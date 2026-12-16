import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import DailyQuests from "../DailyQuests";
import { Lang, useLang } from "@/lib/lang";
import { resetTodoCache, type ChestResult, type DailyState } from "@/lib/api";

/**
 * «Bugun» bloki: server holatidan uchta qator chiziladi, sandiq faqat hammasi
 * bajarilganda ochiladi, ochilgach XP voqeasi yuboriladi; XP siz mehmonga
 * blok yo'q.
 */
// «Juft seriya» qatori (B89) — o'z testlari bor; bu yerdagi fetch moki yangi yo'lni bilmaydi
/* Oltin uchqunlar (lib/sparks) — jsdom da kanvas yo'q, bezakni o'chiramiz */
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: () => false, fireSparksBurst: () => false }));
vi.mock("@/components/PairStreak", () => ({ default: () => null, PairStreakLine: () => null }));

const TOKEN_KEY = "tirik-tarix-token";

const STATE: DailyState = {
  day: "2026-11-06",
  quests: [
    { kind: "QUIZ", target: 1, progress: 0, done: false, href: "/testlar" },
    { kind: "CHAT", target: 2, progress: 1, done: false, href: "/qahramonlar" },
    { kind: "RIDDLE", target: 1, progress: 1, done: true, href: "/#topishmoq" },
  ],
  allDone: false,
  chestOpened: false,
  chestXp: 20,
  streakDays: 4,
  activeToday: true,
};

const ALL_DONE: DailyState = {
  ...STATE,
  quests: STATE.quests.map((q) => ({ ...q, progress: q.target, done: true })),
  allDone: true,
};

const CHEST: ChestResult = {
  opened: true,
  alreadyOpened: false,
  xpEarned: 20,
  totalXp: 812,
  streakDays: 4,
  newlyUnlocked: [],
};

let daily: DailyState = STATE;
/** GET /api/classroom/todo javobi (B28). */
let todo: unknown = { assigned: [], overdue: [], done: [], riddle: null, streak: { days: 0, activeToday: false, atRisk: false }, now: "" };
let guestXp = 0;
const calls: { url: string; method: string }[] = [];

function jsonResponse(body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
}

beforeEach(() => {
  localStorage.clear();
  resetTodoCache();
  daily = STATE;
  todo = { assigned: [], overdue: [], done: [], riddle: null, streak: { days: 0, activeToday: false, atRisk: false }, now: "" };
  guestXp = 0;
  calls.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ url, method });
      if (url.endsWith("/daily/chest")) {
        // Server sandiqni yozdi: keyingi o'qishda chestOpened true bo'ladi
        daily = { ...daily, chestOpened: true };
        return jsonResponse(CHEST);
      }
      if (url.endsWith("/daily")) return jsonResponse(daily);
      if (url.endsWith("/classroom/todo")) return jsonResponse(todo);
      return jsonResponse({ xp: guestXp });
    }),
  );
  switchLang("uz");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/* Til ombori modul darajasida keshlanadi — setLang orqali almashtiriladi. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

function signIn() {
  localStorage.setItem(TOKEN_KEY, "jwt");
}

describe("DailyQuests", () => {
  it("XP siz mehmon — bo'sh va topshiriqlar so'ralmaydi", async () => {
    const { container } = render(<DailyQuests />);
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    expect(container).toBeEmptyDOMElement();
    expect(calls.some((c) => c.url.endsWith("/daily"))).toBe(false);
  });

  it("XP si bor mehmonga blok ko'rinadi", async () => {
    guestXp = 40;
    render(<DailyQuests />);
    expect(await screen.findByTestId("daily-quests")).toBeInTheDocument();
  });

  it("kirgan bolaga uchta qator o'zbekcha matn bilan chiziladi", async () => {
    signIn();
    render(<DailyQuests />);
    expect(await screen.findByText("1 ta sinov yech")).toBeInTheDocument();
    expect(screen.getByText("Ajdodga 2 ta savol ber")).toBeInTheDocument();
    expect(screen.getByText("Kunlik topishmoqni yech")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    // Bajarilmagan qatorda havola, bajarilganida "Bajarildi" muhri
    expect(screen.getByTestId("quest-QUIZ").querySelector("a")).toHaveAttribute("href", "/testlar");
    expect(screen.getByTestId("quest-RIDDLE")).toHaveTextContent("Bajarildi");
  });

  it("o'qituvchi topshirig'i birinchi qator bo'lib turadi va sandiq shartiga kirmaydi (B28)", async () => {
    signIn();
    todo = {
      assigned: [
        {
          id: "a5", kind: "ASSIGNMENT", titleUz: "Temuriylar davri", titleRu: "Эпоха Тимуридов",
          dueAt: "2026-11-12T13:00:00Z", link: "/testlar?era=temuriylar", status: "ASSIGNED",
          soon: true, scorePct: null, assignmentId: 5,
        },
      ],
      overdue: [], done: [], riddle: null, streak: { days: 0, activeToday: false, atRisk: false }, now: "",
    };
    render(<DailyQuests />);
    const row = await screen.findByTestId("quest-TEACHER");
    expect(row).toHaveTextContent("O'qituvchi topshirig'i: Temuriylar davri");
    expect(row.querySelector("a")).toHaveAttribute("href", "/testlar?era=temuriylar");
    // Birinchi qator — o'qituvchiniki, undan keyin serverning uchta qatori
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toBe(row);
    expect(items).toHaveLength(4);
    expect(screen.getByRole("button", { name: /Sandiq: uchalasini bajar/ })).toBeDisabled();
  });

  it("Mikro-dars qatori: oxirgi ko'rilgan davrga olib boradi, topshiriqlar soniga kirmaydi", async () => {
    signIn();
    localStorage.setItem("tirik-last-era", "temuriylar");
    render(<DailyQuests />);
    const row = await screen.findByTestId("micro-lesson-row");
    expect(row).toHaveTextContent("Mikro-dars");
    expect(row.querySelector("a")).toHaveAttribute("href", "/mikro-dars/era/temuriylar");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("ruscha tilda ruscha matn", async () => {
    switchLang("ru");
    signIn();
    render(<DailyQuests />);
    expect(await screen.findByText("Реши 1 тест")).toBeInTheDocument();
    expect(screen.getByText("Задай предку 2 вопроса")).toBeInTheDocument();
    expect(screen.getByText("Разгадай загадку дня")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Сундук: выполни все три/ })).toBeDisabled();
  });

  it("polosa kengligi progress/target ga teng", async () => {
    signIn();
    render(<DailyQuests />);
    await screen.findByTestId("daily-quests");
    expect(screen.getByTestId("quest-fill-QUIZ")).toHaveStyle({ width: "0%" });
    expect(screen.getByTestId("quest-fill-CHAT")).toHaveStyle({ width: "50%" });
    expect(screen.getByTestId("quest-fill-RIDDLE")).toHaveStyle({ width: "100%" });
  });

  it("bajarilmaguncha sandiq tugmasi o'chiq", async () => {
    signIn();
    render(<DailyQuests />);
    const button = await screen.findByRole("button", { name: /Sandiq: uchalasini bajar/ });
    expect(button).toBeDisabled();
  });

  it("sandiq: POST yuboriladi, ochilgan matn chiqadi, tirik-xp voqeasi ketadi", async () => {
    signIn();
    daily = ALL_DONE;
    const xpEvents = vi.fn();
    window.addEventListener("tirik-xp", xpEvents);
    render(<DailyQuests />);

    const button = await screen.findByRole("button", { name: /Sandiqni och/ });
    expect(button).toBeEnabled();
    fireEvent.click(button);

    expect(await screen.findByTestId("chest-opened")).toHaveTextContent("Bugungi sandiq ochildi: +20 XP");
    expect(calls.some((c) => c.method === "POST" && c.url.endsWith("/daily/chest"))).toBe(true);
    expect(xpEvents).toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Sandiq ochildi! +20 XP");
    window.removeEventListener("tirik-xp", xpEvents);
  });

  it("tirik-xp voqeasida holat qayta o'qiladi", async () => {
    signIn();
    render(<DailyQuests />);
    await screen.findByTestId("daily-quests");
    expect(screen.getByTestId("quest-fill-QUIZ")).toHaveStyle({ width: "0%" });

    daily = { ...STATE, quests: STATE.quests.map((q) => (q.kind === "QUIZ" ? { ...q, progress: 1, done: true } : q)) };
    act(() => {
      window.dispatchEvent(new Event("tirik-xp"));
    });

    await waitFor(() => expect(screen.getByTestId("quest-fill-QUIZ")).toHaveStyle({ width: "100%" }));
  });

  it("server sandiq ochilgan desa — tugma o'rniga matn", async () => {
    signIn();
    daily = { ...ALL_DONE, chestOpened: true };
    render(<DailyQuests compact />);
    expect(await screen.findByTestId("chest-opened")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
