import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { invalidate, useResource } from "../cache";

/** useResource: kalit o'zgarmasa ham, `invalidate` dan keyin qiymat qayta yuklanadi. */
beforeEach(() => {
  invalidate("");
});

describe("useResource", () => {
  it("invalidate dan keyin kalit o'zgarmasa ham qayta yuklaydi", async () => {
    let n = 0;
    const loader = vi.fn(async () => ++n);
    const { result } = renderHook(() => useResource("profile:x", loader));
    await waitFor(() => expect(result.current.data).toBe(1));

    act(() => invalidate("profile:"));

    await waitFor(() => expect(result.current.data).toBe(2));
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
