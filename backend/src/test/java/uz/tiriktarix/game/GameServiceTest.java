package uz.tiriktarix.game;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.event.HistoricalEvent;
import uz.tiriktarix.event.HistoricalEventRepository;
import uz.tiriktarix.game.GameRound.Answer;
import uz.tiriktarix.game.GameRound.GameKind;
import uz.tiriktarix.game.GameRound.GameResult;
import uz.tiriktarix.game.GameRound.RoundDto;
import uz.tiriktarix.game.GameRound.RoundItem;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.map.MapFeature;
import uz.tiriktarix.map.MapFeatureRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizService;

/** B73: o'yin raundlarini tuzish, tekshirish, bir martalik submit va muddati o'tgan raundlarni tozalash. */
class GameServiceTest {

    /** Soat qo'lda suriladi (muddati o'tgan raund sinovi uchun). */
    private static final class MutableClock extends Clock {
        Instant now = Instant.parse("2026-11-07T10:00:00Z");

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final EraRepository eras = mock(EraRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final HistoricalEventRepository events = mock(HistoricalEventRepository.class);
    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final MapFeatureRepository features = mock(MapFeatureRepository.class);
    private final QuizService quizService = mock(QuizService.class);
    private final MutableClock clock = new MutableClock();
    private GameService service;

    @BeforeEach
    void setUp() {
        service = new GameService(eras, heroes, events, questions, features, quizService, new Random(7), clock);
        when(quizService.recordGame(anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(new QuizService.GameResultXp(20, 120, 1, true, List.of()));
    }

    // ============================ ma'lumot yasash ============================

    private Era era(long id, String code, int ordinal) {
        Era e = new Era();
        ReflectionTestUtils.setField(e, "id", id);
        ReflectionTestUtils.setField(e, "code", code);
        ReflectionTestUtils.setField(e, "nameUz", code + " davri");
        ReflectionTestUtils.setField(e, "ordinal", ordinal);
        ReflectionTestUtils.setField(e, "yearFrom", 1300);
        ReflectionTestUtils.setField(e, "yearTo", 1500);
        when(eras.findByCode(code)).thenReturn(Optional.of(e));
        return e;
    }

    private static Hero hero(long id, long eraId, String title) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "id", id);
        ReflectionTestUtils.setField(h, "eraId", eraId);
        ReflectionTestUtils.setField(h, "nameUz", "Ajdod " + id);
        ReflectionTestUtils.setField(h, "titleUz", title);
        return h;
    }

    private static HistoricalEvent event(long id, long eraId, int year) {
        HistoricalEvent e = new HistoricalEvent();
        ReflectionTestUtils.setField(e, "id", id);
        ReflectionTestUtils.setField(e, "eraId", eraId);
        ReflectionTestUtils.setField(e, "titleUz", "Voqea " + id);
        ReflectionTestUtils.setField(e, "yearFrom", year);
        return e;
    }

    private static MapFeature city(long id, String name, String geometry, boolean verified) {
        MapFeature f = new MapFeature();
        ReflectionTestUtils.setField(f, "id", id);
        f.setKind("CITY");
        f.setNameUz(name);
        f.setGeometry(geometry);
        f.setVerified(verified);
        return f;
    }

    private static ResponseStatusException status(Runnable call) {
        return assertThrows(ResponseStatusException.class, call::run);
    }

    // ============================ Juftlash ============================

    @Test
    void juftlashHeroGivesSixPairsWithUniqueTitles() {
        Era temur = era(3, "temuriylar", 5);
        List<Hero> pool = new ArrayList<>();
        // 8 ajdod, ikkitasining unvoni bir xil; boshqa davr ajdodi ham bor
        for (int i = 1; i <= 8; i++) {
            pool.add(hero(i, 3, i <= 2 ? "Sarkarda" : "Unvon " + i));
        }
        pool.add(hero(99, 4, "Begona"));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(pool);

        RoundDto round = service.round(GameKind.JUFTLASH, "temuriylar", "hero");

        assertEquals(6, round.items().size());
        assertEquals(6, round.targets().size());
        Set<String> titles = round.targets().stream().map(RoundItem::labelUz).collect(Collectors.toSet());
        assertEquals(6, titles.size(), "unvonlar takrorlanmasligi kerak");
        assertFalse(titles.contains("Begona"));
        assertEquals(temur.getCode(), round.era());
        // juftlar to'g'ri: h{id} ↔ t{id}
        for (RoundItem item : round.items()) {
            GameRound.Check ok = service.check(GameKind.JUFTLASH, round.roundId(), item.id(),
                    "t" + item.id().substring(1), false);
            assertTrue(ok.ok());
            assertNull(ok.points());
            assertFalse(service.check(GameKind.JUFTLASH, round.roundId(), item.id(), "t0", false).ok());
        }
    }

    @Test
    void juftlashWithTooFewDistinctTitlesIs404() {
        era(2, "antik", 2);
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(
                hero(1, 2, "A"), hero(2, 2, "A"), hero(3, 2, "B"), hero(4, 2, "B")));

        ResponseStatusException ex = status(() -> service.round(GameKind.JUFTLASH, "antik", "hero"));
        assertEquals(404, ex.getStatusCode().value());
        assertEquals("Bu davr uchun ma'lumot kam", ex.getReason());
    }

    @Test
    void juftlashEventModeUsesYearsAsTargets() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405),
                event(5, 3, 1405), event(6, 3, 1420)));

        RoundDto round = service.round(GameKind.JUFTLASH, "temuriylar", "event");

        assertEquals(5, round.items().size(), "bir xil yil takrorlanmaydi");
        assertTrue(round.targets().stream().allMatch(t -> "year".equals(t.kind())));
    }

    @Test
    void roundNeedsEraExceptForTwoGames() {
        assertEquals(400, status(() -> service.round(GameKind.JUFTLASH, "all", "hero")).getStatusCode().value());
        assertEquals(404, status(() -> service.round(GameKind.TARTIBLA, "yoq", "hero")).getStatusCode().value());
    }

    // ============================ Tartibla ============================

    @Test
    void tartiblaGivesFiveEventsAndSolutionAscendsByYear() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1402),
                event(5, 3, 1405), event(6, 3, 1420), event(7, 3, 1447)));

        RoundDto round = service.round(GameKind.TARTIBLA, "temuriylar", null);

        assertEquals(5, round.items().size());
        Map<String, String> solution = service.rounds().get(round.roundId()).solution();
        List<Integer> years = new ArrayList<>();
        Set<Integer> distinct = new HashSet<>();
        for (int pos = 0; pos < 5; pos++) {
            final int want = pos;
            String id = solution.entrySet().stream().filter(e -> e.getValue().equals(String.valueOf(want)))
                    .map(Map.Entry::getKey).findFirst().orElseThrow();
            years.add(Integer.parseInt(service.rounds().get(round.roundId()).notes().get(id)));
        }
        distinct.addAll(years);
        assertEquals(5, distinct.size());
        assertEquals(years.stream().sorted().toList(), years, "o'rin 0..4 yil o'sishi bo'yicha");
    }

    @Test
    void tartiblaScoresByPositionsAndRoundIsSingleUse() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405), event(5, 3, 1420)));
        RoundDto round = service.round(GameKind.TARTIBLA, "temuriylar", null);
        Map<String, String> solution = service.rounds().get(round.roundId()).solution();
        List<Answer> perfect = solution.entrySet().stream()
                .map(e -> new Answer(e.getKey(), e.getValue())).toList();

        GameResult result = service.submit(GameKind.TARTIBLA, "client-1", round.roundId(), perfect);

        assertEquals(5, result.score());
        assertEquals(5, result.total());
        assertEquals(20, result.xpEarned());
        assertTrue(result.verdicts().stream().allMatch(v -> v.ok() && v.note() != null));
        verify(quizService).recordGame("client-1", "game:tartibla:temuriylar", 5, 5);
        // raund o'chdi: qayta yuborish 404
        ResponseStatusException again = status(() ->
                service.submit(GameKind.TARTIBLA, "client-1", round.roundId(), perfect));
        assertEquals(404, again.getStatusCode().value());
    }

    @Test
    void submitWithWrongKindOrMissingAnswersCountsAsWrong() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405), event(5, 3, 1420)));
        RoundDto round = service.round(GameKind.TARTIBLA, "temuriylar", null);

        assertEquals(404, status(() -> service.submit(GameKind.JUFTLASH, "c", round.roundId(), List.of()))
                .getStatusCode().value());
        GameResult result = service.submit(GameKind.TARTIBLA, "c", round.roundId(), List.of());
        assertEquals(0, result.score());
        assertEquals(5, result.total());
    }

    // ============================ Qaysi davr? ============================

    @Test
    void qaysiDavrGivesEightItemsFromAtLeastThreeEras() {
        List<Era> all = new ArrayList<>();
        List<Hero> hs = new ArrayList<>();
        List<HistoricalEvent> es = new ArrayList<>();
        for (int e = 1; e <= 5; e++) {
            Era era = new Era();
            ReflectionTestUtils.setField(era, "id", (long) e);
            ReflectionTestUtils.setField(era, "code", "e" + e);
            ReflectionTestUtils.setField(era, "nameUz", "Davr " + e);
            ReflectionTestUtils.setField(era, "ordinal", e);
            all.add(era);
            for (int k = 0; k < 3; k++) {
                hs.add(hero(e * 10L + k, e, "T" + e + k));
                es.add(event(e * 100L + k, e, 1000 + e * 100 + k));
            }
        }
        when(eras.findByCountryOrderByOrdinalAsc("UZ")).thenReturn(all);
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(hs);
        when(events.findByCountryOrderByYearFrom("UZ")).thenReturn(es);

        RoundDto round = service.round(GameKind.QAYSI_DAVR, "temuriylar", null);

        assertEquals("all", round.era(), "era parametri e'tiborga olinmaydi");
        assertEquals(8, round.items().size());
        assertTrue(round.targets().size() >= 3 && round.targets().size() <= 4);
        Map<String, Long> perEra = service.rounds().get(round.roundId()).solution().values().stream()
                .collect(Collectors.groupingBy(c -> c, Collectors.counting()));
        assertTrue(perEra.size() >= 3);
        assertTrue(perEra.values().stream().allMatch(n -> n >= 2), "har davrda kamida 2 ta");
        Set<String> targetCodes = round.targets().stream().map(RoundItem::id).collect(Collectors.toSet());
        assertEquals(targetCodes, perEra.keySet());
    }

    // ============================ Xaritada top ============================

    @Test
    void xaritadaAcceptsTapWithin45Units() {
        Era e = era(3, "temuriylar", 5);
        when(features.findForEra(eq(3L), eq("UZ"), anyInt(), anyInt())).thenReturn(List.of(
                city(1, "Samarqand", "500,300", true), city(2, "Buxoro", "300,320", true),
                city(3, "Shahrisabz", "480,380", false)));

        RoundDto round = service.round(GameKind.XARITADA, "temuriylar", null);

        assertEquals(3, round.items().size());
        assertEquals(45, round.tolerance());
        String samarqand = round.items().stream().filter(i -> i.labelUz().equals("Samarqand"))
                .findFirst().orElseThrow().id();
        assertTrue(service.check(GameKind.XARITADA, round.roundId(), samarqand, "544,300", false).ok());
        assertFalse(service.check(GameKind.XARITADA, round.roundId(), samarqand, "546,300", false).ok());
        assertEquals("500,300", service.check(GameKind.XARITADA, round.roundId(), samarqand, "544,300", false).expected());
        assertNull(service.check(GameKind.XARITADA, round.roundId(), samarqand, "544,300", false).points(),
                "ball faqat qachon uchun");
        assertEquals(0, round.yearMin());
        assertEquals(0, round.yearMax());
        assertNotNull(e);
    }

    @Test
    void xaritadaRevealsPointOnlyAfterServerCountedAttemptsAndIgnoresClientFlag() {
        era(3, "temuriylar", 5);
        when(features.findForEra(eq(3L), eq("UZ"), anyInt(), anyInt())).thenReturn(List.of(
                city(1, "Samarqand", "500,300", true), city(2, "Buxoro", "300,320", true),
                city(3, "Shahrisabz", "480,380", false)));
        RoundDto round = service.round(GameKind.XARITADA, "temuriylar", null);
        String id = round.items().stream().filter(i -> i.labelUz().equals("Samarqand")).findFirst().orElseThrow().id();

        // mijoz reveal=true yuborsa ham birinchi xatoda nuqta ochilmaydi
        assertNull(service.check(GameKind.XARITADA, round.roundId(), id, "0,0", true).expected());
        // ikkinchi xatodan keyin ochiladi
        assertEquals("500,300", service.check(GameKind.XARITADA, round.roundId(), id, "0,0", false).expected());
        // nuqtasi ochilgan shahar, aniq nuqta yuborilsa ham, ball bermaydi
        GameResult result = service.submit(GameKind.XARITADA, "c", round.roundId(), List.of(
                new Answer(id, "500,300"),
                new Answer("c2", "300,320"), new Answer("c3", "480,380")));
        assertEquals(2, result.score());
        assertEquals(3, result.total());
    }

    @Test
    void xaritadaHardModeHasOneAttemptAndNarrowerCircle() {
        era(3, "temuriylar", 5);
        when(features.findForEra(eq(3L), eq("UZ"), anyInt(), anyInt())).thenReturn(List.of(
                city(1, "Samarqand", "500,300", true), city(2, "Buxoro", "300,320", true),
                city(3, "Shahrisabz", "480,380", false)));

        RoundDto normal = service.round(GameKind.XARITADA, "temuriylar", null);
        assertEquals(45, normal.tolerance());
        assertEquals(2, normal.attempts());
        RoundDto other = service.round(GameKind.XARITADA, "temuriylar", "hero");
        assertEquals(2, other.attempts(), "boshqa rejim nomi oddiy rejimga teng");

        RoundDto hard = service.round(GameKind.XARITADA, "temuriylar", "qiyin");
        assertEquals(25, hard.tolerance());
        assertEquals(1, hard.attempts());
        String id = hard.items().stream().filter(i -> i.labelUz().equals("Samarqand")).findFirst().orElseThrow().id();
        assertTrue(service.check(GameKind.XARITADA, hard.roundId(), id, "524,300", false).ok());
        // 30 birlik: oddiyda to'g'ri, qiyinda xato — va bitta xatodan keyin nuqta ochiladi
        assertFalse(service.check(GameKind.XARITADA, hard.roundId(), id, "530,300", false).ok());
        assertEquals("500,300", service.check(GameKind.XARITADA, hard.roundId(), id, "530,300", false).expected());
        // ochilgan shahar ball bermaydi; qolgan ikkitasi aniq nuqta bilan ball beradi
        GameResult result = service.submit(GameKind.XARITADA, "c", hard.roundId(), List.of(
                new Answer(id, "500,300"), new Answer("c2", "300,320"), new Answer("c3", "480,380")));
        assertEquals(2, result.score());
        assertEquals(3, result.total());
        // oddiy raundda xuddi shu 30 birlik to'g'ri hisoblanadi
        String nid = normal.items().stream().filter(i -> i.labelUz().equals("Samarqand")).findFirst().orElseThrow().id();
        assertTrue(service.check(GameKind.XARITADA, normal.roundId(), nid, "530,300", false).ok());
    }

    @Test
    void checkIsOnlyForJuftlashAndXaritada() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405), event(5, 3, 1420)));
        RoundDto round = service.round(GameKind.TARTIBLA, "temuriylar", null);

        assertEquals(400, status(() -> service.check(GameKind.TARTIBLA, round.roundId(), "e1", "0", false))
                .getStatusCode().value());
    }

    @Test
    void juftlashWrongGuessesLowerTheScore() {
        era(3, "temuriylar", 5);
        List<Hero> pool = new ArrayList<>();
        for (int i = 1; i <= 6; i++) {
            pool.add(hero(i, 3, "Unvon " + i));
        }
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(pool);
        RoundDto round = service.round(GameKind.JUFTLASH, "temuriylar", "hero");
        List<Answer> answers = new ArrayList<>();
        for (RoundItem item : round.items()) {
            answers.add(new Answer(item.id(), "t" + item.id().substring(1)));
        }
        service.check(GameKind.JUFTLASH, round.roundId(), round.items().get(0).id(), "t0", false);
        service.check(GameKind.JUFTLASH, round.roundId(), round.items().get(1).id(), "t0", false);

        GameResult result = service.submit(GameKind.JUFTLASH, "c", round.roundId(), answers);

        assertEquals(4, result.score());
        assertEquals(6, result.total());
    }

    @Test
    void fullRoundStoreEvictsOldestInsteadOfRefusing() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405), event(5, 3, 1420)));
        for (int i = 0; i < GameService.MAX_ROUNDS; i++) {
            service.rounds().put("old-" + i, new GameService.StoredRound(GameKind.TARTIBLA, "temuriylar",
                    java.util.Map.of(), java.util.Map.of(), clock.now.minusMillis(1 + i)));
        }

        RoundDto fresh = service.round(GameKind.TARTIBLA, "temuriylar", null);

        assertTrue(service.rounds().containsKey(fresh.roundId()));
        assertEquals(GameService.MAX_ROUNDS, service.rounds().size());
        assertFalse(service.rounds().containsKey("old-" + (GameService.MAX_ROUNDS - 1)), "eng eskisi chiqadi");
    }

    @Test
    void xaritadaWithTooFewCitiesIs404() {
        era(3, "temuriylar", 5);
        when(features.findForEra(eq(3L), eq("UZ"), anyInt(), anyInt())).thenReturn(List.of(
                city(1, "Samarqand", "500,300", true)));
        assertEquals(404, status(() -> service.round(GameKind.XARITADA, "temuriylar", null))
                .getStatusCode().value());
    }

    // ============================ Tezkor takror ============================

    @Test
    void tezkorTotalIsNumberOfAnsweredQuestions() {
        Era e = era(3, "temuriylar", 5);
        List<QuizQuestion> pool = new ArrayList<>();
        for (long i = 1; i <= 12; i++) {
            QuizQuestion q = new QuizQuestion();
            ReflectionTestUtils.setField(q, "id", i);
            q.setEraId(3L);
            q.setOptions(List.of("a", "b", "c", "d"));
            q.setCorrectIndex((int) (i % 4));
            pool.add(q);
        }
        when(questions.findByEraId(3L)).thenReturn(pool);

        RoundDto round = service.round(GameKind.TEZKOR, "temuriylar", null);

        assertEquals(12, round.questions().size());
        assertTrue(round.items().isEmpty());
        // 7 ta savolga javob: 5 tasi to'g'ri, 2 tasi xato
        Map<String, String> solution = service.rounds().get(round.roundId()).solution();
        List<Answer> answers = new ArrayList<>();
        int n = 0;
        for (Map.Entry<String, String> entry : solution.entrySet()) {
            if (n >= 7) {
                break;
            }
            String value = n < 5 ? entry.getValue() : String.valueOf((Integer.parseInt(entry.getValue()) + 1) % 4);
            answers.add(new Answer(entry.getKey(), value));
            n++;
        }
        GameResult result = service.submit(GameKind.TEZKOR, "c", round.roundId(), answers);

        assertEquals(5, result.score());
        assertEquals(7, result.total());
        verify(quizService).recordGame("c", "game:tezkor:temuriylar", 5, 7);
        assertNotNull(e);
    }

    // ============================ Muddati o'tgan raundlar ============================

    @Test
    void expiredRoundsAreSweptOnNextCreation() {
        era(3, "temuriylar", 5);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405), event(5, 3, 1420)));
        RoundDto old = service.round(GameKind.TARTIBLA, "temuriylar", null);
        assertEquals(1, service.rounds().size());

        clock.now = clock.now.plusSeconds(31 * 60);
        // muddati o'tgan raund hali xotirada bo'lsa ham ishlatib bo'lmaydi
        assertEquals(404, status(() -> service.check(GameKind.TARTIBLA, old.roundId(), "e1", "0", false))
                .getStatusCode().value());
        RoundDto fresh = service.round(GameKind.TARTIBLA, "temuriylar", null);

        assertFalse(service.rounds().containsKey(old.roundId()));
        assertTrue(service.rounds().containsKey(fresh.roundId()));
        assertEquals(1, service.rounds().size());
    }

    // ============================ Qachon? (B86) ============================

    private Era qachonEra(Integer from, Integer to) {
        Era e = era(3, "temuriylar", 5);
        ReflectionTestUtils.setField(e, "yearFrom", from);
        ReflectionTestUtils.setField(e, "yearTo", to);
        return e;
    }

    private static Hero bornHero(long id, long eraId, int birthYear, String tier) {
        Hero h = hero(id, eraId, "Unvon " + id);
        h.setBirthYear(birthYear);
        h.setFameTier(tier);
        return h;
    }

    /** 1370–1507 davri: 6 voqea (har xil yil) va 3 ajdod (S, A, C). */
    private void temuriylarFacts() {
        qachonEra(1370, 1507);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402), event(4, 3, 1405),
                event(5, 3, 1447), event(6, 3, 1469)));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(
                bornHero(11, 3, 1394, "S"), bornHero(12, 3, 1441, "A"), bornHero(13, 3, 1483, "C"),
                // davr boshidan 50 yildan ko'p oldin tug'ilgan — raundga kirmaydi
                bornHero(14, 3, 1300, "S")));
    }

    @Test
    void qachonPointsFollowTheCurve() {
        assertEquals(7, GameService.qachonTolerance(1370, 1510));
        assertEquals(1, GameService.qachonTolerance(0, 5), "MIN_SPAN bo'yicha");
        assertEquals(100, GameService.qachonPoints(1375, 1370, 1370, 1510));
        assertEquals(100, GameService.qachonPoints(1377, 1370, 1370, 1510));
        int eight = GameService.qachonPoints(1378, 1370, 1370, 1510);
        assertTrue(eight < 90 && eight > 85, "8 yil xato: " + eight);
        assertEquals(62, GameService.qachonPoints(1390, 1370, 1370, 1510));
        assertEquals(0, GameService.qachonPoints(1419, 1370, 1370, 1510));
        assertEquals(0, GameService.qachonPoints(1870, 1370, 1370, 1510));
        int prev = Integer.MAX_VALUE;
        for (int d = 0; d <= 140; d++) {
            int p = GameService.qachonPoints(1370 + d, 1370, 1370, 1510);
            assertTrue(p <= prev, "xato o'sganda ball oshmaydi (d=" + d + ")");
            assertTrue(p >= 0 && p <= 100);
            prev = p;
        }
        assertEquals(1440, GameService.parseYear(" 1440 "));
        assertNull(GameService.parseYear("abc"));
        assertNull(GameService.parseYear(null));
    }

    @Test
    void qachonRoundHasFiveDistinctYearsAndHidesThem() {
        temuriylarFacts();
        for (int n = 0; n < 20; n++) {
            RoundDto round = service.round(GameKind.QACHON, "temuriylar", null);

            assertEquals("qachon", round.kind());
            assertEquals(5, round.items().size());
            assertTrue(round.items().stream().filter(i -> "birth".equals(i.kind())).count() <= 2);
            assertTrue(round.items().stream().allMatch(i -> "birth".equals(i.kind()) || "event".equals(i.kind())));
            assertTrue(round.items().stream().noneMatch(i -> i.id().equals("b14")), "juda erta tug'ilgan");
            assertEquals(1370, round.yearMin());
            assertEquals(1510, round.yearMax());
            assertEquals(7, round.tolerance());
            assertTrue(round.targets().isEmpty());
            Map<String, String> solution = service.rounds().get(round.roundId()).solution();
            assertEquals(5, new HashSet<>(solution.values()).size(), "yillar har xil");
            for (RoundItem item : round.items()) {
                String year = solution.get(item.id());
                assertNotNull(year);
                assertFalse(item.labelUz().contains(year), "javob yorliqda yo'q");
            }
        }
    }

    @Test
    void qachonNeedsEraAndEnoughFacts() {
        qachonEra(1370, 1507);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1370), event(2, 3, 1389), event(3, 3, 1402)));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(bornHero(11, 3, 1394, "S")));

        ResponseStatusException few = status(() -> service.round(GameKind.QACHON, "temuriylar", null));
        assertEquals(404, few.getStatusCode().value());
        assertEquals("Bu davr uchun ma'lumot kam", few.getReason());
        ResponseStatusException all = status(() -> service.round(GameKind.QACHON, "all", null));
        assertEquals(400, all.getStatusCode().value());
        assertEquals("Bu o'yin uchun davr tanlash kerak", all.getReason());
    }

    @Test
    void qachonFillsWithExtraBirthsWhenEventsAreFew() {
        qachonEra(1370, 1507);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(event(1, 3, 1370), event(2, 3, 1405)));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(
                bornHero(11, 3, 1394, "S"), bornHero(12, 3, 1441, "A"), bornHero(13, 3, 1483, "C")));

        RoundDto round = service.round(GameKind.QACHON, "temuriylar", null);

        assertEquals(5, round.items().size());
        assertEquals(3, round.items().stream().filter(i -> "birth".equals(i.kind())).count());
    }

    @Test
    void qachonOpenEndedEraRoundsUpAndWidensNarrowScale() {
        qachonEra(1370, null);
        when(events.findByEraIdOrderByYearFrom(3L)).thenReturn(List.of(
                event(1, 3, 1371), event(2, 3, 1372), event(3, 3, 1373), event(4, 3, 1374), event(5, 3, 1375)));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of());

        RoundDto round = service.round(GameKind.QACHON, "temuriylar", null);

        assertEquals(1380, round.yearMax());
        assertEquals(20, round.yearMax() - round.yearMin());
        assertEquals(0, Math.floorMod(round.yearMin(), 10));
        assertEquals(1, round.tolerance());
        int[] wide = GameService.qachonScale(-329, -251);
        assertEquals(-330, wide[0]);
        assertEquals(-250, wide[1]);
    }

    @Test
    void qachonCheckRevealsYearAndFirstGuessSticks() {
        temuriylarFacts();
        RoundDto round = service.round(GameKind.QACHON, "temuriylar", null);
        String id = round.items().get(0).id();
        String truth = service.rounds().get(round.roundId()).solution().get(id);

        GameRound.Check exact = service.check(GameKind.QACHON, round.roundId(), id, truth, false);
        assertTrue(exact.ok());
        assertEquals(truth, exact.expected());
        assertEquals(100, exact.points());

        int far = Integer.parseInt(truth) > 1440 ? 1370 : 1510;
        GameRound.Check again = service.check(GameKind.QACHON, round.roundId(), id, String.valueOf(far), false);
        assertEquals(100, again.points(), "birinchi taxmin qotadi");
        assertTrue(again.ok());

        assertEquals(400, status(() -> service.check(GameKind.QACHON, round.roundId(), id, "abc", false))
                .getStatusCode().value());
        assertEquals(400, status(() -> service.check(GameKind.QACHON, round.roundId(), id,
                String.valueOf(round.yearMax() + 1), false)).getStatusCode().value());
        assertEquals(400, status(() -> service.check(GameKind.QACHON, round.roundId(), "e999", "1400", false))
                .getStatusCode().value());
    }

    @Test
    void qachonSubmitScoresEquivalentAnswersAndIsSingleUse() {
        temuriylarFacts();
        RoundDto round = service.round(GameKind.QACHON, "temuriylar", null);
        Map<String, String> solution = service.rounds().get(round.roundId()).solution();
        List<String> ids = round.items().stream().map(RoundItem::id).toList();
        int t0 = Integer.parseInt(solution.get(ids.get(0)));
        int t1 = Integer.parseInt(solution.get(ids.get(1)));
        int t2 = Integer.parseInt(solution.get(ids.get(2)));
        int off = t1 - 20 >= round.yearMin() ? t1 - 20 : t1 + 20;

        assertEquals(100, service.check(GameKind.QACHON, round.roundId(), ids.get(0), String.valueOf(t0), false)
                .points());
        assertEquals(62, service.check(GameKind.QACHON, round.roundId(), ids.get(1), String.valueOf(off), false)
                .points());
        // birinchisi uchun submit dagi boshqa qiymat e'tiborga olinmaydi; uchinchisi faqat submit da
        GameResult result = service.submit(GameKind.QACHON, "bola", round.roundId(), List.of(
                new Answer(ids.get(0), String.valueOf(round.yearMin())),
                new Answer(ids.get(2), String.valueOf(t2))));

        assertEquals(2, result.score(), "floor(262/100)");
        assertEquals(5, result.total());
        Map<String, GameRound.Verdict> byId = result.verdicts().stream()
                .collect(Collectors.toMap(GameRound.Verdict::itemId, v -> v));
        assertEquals("100", byId.get(ids.get(0)).note());
        assertEquals(String.valueOf(t0), byId.get(ids.get(0)).got());
        assertEquals("62", byId.get(ids.get(1)).note());
        assertTrue(byId.get(ids.get(1)).ok());
        assertEquals("100", byId.get(ids.get(2)).note());
        assertEquals("0", byId.get(ids.get(3)).note());
        assertNull(byId.get(ids.get(3)).got());
        assertFalse(byId.get(ids.get(4)).ok());
        assertEquals(String.valueOf(t1), byId.get(ids.get(1)).expected());
        verify(quizService).recordGame(eq("bola"), eq("game:qachon:temuriylar"), eq(2), eq(5));

        assertEquals(404, status(() -> service.submit(GameKind.QACHON, "bola", round.roundId(), List.of()))
                .getStatusCode().value());
    }

    @Test
    void qachonSubmitIgnoresLateAnswerOutsideScale() {
        temuriylarFacts();
        RoundDto round = service.round(GameKind.QACHON, "temuriylar", null);
        String id = round.items().get(0).id();

        GameResult result = service.submit(GameKind.QACHON, "bola", round.roundId(), List.of(
                new Answer(id, String.valueOf(round.yearMax() + 500))));

        assertEquals(0, result.score());
        assertTrue(result.verdicts().stream().allMatch(v -> "0".equals(v.note()) && v.got() == null));
    }

    // ============================ O'qituvchi hisoboti yorlig'i ============================

    @Test
    void teacherReportLabelsGameScopes() {
        EraRepository eraRepo = mock(EraRepository.class);
        Era e = new Era();
        ReflectionTestUtils.setField(e, "code", "temuriylar");
        ReflectionTestUtils.setField(e, "nameUz", "Temuriylar davri");
        ReflectionTestUtils.setField(e, "nameRu", "Эпоха Тимуридов");
        when(eraRepo.findByCode("temuriylar")).thenReturn(Optional.of(e));
        ClassroomService classroom = new ClassroomService(
                mock(uz.tiriktarix.classroom.ClassroomRepository.class),
                mock(uz.tiriktarix.profile.LearnerProfileRepository.class),
                mock(uz.tiriktarix.quiz.QuizResultRepository.class),
                mock(uz.tiriktarix.chat.ConversationRepository.class),
                mock(HeroRepository.class), eraRepo, mock(uz.tiriktarix.film.FilmRepository.class),
                mock(uz.tiriktarix.film.FilmWatchRepository.class),
                mock(uz.tiriktarix.profile.AchievementService.class), mock(AvatarService.class),
                mock(uz.tiriktarix.notification.NotificationService.class));

        assertEquals("O'yin · Juftlash · Temuriylar davri", classroom.labelFor("game:juftlash:temuriylar", false));
        assertEquals("Игра · Пары · Эпоха Тимуридов", classroom.labelFor("game:juftlash:temuriylar", true));
        assertEquals("O'yin · Tezkor takror · barcha davrlar", classroom.labelFor("game:tezkor:all", false));
        assertEquals("Игра · Какая эпоха? · все эпохи", classroom.labelFor("game:qaysi-davr:all", true));
        assertEquals("game:yoq:temuriylar", classroom.labelFor("game:yoq:temuriylar", false));
        assertEquals("O'yin · Qachon? · Temuriylar davri", classroom.labelFor("game:qachon:temuriylar", false));
        assertEquals("Игра · Когда? · Эпоха Тимуридов", classroom.labelFor("game:qachon:temuriylar", true));
        // asosiy mavzu o'zgarmaydi: o'yin alohida qator bo'lib qoladi
        assertEquals("game:juftlash:temuriylar", ClassroomService.baseScope("game:juftlash:temuriylar"));
    }
}
