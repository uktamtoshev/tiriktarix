package uz.tiriktarix.kimbu;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService;

/** «Kim bu?» (B47): kun jumbog'i, maslahatlar, urinishlar, yozuv va statistika. */
class KimBuServiceTest {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    /** 2026-12-10 10:00 Toshkent vaqti. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-10T05:00:00Z"), TASHKENT);
    private static final LocalDate DAY = LocalDate.of(2026, 12, 10);
    private static final String TODAY = "2026-12-10";
    private static final String CLIENT = "client-1";

    private final HeroRepository heroes = mock(HeroRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService quiz = mock(QuizService.class);
    private KimBuService service;

    private static Hero hero(long id, String slug, String tier, Long eraId, Integer birth, String title,
                             String portrait) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "id", id);
        ReflectionTestUtils.setField(h, "slug", slug);
        ReflectionTestUtils.setField(h, "nameUz", "Ism " + slug);
        ReflectionTestUtils.setField(h, "nameRu", "Имя " + slug);
        ReflectionTestUtils.setField(h, "fameTier", tier);
        ReflectionTestUtils.setField(h, "eraId", eraId);
        ReflectionTestUtils.setField(h, "birthYear", birth);
        ReflectionTestUtils.setField(h, "titleUz", title);
        ReflectionTestUtils.setField(h, "titleRu", title == null ? null : title + " (ru)");
        ReflectionTestUtils.setField(h, "portraitUrl", portrait);
        ReflectionTestUtils.setField(h, "portraitEmoji", "👑");
        return h;
    }

    private static Hero good(long id, long eraId) {
        return hero(id, "h" + id, id % 3 == 0 ? "S" : id % 3 == 1 ? "A" : "B", eraId, 1300 + (int) id,
                "Unvon " + id, "/p/" + id + ".jpg");
    }

    private static Era era(long id, String code) {
        Era e = new Era();
        ReflectionTestUtils.setField(e, "id", id);
        ReflectionTestUtils.setField(e, "code", code);
        ReflectionTestUtils.setField(e, "nameUz", code + " davri");
        ReflectionTestUtils.setField(e, "nameRu", "Эпоха " + code);
        return e;
    }

    private static List<Hero> roster() {
        List<Hero> list = new ArrayList<>();
        for (long id = 1; id <= 12; id++) {
            list.add(good(id, id <= 6 ? 1L : id <= 9 ? 2L : 3L));
        }
        list.add(hero(13, "c13", "C", 2L, 1500, "Unvon 13", "/p/13.jpg"));
        return list;
    }

    private KimBuService newService() {
        return new KimBuService(heroes, eras, results, profiles, quiz, CLOCK);
    }

    @BeforeEach
    void setUp() {
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(roster());
        when(eras.findById(1L)).thenReturn(Optional.of(era(1L, "temuriylar")));
        when(eras.findById(2L)).thenReturn(Optional.of(era(2L, "shayboniylar")));
        when(eras.findById(3L)).thenReturn(Optional.of(era(3L, "qadimgi")));
        when(profiles.find(anyString())).thenReturn(Optional.empty());
        when(quiz.recordDailyOnce(anyString(), anyString(), anyInt(), anyInt(), anyInt()))
                .thenAnswer(inv -> new QuizService.GameResultXp(inv.getArgument(4), 100, 3, true, List.of()));
        service = newService();
    }

    private String answer() {
        return service.puzzleFor(DAY).answer().getSlug();
    }

    private List<String> wrongSlugs() {
        String a = answer();
        return service.puzzleFor(DAY).options().stream().map(Hero::getSlug).filter(s -> !s.equals(a)).toList();
    }

    private LearnerProfile profile(long id, Long userId) {
        LearnerProfile p = new LearnerProfile(CLIENT);
        ReflectionTestUtils.setField(p, "id", id);
        ReflectionTestUtils.setField(p, "userId", userId);
        when(profiles.find(CLIENT)).thenReturn(Optional.of(p));
        return p;
    }

    // ============================ Sof qoidalar ============================

    @Test
    void centuryOfHandlesBothEras() {
        assertEquals(14, KimBuService.centuryOf(1336));
        assertEquals(13, KimBuService.centuryOf(1300));
        assertEquals(1, KimBuService.centuryOf(1));
        assertEquals(-1, KimBuService.centuryOf(-1));
        assertEquals(-4, KimBuService.centuryOf(-329));
    }

    @Test
    void xpDependsOnAttempt() {
        assertEquals(15, KimBuService.xpFor(true, 1));
        assertEquals(12, KimBuService.xpFor(true, 2));
        assertEquals(9, KimBuService.xpFor(true, 3));
        assertEquals(6, KimBuService.xpFor(true, 4));
        assertEquals(0, KimBuService.xpFor(false, 4));
    }

    @Test
    void scoreAndAttemptsAreInverse() {
        for (int attempts = 1; attempts <= KimBuService.MAX_ATTEMPTS; attempts++) {
            assertEquals(attempts, KimBuService.attemptsOf(KimBuService.scoreOf(true, attempts)));
        }
        assertEquals(4, KimBuService.scoreOf(true, 1));
        assertEquals(0, KimBuService.scoreOf(false, 4));
        assertEquals(KimBuService.MAX_ATTEMPTS, KimBuService.attemptsOf(0));
    }

    @Test
    void eligibleNeedsTierEraYearTitleAndPortrait() {
        assertTrue(KimBuService.eligible(good(1, 1)));
        assertFalse(KimBuService.eligible(hero(2, "c", "C", 1L, 1300, "Unvon", "/p.jpg")));
        assertFalse(KimBuService.eligible(hero(3, "np", "S", 1L, 1300, "Unvon", null)));
        assertFalse(KimBuService.eligible(hero(4, "ny", "S", 1L, null, "Unvon", "/p.jpg")));
        assertFalse(KimBuService.eligible(hero(5, "ne", "S", null, 1300, "Unvon", "/p.jpg")));
        assertFalse(KimBuService.eligible(hero(6, "nt", "S", 1L, 1300, " ", "/p.jpg")));
    }

    // ============================ Jumboq ============================

    @Test
    void sameDayGivesSamePuzzleEvenAfterRestart() {
        KimBu.Puzzle first = service.puzzleFor(DAY);
        KimBu.Puzzle again = service.puzzleFor(DAY);
        KimBu.Puzzle restarted = newService().puzzleFor(DAY);

        List<String> order = first.options().stream().map(Hero::getSlug).toList();
        assertEquals(order, again.options().stream().map(Hero::getSlug).toList());
        assertEquals(order, restarted.options().stream().map(Hero::getSlug).toList());
        assertEquals(first.answer().getSlug(), restarted.answer().getSlug());
    }

    @Test
    void puzzleHasSixDistinctOptionsWithAnswerAndAtMostThreeFromSameEra() {
        Set<String> answers = new HashSet<>();
        for (int i = 0; i < 40; i++) {
            KimBu.Puzzle p = service.puzzleFor(DAY.plusDays(i));
            List<String> slugs = p.options().stream().map(Hero::getSlug).toList();
            assertEquals(KimBuService.OPTIONS, new HashSet<>(slugs).size());
            assertTrue(slugs.contains(p.answer().getSlug()));
            assertTrue(KimBuService.eligible(p.answer()));
            long sameEra = p.options().stream()
                    .filter(h -> h != p.answer() && h.getEraId().equals(p.answer().getEraId())).count();
            assertTrue(sameEra <= KimBuService.SAME_ERA_MAX, "same era: " + sameEra);
            answers.add(p.answer().getSlug());
        }
        // har kuni boshqa ajdod — 12 kunlik siklda hammasi chiqadi
        assertEquals(12, answers.size());
    }

    @Test
    void smallPoolGives404() {
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(roster().subList(0, 5));

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> newService().today(CLIENT, null));
        assertEquals(404, e.getStatusCode().value());
    }

    // ============================ today ============================

    @Test
    void newClientSeesFirstHintOnlyAndNoProfileIsCreated() {
        KimBu.DayState s = service.today(CLIENT, null);

        assertEquals(KimBu.PLAYING, s.status());
        assertEquals(TODAY, s.date());
        assertEquals(6, s.options().size());
        assertEquals(1, s.hints().open());
        assertNotNull(s.hints().eraCode());
        assertNull(s.hints().century());
        assertNull(s.hints().titleUz());
        assertNull(s.hints().portraitUrl());
        assertNull(s.answerSlug());
        assertNull(s.stats());
        assertEquals(0, s.attemptsUsed());
        verify(profiles, never()).getOrCreate(any());
        // ikkinchi bola — o'sha medalyonlar o'sha tartibda
        assertEquals(s.options(), service.today("client-2", null).options());
    }

    @Test
    void finishedRowRestoresResultWithoutCreatingProfile() {
        profile(5L, null);
        String scope = "kimbu:" + answer();
        when(results.findByProfileIdAndScopeAndCreatedAtAfter(eq(5L), eq(scope), any()))
                .thenReturn(List.of(new QuizResult(5L, "kimbu:" + answer(), 3, 4, 12)));

        KimBu.DayState s = service.today(CLIENT, null);

        assertEquals(KimBu.SOLVED, s.status());
        assertEquals(2, s.attemptsUsed());
        assertEquals(answer(), s.answerSlug());
        assertEquals(4, s.hints().open());
        assertNotNull(s.hints().portraitUrl());
        // Fayl nomi javob ismini ochmasin: faqat tasodifiy ishora, u esa haqiqiy yo'lga yechiladi
        assertTrue(s.hints().portraitUrl().startsWith("/kim-bu/portret/"));
        assertFalse(s.hints().portraitUrl().contains(answer()));
        String ref = s.hints().portraitUrl().substring("/kim-bu/portret/".length());
        assertTrue(service.resolvePortrait(ref).isPresent());
        assertTrue(service.resolvePortrait("ffffffffffffffffffffffff").isEmpty());
        assertNotNull(s.stats());
        verify(profiles, never()).getOrCreate(any());
    }

    @Test
    void linkedProfileOfSomeoneElseIs403() {
        profile(5L, 77L);

        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> service.today(CLIENT, "other-client")).getStatusCode().value());
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> service.guess(CLIENT, null, TODAY, answer())).getStatusCode().value());
        // egasi — mumkin
        assertEquals(KimBu.PLAYING, service.today(CLIENT, CLIENT).status());
    }

    // ============================ guess ============================

    @Test
    void wrongGuessOpensNextHintWithoutRecording() {
        String wrong = wrongSlugs().get(0);

        KimBu.DayState s = service.guess(CLIENT, null, TODAY, wrong);

        assertEquals(KimBu.PLAYING, s.status());
        assertEquals(List.of(wrong), s.wrong());
        assertEquals(2, s.hints().open());
        assertNotNull(s.hints().century());
        assertNull(s.hints().titleUz());
        assertNull(s.answerSlug());
        assertEquals(1, s.attemptsUsed());
        verify(quiz, never()).recordDailyOnce(any(), any(), anyInt(), anyInt(), anyInt());
        // today ham xotiradagi xatoni ko'radi
        assertEquals(List.of(wrong), service.today(CLIENT, null).wrong());
    }

    @Test
    void repeatedWrongSlugIs400() {
        String wrong = wrongSlugs().get(0);
        service.guess(CLIENT, null, TODAY, wrong);

        assertEquals(400, assertThrows(ResponseStatusException.class,
                () -> service.guess(CLIENT, null, TODAY, wrong)).getStatusCode().value());
    }

    @Test
    void unknownSlugIs400() {
        assertEquals(400, assertThrows(ResponseStatusException.class,
                () -> service.guess(CLIENT, null, TODAY, "c13")).getStatusCode().value());
    }

    @Test
    void yesterdayDateIs409() {
        assertEquals(409, assertThrows(ResponseStatusException.class,
                () -> service.guess(CLIENT, null, "2026-12-09", answer())).getStatusCode().value());
    }

    @Test
    void correctOnThirdAttemptIsRecordedWithNineXp() {
        List<String> wrong = wrongSlugs();
        service.guess(CLIENT, null, TODAY, wrong.get(0));
        service.guess(CLIENT, null, TODAY, wrong.get(1));

        KimBu.DayState s = service.guess(CLIENT, null, TODAY, answer());

        verify(quiz).recordDailyOnce(CLIENT, "kimbu:" + answer(), 2, 4, 9);
        assertEquals(KimBu.SOLVED, s.status());
        assertEquals(3, s.attemptsUsed());
        assertEquals(answer(), s.answerSlug());
        assertEquals(4, s.hints().open());
        assertNotNull(s.hints().portraitUrl());
        assertNotNull(s.hints().titleUz());
        assertEquals(9, s.xpEarned());
        assertEquals(100, s.totalXp());
        assertNotNull(s.stats());
        assertEquals(wrong.subList(0, 2), s.wrong());
    }

    @Test
    void fourWrongGuessesFailWithZeroXp() {
        List<String> wrong = wrongSlugs();
        KimBu.DayState s = null;
        for (int i = 0; i < 4; i++) {
            s = service.guess(CLIENT, null, TODAY, wrong.get(i));
        }

        verify(quiz).recordDailyOnce(CLIENT, "kimbu:" + answer(), 0, 4, 0);
        assertEquals(KimBu.FAILED, s.status());
        assertEquals(4, s.attemptsUsed());
        assertEquals(answer(), s.answerSlug());
        assertEquals(0, s.xpEarned());
    }

    @Test
    void guessAfterTodaysRowDoesNotRecordAgain() {
        profile(5L, null);
        String scope = "kimbu:" + answer();
        when(results.findByProfileIdAndScopeAndCreatedAtAfter(eq(5L), eq(scope), any()))
                .thenReturn(List.of(new QuizResult(5L, "kimbu:" + answer(), 4, 4, 15)));

        KimBu.DayState s = service.guess(CLIENT, null, TODAY, answer());

        verify(quiz, never()).recordDailyOnce(any(), any(), anyInt(), anyInt(), anyInt());
        assertEquals(KimBu.SOLVED, s.status());
        assertEquals(1, s.attemptsUsed());
        assertNull(s.xpEarned());
    }

    /** Parallel ikkinchi yakuniy tanlov: yozuvni birinchisi qilgan — bu so'rov XP siz yozilgan holatni oladi. */
    @Test
    void racingFinalGuessReturnsRecordedStateWithoutXp() {
        when(quiz.recordDailyOnce(anyString(), anyString(), anyInt(), anyInt(), anyInt())).thenReturn(null);
        profile(5L, null);
        String scope = "kimbu:" + answer();
        when(results.findByProfileIdAndScopeAndCreatedAtAfter(eq(5L), eq(scope), any()))
                .thenReturn(List.of())
                .thenReturn(List.of(new QuizResult(5L, scope, 4, 4, 15)));

        KimBu.DayState s = service.guess(CLIENT, null, TODAY, answer());

        assertEquals(KimBu.SOLVED, s.status());
        assertNull(s.xpEarned());
        assertEquals(answer(), s.answerSlug());
    }

    @Test
    void staleProgressFromYesterdayIsSwept() {
        service.progress().put("old-client", new KimBuService.Progress(DAY.minusDays(1), List.of("h1")));

        service.guess(CLIENT, null, TODAY, wrongSlugs().get(0));

        assertFalse(service.progress().containsKey("old-client"));
        assertTrue(service.progress().containsKey(CLIENT));
    }

    // ============================ Statistika ============================

    @Test
    void solvedPctNeedsFiveFinished() {
        assertNull(KimBuService.solvedPct(4, 4));
        assertEquals(41, KimBuService.solvedPct(100, 41));
        assertEquals(0, KimBuService.solvedPct(5, 0));
    }

    @Test
    void statsAreCachedWithinTtl() {
        when(results.countByScopeAndCreatedAtAfter(eq("kimbu:x"), any())).thenReturn(100L);
        when(results.countByScopeAndScoreGreaterThanAndCreatedAtAfter(eq("kimbu:x"), eq(0), any())).thenReturn(41L);

        KimBu.Stats first = service.statsFor(DAY, "kimbu:x");
        KimBu.Stats second = service.statsFor(DAY, "kimbu:x");

        assertEquals(41, first.solvedPct());
        assertEquals(first, second);
        verify(results, times(1)).countByScopeAndCreatedAtAfter(eq("kimbu:x"), any());
        // boshqa kun — kesh ishlatilmaydi
        service.statsFor(DAY.plusDays(1), "kimbu:x");
        verify(results, times(2)).countByScopeAndCreatedAtAfter(eq("kimbu:x"), any());
    }

    @Test
    void answerIsNeverInPlayingState() {
        KimBu.DayState s = service.today(CLIENT, null);
        assertNull(s.answerSlug());
        assertNotEquals(KimBu.SOLVED, s.status());
    }
}
