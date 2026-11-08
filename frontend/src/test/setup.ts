import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { invalidate } from "@/lib/cache";

// Umumiy SWR-kesh (lib/cache.ts) testlar orasida o'tib ketmasin:
// bir testning davr/ajdod/profil javobi keyingisiga «yangi» bo'lib ko'rinmasin.
afterEach(() => {
  invalidate("");
});
