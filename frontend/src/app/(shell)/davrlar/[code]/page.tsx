import { serverEra } from "@/lib/serverApi";
import EraView from "./EraView";

/**
 * Davr sahifasi — server qismi.
 *
 * Davr matni serverda olinadi va HTML ga darhol yoziladi: telefonda LCP —
 * davr tavsifi, u endi JS yuklanishini va `/api/eras` so'rovini kutmaydi
 * (Lighthouse: LCP 6,3–6,8 s, W6 o'lchovi).
 *
 * `notFound()` ataylab chaqirilmaydi: server faqat o'zbek katalogini biladi,
 * boshqa tarixdagi davr esa klientda topiladi. Serverda topilmasa —
 * sahifa avvalgidek klientda yuklanadi.
 */
export default async function EraPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const initialEra = await serverEra(code);
  return <EraView code={code} initialEra={initialEra} />;
}
