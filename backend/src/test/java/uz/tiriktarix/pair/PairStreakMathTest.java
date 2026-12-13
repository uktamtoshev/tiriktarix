package uz.tiriktarix.pair;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** Umumiy olov hisobi: ketma-ket kunlar, xavf, eng uzun seriya, 7 kunlik qator. */
class PairStreakMathTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);
    private static final LocalDate LONG_AGO = TODAY.minusDays(100);

    /** Bugundan {@code ago} kun oldingi kunlar to'plami. */
    private static Set<LocalDate> days(int... ago) {
        Set<LocalDate> s = new HashSet<>();
        for (int a : ago) {
            s.add(TODAY.minusDays(a));
        }
        return s;
    }

    @Test
    void bothActiveTodayAndFourDaysBefore() {
        PairStreakMath.Result r = PairStreakMath.compute(days(0, 1, 2, 3, 4), days(0, 1, 2, 3, 4), LONG_AGO, TODAY);
        assertEquals(5, r.current());
        assertFalse(r.atRisk());
        assertEquals(5, r.best());
    }

    @Test
    void onlyOneActiveTodayKeepsYesterdaysStreakAtRisk() {
        PairStreakMath.Result r = PairStreakMath.compute(days(0, 1, 2, 3), days(1, 2, 3), LONG_AGO, TODAY);
        assertEquals(3, r.current());
        assertTrue(r.atRisk());
    }

    @Test
    void missByOnePartnerBreaksStreak() {
        // Kecha ikkalasi, o'tgan kun faqat biri — olov kechadan boshlanadi
        PairStreakMath.Result r = PairStreakMath.compute(days(0, 1, 2, 3), days(0, 1, 3), LONG_AGO, TODAY);
        assertEquals(2, r.current());
        assertFalse(r.atRisk());
    }

    @Test
    void missedYesterdayAndTodayMeansZero() {
        PairStreakMath.Result r = PairStreakMath.compute(days(2, 3, 4), days(2, 3, 4), LONG_AGO, TODAY);
        assertEquals(0, r.current());
        assertFalse(r.atRisk());
        assertEquals(3, r.best());
    }

    @Test
    void daysBeforeSinceAreIgnored() {
        PairStreakMath.Result r = PairStreakMath.compute(days(0, 1, 2, 3, 4, 5), days(0, 1, 2, 3, 4, 5),
                TODAY.minusDays(2), TODAY);
        assertEquals(3, r.current());
        assertEquals(3, r.best());
    }

    @Test
    void bestFindsLongestPastRun() {
        Set<LocalDate> both = days(0, 1, 10, 11, 12, 13, 14, 15, 30);
        PairStreakMath.Result r = PairStreakMath.compute(both, both, LONG_AGO, TODAY);
        assertEquals(2, r.current());
        assertEquals(6, r.best());
        assertTrue(r.best() >= r.current());
    }

    @Test
    void weekHasSevenValuesEndingToday() {
        PairStreakMath.Result r = PairStreakMath.compute(days(0, 2, 6, 7), days(0, 2, 5, 6, 7), LONG_AGO, TODAY);
        assertEquals(List.of(true, false, false, false, true, false, true), r.week());
        assertEquals(7, r.week().size());
    }

    @Test
    void futureDaysAreIgnored() {
        Set<LocalDate> a = days(0);
        a.add(TODAY.plusDays(1));
        PairStreakMath.Result r = PairStreakMath.compute(a, a, LONG_AGO, TODAY);
        assertEquals(1, r.current());
        assertEquals(1, r.best());
    }

    @Test
    void emptySetsGiveZeros() {
        PairStreakMath.Result r = PairStreakMath.compute(Set.of(), Set.of(), TODAY, TODAY);
        assertEquals(0, r.current());
        assertEquals(0, r.best());
        assertFalse(r.atRisk());
        assertEquals(7, r.week().size());
        assertTrue(r.week().stream().noneMatch(Boolean::booleanValue));
    }
}
