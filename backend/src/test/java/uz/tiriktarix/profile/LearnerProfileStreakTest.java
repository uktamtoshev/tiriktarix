package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import uz.tiriktarix.profile.LearnerProfile.TouchResult;

/** Seriya, qalqon va bosqichlar (B05): {@link LearnerProfile#touch} sof mantiqi. */
class LearnerProfileStreakTest {

    private static final LocalDate D0 = LocalDate.of(2026, 11, 2);

    private final LearnerProfile p = new LearnerProfile("bola-1");

    /** {@code days} kun ketma-ket faol (D0 dan boshlab); oxirgi faol kun qaytariladi. */
    private LocalDate streakOf(int days) {
        LocalDate day = D0;
        for (int i = 0; i < days; i++) {
            day = D0.plusDays(i);
            p.touch(day);
        }
        return day;
    }

    @Test
    void firstTouchStartsStreakAtOne() {
        TouchResult r = p.touch(D0);
        assertTrue(r.newDay());
        assertEquals(1, p.getStreakDays());
        assertEquals(1, p.getBestStreak());
    }

    @Test
    void sameDayChangesNothing() {
        p.touch(D0);
        TouchResult r = p.touch(D0);
        assertFalse(r.newDay());
        assertFalse(r.shieldUsed());
        assertEquals(0, r.milestone());
        assertEquals(1, p.getStreakDays());
    }

    @Test
    void nextDayAddsOne() {
        p.touch(D0);
        p.touch(D0.plusDays(1));
        assertEquals(2, p.getStreakDays());
    }

    @Test
    void oneMissedDayWithShieldKeepsStreak() {
        LocalDate last = streakOf(2);
        assertTrue(p.grantShield());
        TouchResult r = p.touch(last.plusDays(2));
        assertTrue(r.shieldUsed());
        assertTrue(r.newDay());
        assertEquals(3, p.getStreakDays());
        assertEquals(0, p.getStreakShields());
        assertEquals(last.plusDays(2), p.getShieldUsedOn());
        assertTrue(p.shieldUsedToday(last.plusDays(2)));
        assertFalse(p.shieldUsedToday(last.plusDays(3)));
    }

    @Test
    void oneMissedDayWithoutShieldResetsStreak() {
        LocalDate last = streakOf(4);
        TouchResult r = p.touch(last.plusDays(2));
        assertFalse(r.shieldUsed());
        assertEquals(1, p.getStreakDays());
        assertEquals(0, p.getStreakShields());
        assertEquals(4, p.getBestStreak(), "eng uzun seriya kamaymaydi");
    }

    @Test
    void twoMissedDaysResetEvenWithShield() {
        LocalDate last = streakOf(3);
        p.grantShield();
        TouchResult r = p.touch(last.plusDays(3));
        assertFalse(r.shieldUsed());
        assertEquals(1, p.getStreakDays());
        assertEquals(1, p.getStreakShields(), "qalqon sarflanmaydi");
    }

    @Test
    void shieldEarnedOnceEverySevenDays() {
        streakOf(6);
        assertEquals(0, p.getStreakShields());
        TouchResult r = p.touch(D0.plusDays(6));
        assertTrue(r.shieldEarned());
        assertEquals(1, p.getStreakShields());
        // Shu kunning takror touch'i qalqonni ikki marta bermaydi
        assertFalse(p.touch(D0.plusDays(6)).shieldEarned());
        assertEquals(1, p.getStreakShields());
        assertFalse(p.touch(D0.plusDays(7)).shieldEarned());
    }

    @Test
    void shieldsCappedAtTwo() {
        streakOf(14);
        assertEquals(2, p.getStreakShields());
        assertFalse(p.grantShield());
        // 21-kun: uchinchi qalqon berilmaydi
        for (int i = 14; i < 21; i++) {
            p.touch(D0.plusDays(i));
        }
        assertEquals(21, p.getStreakDays());
        assertEquals(2, LearnerProfile.MAX_SHIELDS);
        assertEquals(2, p.getStreakShields());
    }

    @Test
    void shieldIsEarnedAgainAfterStreakBreaks() {
        LocalDate last = streakOf(7);
        assertEquals(1, p.getStreakShields());
        // Qalqonni ishlatib, so'ng uzilish: yangi seriya yana 7 kunda qalqon beradi
        p.touch(last.plusDays(2));
        assertEquals(0, p.getStreakShields());
        LocalDate gap = last.plusDays(10);
        p.touch(gap);
        assertEquals(1, p.getStreakDays());
        for (int i = 1; i <= 6; i++) {
            p.touch(gap.plusDays(i));
        }
        assertEquals(7, p.getStreakDays());
        assertEquals(1, p.getStreakShields());
    }

    @Test
    void milestonesAreReportedOnceAndPendingUntilSeen() {
        int[] expected = LearnerProfile.MILESTONES;
        assertEquals(5, expected.length);
        streakOf(2);
        assertEquals(0, p.pendingMilestone());
        TouchResult third = p.touch(D0.plusDays(2));
        assertEquals(3, third.milestone());
        assertEquals(3, p.pendingMilestone());
        p.markMilestoneSeen(3);
        assertEquals(0, p.pendingMilestone());
        assertEquals(3, p.getMilestoneSeen());
        // Ko'rilgan bosqich qayta chiqmaydi
        assertEquals(0, p.touch(D0.plusDays(3)).milestone());
    }

    @Test
    void touchMilestoneNotRepeatedAfterSeen() {
        streakOf(6);
        p.markMilestoneSeen(7);
        assertEquals(0, p.touch(D0.plusDays(6)).milestone());
        assertEquals(0, p.pendingMilestone());
    }

    @Test
    void pendingMilestoneIsHighestUnseenNotAboveStreak() {
        streakOf(14);
        assertEquals(14, p.pendingMilestone());
        p.markMilestoneSeen(7);
        assertEquals(14, p.pendingMilestone());
        p.markMilestoneSeen(14);
        assertEquals(0, p.pendingMilestone());
        p.markMilestoneSeen(3);
        assertEquals(14, p.getMilestoneSeen(), "ko'rilgan bosqich kamaymaydi");
    }

    @Test
    void milestoneHundredAndThirtyAreDetected() {
        LearnerProfile q = new LearnerProfile("bola-2");
        int found = 0;
        for (int i = 0; i < 100; i++) {
            int m = q.touch(D0.plusDays(i)).milestone();
            if (m > 0) {
                found++;
            }
        }
        assertEquals(5, found, "3, 7, 14, 30 va 100");
    }
}
