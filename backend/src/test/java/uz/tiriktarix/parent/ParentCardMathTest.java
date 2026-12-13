package uz.tiriktarix.parent;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import uz.tiriktarix.classroom.AwardSkill;
import uz.tiriktarix.classroom.TeacherAward;
import uz.tiriktarix.quiz.QuizResult;

/** Ota-ona kartasi hisobi (B50): token, «tirik» seriya, davr kaliti, eng yaxshi davr, XP va foiz. */
class ParentCardMathTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);

    private static QuizResult result(String scope, int score, int total, int xp) {
        return new QuizResult(1L, scope, score, total, xp);
    }

    @Test
    void tokenShapeAcceptsOnly43Base64UrlChars() {
        String ok = "A".repeat(40) + "z9_";
        assertEquals(43, ok.length());
        assertTrue(ParentCardMath.tokenShape(ok));
        assertTrue(ParentCardMath.tokenShape("-".repeat(43)));
        assertFalse(ParentCardMath.tokenShape("A".repeat(42)));
        assertFalse(ParentCardMath.tokenShape("A".repeat(44)));
        assertFalse(ParentCardMath.tokenShape("A".repeat(42) + "/"));
        assertFalse(ParentCardMath.tokenShape("A".repeat(42) + "+"));
        assertFalse(ParentCardMath.tokenShape(""));
        assertFalse(ParentCardMath.tokenShape(null));
    }

    @Test
    void newTokenIs43CharsAndRandom() {
        SecureRandom r = new SecureRandom();
        String a = ParentCardMath.newToken(r);
        String b = ParentCardMath.newToken(r);
        assertEquals(43, a.length());
        assertTrue(ParentCardMath.tokenShape(a));
        assertTrue(ParentCardMath.tokenShape(b));
        assertNotEquals(a, b);
    }

    @Test
    void liveStreakHonoursYesterdayAndShield() {
        assertEquals(12, ParentCardMath.liveStreak(12, TODAY, 0, TODAY));
        assertEquals(12, ParentCardMath.liveStreak(12, TODAY.minusDays(1), 0, TODAY));
        assertEquals(12, ParentCardMath.liveStreak(12, TODAY.minusDays(2), 1, TODAY));
        assertEquals(0, ParentCardMath.liveStreak(12, TODAY.minusDays(2), 0, TODAY));
        assertEquals(0, ParentCardMath.liveStreak(12, TODAY.minusDays(7), 2, TODAY));
        assertEquals(0, ParentCardMath.liveStreak(12, null, 2, TODAY));
    }

    @Test
    void eraKeyOfScopes() {
        assertEquals("temuriylar", ParentCardMath.eraKeyOf("era:temuriylar:hard"));
        assertEquals("temuriylar", ParentCardMath.eraKeyOf("era:temuriylar"));
        assertEquals("temuriylar", ParentCardMath.eraKeyOf("lesson:era:temuriylar:2"));
        assertEquals("arab", ParentCardMath.eraKeyOf("game:juftlash:arab"));
        assertNull(ParentCardMath.eraKeyOf("game:tezkor:all"));
        assertEquals("hero:amir-temur", ParentCardMath.eraKeyOf("hero:amir-temur"));
        assertEquals("hero:amir-temur", ParentCardMath.eraKeyOf("hero:amir-temur:hard"));
        assertNull(ParentCardMath.eraKeyOf("kimbu:ulugbek"), "urinish kodi — to'g'ri javob emas");
        assertNull(ParentCardMath.eraKeyOf("riddle"));
        assertNull(ParentCardMath.eraKeyOf("film:3"));
        assertNull(ParentCardMath.eraKeyOf("starter"));
        assertNull(ParentCardMath.eraKeyOf("assignment:7"));
        assertNull(ParentCardMath.eraKeyOf(null));
    }

    @Test
    void bestEraSumsEraLessonGameAndHeroScores() {
        Map<String, String> heroEra = Map.of("amir-temur", "temuriylar", "ulugbek", "temuriylar");
        List<QuizResult> results = List.of(
                result("era:temuriylar:easy", 3, 5, 10),
                result("lesson:era:temuriylar:1", 2, 3, 5),
                result("game:juftlash:temuriylar", 1, 5, 5),
                result("hero:amir-temur", 2, 5, 5),
                result("kimbu:ulugbek", 1, 4, 5),
                result("hero:noma-lum", 9, 10, 5), // davri topilmadi — hisobga olinmaydi
                result("era:arab", 8, 10, 10),
                result("riddle", 1, 1, 5));
        ParentCardMath.EraScore best = ParentCardMath.bestEra(results, heroEra::get);
        assertEquals("temuriylar", best.code());
        assertEquals(8, best.correct());
        assertEquals(4, best.attempts());
    }

    @Test
    void bestEraTieBreaksByAttemptsThenAlphabet() {
        ParentCardMath.EraScore byAttempts = ParentCardMath.bestEra(List.of(
                result("era:arab", 4, 5, 0),
                result("era:somoniylar", 2, 5, 0),
                result("era:somoniylar", 2, 5, 0)), s -> null);
        assertEquals("somoniylar", byAttempts.code());

        ParentCardMath.EraScore byCode = ParentCardMath.bestEra(List.of(
                result("era:somoniylar", 4, 5, 0),
                result("era:arab", 4, 5, 0)), s -> null);
        assertEquals("arab", byCode.code());

        assertNull(ParentCardMath.bestEra(List.of(result("era:arab", 0, 5, 0)), s -> null));
        assertNull(ParentCardMath.bestEra(List.of(), s -> null));
    }

    @Test
    void weekXpAddsQuizAndAwardXp() {
        TeacherAward award = new TeacherAward(9L, 1L, 5L, AwardSkill.BARAKALLA, null, OffsetDateTime.now());
        assertEquals(15 + 10 + AwardSkill.BARAKALLA.xp(), ParentCardMath.weekXp(
                List.of(result("era:arab", 1, 5, 15), result("riddle", 1, 1, 10)), List.of(award)));
        assertEquals(0, ParentCardMath.weekXp(List.of(), List.of()));
    }

    /** Halol nazorat (yopiq ball) va «Kim bu?» (urinish kodi) kartadagi hisobga kirmaydi. */
    @Test
    void forCardDropsSealedAssignmentsAndKimBu() {
        List<QuizResult> counted = ParentCardMath.forCard(List.of(
                result("era:arab", 3, 5, 10), result("assignment:7", 10, 10, 0),
                result("kimbu:tomaris", 1, 4, 5), result("riddle", 1, 1, 5)));
        assertEquals(2, counted.size());
        assertEquals(67, ParentCardMath.accuracyPct(counted));
        assertEquals(0, ParentCardMath.forCard(null).size());
    }

    @Test
    void accuracyPct() {
        assertNull(ParentCardMath.accuracyPct(List.of()));
        assertNull(ParentCardMath.accuracyPct(List.of(result("film:3", 0, 0, 0))));
        assertEquals(70, ParentCardMath.accuracyPct(List.of(result("era:arab", 7, 10, 0))));
        assertEquals(67, ParentCardMath.accuracyPct(List.of(result("era:arab", 1, 2, 0), result("riddle", 1, 1, 0))));
    }
}
