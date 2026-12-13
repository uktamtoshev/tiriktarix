package uz.tiriktarix.pair;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/**
 * Umumiy olov hisobi (B89) — sof funksiyalar, Spring siz.
 *
 * <p>Olov — ikkala bola ham faol bo'lgan ketma-ket Toshkent kunlari soni (qabul qilingan
 * kundan boshlab). Bugun hali ikkalasi belgilanmagan, lekin kecha ikkalasi faol bo'lgan
 * bo'lsa — olov kechagi qiymatini saqlaydi va «xavf ostida» ({@code atRisk}) bo'ladi.
 */
public final class PairStreakMath {

    /** Juda eski juftliklar uchun tanlov chegarasi (kun). */
    public static final int LOOKBACK_DAYS = 400;

    /**
     * @param current joriy olov (kun)
     * @param best    eng uzun olov (kun), har doim {@code >= current}
     * @param atRisk  bugun hali ikkalasi faol emas, kechagi olov so'nishi mumkin
     * @param week    7 qiymat (bugun-6 … bugun): ikkalasi ham faol bo'lgan kunlar
     */
    public record Result(int current, int best, boolean atRisk, List<Boolean> week) {
    }

    private PairStreakMath() {
    }

    public static Result compute(Set<LocalDate> a, Set<LocalDate> b, LocalDate since, LocalDate today) {
        Set<LocalDate> both = new HashSet<>();
        if (a != null && b != null) {
            for (LocalDate d : a) {
                if (d == null || !b.contains(d)) continue;
                if ((since == null || !d.isBefore(since)) && !d.isAfter(today)) {
                    both.add(d);
                }
            }
        }

        int current = 0;
        boolean atRisk = false;
        if (both.contains(today)) {
            current = runBack(both, today);
        } else if (both.contains(today.minusDays(1))) {
            current = runBack(both, today.minusDays(1));
            atRisk = current > 0;
        }

        int best = 0;
        int run = 0;
        LocalDate prev = null;
        for (LocalDate d : new TreeSet<>(both)) {
            run = prev != null && prev.plusDays(1).equals(d) ? run + 1 : 1;
            best = Math.max(best, run);
            prev = d;
        }
        best = Math.max(best, current);

        List<Boolean> week = new ArrayList<>(7);
        for (int i = 6; i >= 0; i--) {
            week.add(both.contains(today.minusDays(i)));
        }
        return new Result(current, best, atRisk, List.copyOf(week));
    }

    /** {@code from} kunidan orqaga ketma-ket nechta kun to'plamda bor. */
    private static int runBack(Set<LocalDate> days, LocalDate from) {
        int n = 0;
        LocalDate d = from;
        while (days.contains(d)) {
            n++;
            d = d.minusDays(1);
        }
        return n;
    }
}
