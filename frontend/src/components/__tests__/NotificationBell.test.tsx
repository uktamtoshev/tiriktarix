import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import NotificationBell from "../NotificationBell";
import { Lang, useLang } from "@/lib/lang";
import { TEACHER_TOKEN_KEY, type NotificationFeed } from "@/lib/api";

/**
 * Qo'ng'iroqcha (B29): son /count dan, faqat ochiq varaqda va 2 daqiqada bir marta;
 * ochilganda ro'yxat yuklanadi va hammasi «o'qildi» deb belgilanadi.
 */
const FEED: NotificationFeed = {
  unread: 3,
  items: [
    {
      id: 3,
      kind: "ASSIGNMENT_NEW",
      titleUz: "Yangi topshiriq: Amir Temur",
      titleRu: "Новое задание: Амир Темур",
      bodyUz: null,
      bodyRu: null,
      link: "/vazifalar",
      createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      read: false,
    },
    {
      id: 2,
      kind: "ACHIEVEMENT",
      titleUz: "Yutuq: Birinchi qadam",
      titleRu: null,
      bodyUz: null,
      bodyRu: null,
      link: "/profil",
      createdAt: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      read: false,
    },
    {
      id: 1,
      kind: "WEEK_SUMMARY",
      titleUz: "Hafta yakuni: +40 XP, 3 test",
      titleRu: "Итоги недели: +40 XP, 3 теста",
      bodyUz: null,
      bodyRu: null,
      link: null,
      createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      read: true,
    },
  ],
};

let visibility: "visible" | "hidden" = "visible";
let unreadOnServer = 3;
const fetchMock = vi.fn();

function reply(body: unknown, status = 200) {
  return Promise.resolve({
    ok: status < 400,
    status,
    text: () => Promise.resolve(body === undefined ? "" : JSON.stringify(body)),
    json: () => Promise.resolve(body),
  });
}

/** Chaqiruvlar: URL oxiri bo'yicha. */
function calls(match: string) {
  return fetchMock.mock.calls.filter(([url]) => String(url).includes(match));
}

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  visibility = "visible";
  unreadOnServer = 3;
  fetchMock.mockReset();
  fetchMock.mockImplementation((url: string) => {
    if (String(url).includes("/seen")) {
      unreadOnServer = 0;
      return reply(undefined, 204);
    }
    if (String(url).includes("/count")) return reply({ unread: unreadOnServer });
    return reply(FEED);
  });
  vi.stubGlobal("fetch", fetchMock);
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  localStorage.clear();
  switchLang("uz");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("NotificationBell", () => {
  it("mount da /count so'raladi va belgi «3» ko'rinadi", async () => {
    render(<NotificationBell mode="pupil" />);

    expect(await screen.findByText("3")).toBeInTheDocument();
    expect(calls("/api/me/notifications/count")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Bildirishnomalar — 3 ta yangi" })).toBeInTheDocument();
  });

  it("bosilganda ro'yxat yuklanadi, POST /seen ketadi va belgi yo'qoladi", async () => {
    render(<NotificationBell mode="pupil" />);
    await screen.findByText("3");

    fireEvent.click(screen.getByRole("button", { name: /Bildirishnomalar/ }));

    expect(await screen.findByText("Yangi topshiriq: Amir Temur")).toBeInTheDocument();
    // ruscha sarlavha yo'q — o'zbekchasi; vaqt matni ham bor
    expect(screen.getByText("Yutuq: Birinchi qadam")).toBeInTheDocument();
    expect(screen.getByText("5 daqiqa oldin")).toBeInTheDocument();
    expect(screen.getByText("kecha")).toBeInTheDocument();

    await waitFor(() => expect(calls("/seen")).toHaveLength(1));
    const [, init] = calls("/seen")[0];
    expect((init as RequestInit).method).toBe("POST");
    await waitFor(() => expect(screen.queryByTestId("bell-badge")).not.toBeInTheDocument());

    // yangilari ajratilgan, o'qilgani — yo'q
    const rows = screen.getAllByTestId("bell-item");
    expect(rows.map((r) => r.getAttribute("data-fresh"))).toEqual(["1", "1", "0"]);
    // havola bor qatorlar link, yo'qi — oddiy qator
    expect(screen.getByRole("link", { name: /Yangi topshiriq/ })).toHaveAttribute("href", "/vazifalar");
    expect(screen.queryByRole("link", { name: /Hafta yakuni/ })).not.toBeInTheDocument();
  });

  it("ruscha tilda ruscha matn va bo'sh holat", async () => {
    switchLang("ru");
    render(<NotificationBell mode="pupil" />);
    await screen.findByText("3");

    fireEvent.click(screen.getByRole("button", { name: /Уведомления/ }));
    expect(await screen.findByText("Новое задание: Амир Темур")).toBeInTheDocument();
    expect(screen.getByText("5 минут назад")).toBeInTheDocument();
    expect(screen.getByText("вчера")).toBeInTheDocument();
  });

  it("ro'yxat bo'sh bo'lsa — «Hali xabar yo'q»", async () => {
    unreadOnServer = 0;
    fetchMock.mockImplementation((url: string) =>
      String(url).includes("/count") ? reply({ unread: 0 }) : reply({ unread: 0, items: [] }),
    );
    render(<NotificationBell mode="pupil" />);
    await waitFor(() => expect(calls("/count")).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Bildirishnomalar" }));

    expect(await screen.findByText("Hali xabar yo'q")).toBeInTheDocument();
    expect(calls("/seen")).toHaveLength(0);
  });

  it("Escape ro'yxatni yopadi", async () => {
    render(<NotificationBell mode="pupil" />);
    await screen.findByText("3");
    fireEvent.click(screen.getByRole("button", { name: /Bildirishnomalar/ }));
    await screen.findByText("Yangi topshiriq: Amir Temur");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(screen.queryByText("Yangi topshiriq: Amir Temur")).not.toBeInTheDocument());
  });

  it("«Hammasini o'qildi» tugmasi yangilar ajratilishini o'chiradi", async () => {
    render(<NotificationBell mode="pupil" />);
    await screen.findByText("3");
    fireEvent.click(screen.getByRole("button", { name: /Bildirishnomalar/ }));
    await screen.findByText("Yangi topshiriq: Amir Temur");

    fireEvent.click(screen.getByRole("button", { name: "Hammasini o'qildi deb belgilash" }));

    expect(screen.getAllByTestId("bell-item").every((r) => r.getAttribute("data-fresh") === "0")).toBe(true);
  });
});

describe("NotificationBell — o'qituvchi rejimi", () => {
  it("panel tokeni bilan so'raydi va ro'yxat shu mijozdan keladi", async () => {
    localStorage.setItem(TEACHER_TOKEN_KEY, "teacher-token");
    render(<NotificationBell mode="teacher" />);

    expect(await screen.findByText("3")).toBeInTheDocument();
    const [, init] = calls("/count")[0];
    expect((init as RequestInit).headers).toMatchObject({ Authorization: "Bearer teacher-token" });

    fireEvent.click(screen.getByRole("button", { name: /Bildirishnomalar/ }));
    expect(await screen.findByText("Yangi topshiriq: Amir Temur")).toBeInTheDocument();
    await waitFor(() => expect(calls("/seen")).toHaveLength(1));
  });
});

describe("NotificationBell — so'rov vaqti", () => {
  it("ochiq varaqda har 120 soniyada /count so'raladi", async () => {
    vi.useFakeTimers();
    render(<NotificationBell mode="pupil" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(calls("/count")).toHaveLength(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(119_000 - 5_000);
    });
    expect(calls("/count")).toHaveLength(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(calls("/count")).toHaveLength(2);
  });

  it("yashirin varaqda hech narsa so'ralmaydi, qaytganda darrov so'raladi", async () => {
    vi.useFakeTimers();
    visibility = "hidden";
    render(<NotificationBell mode="pupil" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10 * 60_000);
    });
    expect(fetchMock).not.toHaveBeenCalled();

    visibility = "visible";
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(calls("/count")).toHaveLength(1);
  });

  it("varaq qaytganda, lekin 2 daqiqa o'tmagan bo'lsa — qayta so'ralmaydi", async () => {
    vi.useFakeTimers();
    render(<NotificationBell mode="pupil" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(calls("/count")).toHaveLength(1);

    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(calls("/count")).toHaveLength(1);
  });
});
