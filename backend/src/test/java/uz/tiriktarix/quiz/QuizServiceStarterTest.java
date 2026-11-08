package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.Difficulty;
import uz.tiriktarix.quiz.QuizService.StarterQuestionDto;
import uz.tiriktarix.quiz.QuizService.SubmitResult;
import uz.tiriktarix.review.ReviewService;

/**
 * B34 «Birinchi sandiq»: GET starter (sinfning birinchi davri, rasmli ajdodlar afzal) va
 * {@code starter} scope i (har to'g'ri javobga xpPerCorrect, umrida bir marta).
 */
class QuizServiceStarterTest {

    private static final long PROFILE_ID = 5L;
    private static final long ANCIENT_ERA = 1L;
    private static final long ARAB_ERA = 2L;
    private static final long HERO_WITH_PORTRAIT = 11L;
    private static final long HERO_WITH_PORTRAIT_2 = 12L;
    private static final long HERO_WITHOUT_PORTRAIT = 13L;

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(questions, results, mock(QuizAnswerRepository.class),
            heroes, eras, mock(FilmRepository.class), mock(FilmWatchService.class),
            profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10, 5, 3, 5), null, null, null, null),
            mock(ReviewService.class));

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizServiceStarterTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenAnswer(inv -> {
            profile.addXp(inv.getArgument(1));
            return new ProfileService.Activity(profile, new LearnerProfile.TouchResult(true, false, 0, false));
        });
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        when(eras.findByCode("qadimgi")).thenReturn(Optional.of(era(ANCIENT_ERA)));
        when(eras.findByCode("arab")).thenReturn(Optional.of(era(ARAB_ERA)));
        List<Hero> all = List.of(
                hero(HERO_WITH_PORTRAIT, ANCIENT_ERA, "/img/a.jpg"),
                hero(HERO_WITH_PORTRAIT_2, ANCIENT_ERA, "/img/b.jpg"),
                hero(HERO_WITHOUT_PORTRAIT, ANCIENT_ERA, null),
                hero(20L, ARAB_ERA, "/img/c.jpg"));
        when(heroes.findByEraId(ANCIENT_ERA)).thenReturn(all.subList(0, 3));
        when(heroes.findByEraId(ARAB_ERA)).thenReturn(all.subList(3, 4));
        when(heroes.findAllById(any())).thenAnswer(inv -> {
            java.util.Collection<Long> ids = inv.getArgument(0);
            return all.stream().filter(h -> ids.contains(h.getId())).toList();
        });
    }

    private static Era era(long id) {
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", id);
        return era;
    }

    private static Hero hero(long id, long eraId, String portrait) {
        Hero hero = new Hero();
        ReflectionTestUtils.setField(hero, "id", id);
        hero.setSlug("hero-" + id);
        hero.setNameUz("Ajdod " + id);
        hero.setNameRu("Предок " + id);
        hero.setEraId(eraId);
        hero.setPortraitUrl(portrait);
        return hero;
    }

    private QuizQuestion question(long id, Long heroId, Long eraId) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setHeroId(heroId);
        q.setEraId(eraId);
        q.setQuestionUz("Savol " + id);
        q.setOptions(List.of("a", "b", "c", "d"));
        q.setCorrectIndex(1);
        return q;
    }

    // ============================ GET starter ============================

    @Test
    void gradeSevenTakesTheFirstEraOfTheGrade() {
        QuizQuestion a = question(1, HERO_WITH_PORTRAIT, ANCIENT_ERA);
        QuizQuestion b = question(2, HERO_WITH_PORTRAIT_2, ANCIENT_ERA);
        QuizQuestion c = question(3, HERO_WITHOUT_PORTRAIT, ANCIENT_ERA);
        when(questions.findByEraId(ANCIENT_ERA)).thenReturn(List.of());
        when(questions.findByHeroIdIn(any())).thenReturn(List.of(a, b, c));

        List<StarterQuestionDto> quiz = service.starterQuiz(7);

        assertEquals(3, quiz.size());
        assertTrue(quiz.stream().allMatch(q -> "qadimgi".equals(q.eraCode())));
    }

    @Test
    void unknownOrOutOfRangeGradeFallsBackToTheAncientEra() {
        when(questions.findByEraId(ANCIENT_ERA)).thenReturn(List.of(question(1, null, ANCIENT_ERA)));

        assertEquals("qadimgi", service.starterQuiz(null).get(0).eraCode());
        assertEquals("qadimgi", service.starterQuiz(3).get(0).eraCode());
    }

    @Test
    void portraitHeroesComeFirstAndHeroesAreVaried() {
        List<QuizQuestion> pool = new ArrayList<>();
        // rasmsiz ajdodning ko'p savoli, rasmli ikki ajdodning ikkitadan savoli
        for (long i = 1; i <= 6; i++) {
            pool.add(question(i, HERO_WITHOUT_PORTRAIT, ANCIENT_ERA));
        }
        pool.add(question(7, HERO_WITH_PORTRAIT, ANCIENT_ERA));
        pool.add(question(8, HERO_WITH_PORTRAIT, ANCIENT_ERA));
        pool.add(question(9, HERO_WITH_PORTRAIT_2, ANCIENT_ERA));
        pool.add(question(10, HERO_WITH_PORTRAIT_2, ANCIENT_ERA));

        for (int attempt = 0; attempt < 20; attempt++) {
            List<QuizQuestion> picked = QuizService.pickStarter(pool,
                    Set.of(HERO_WITH_PORTRAIT, HERO_WITH_PORTRAIT_2), 3);

            assertEquals(3, picked.size());
            assertEquals(2, picked.stream().filter(q -> q.getHeroId() != HERO_WITHOUT_PORTRAIT).count(),
                    "rasmli ikki ajdod birinchi o'rinda, har biridan bittadan");
            assertEquals(3, picked.stream().map(QuizQuestion::getHeroId).distinct().count());
        }
    }

    @Test
    void dtoCarriesHeroAndPortraitButNoAnswer() {
        when(questions.findByEraId(ANCIENT_ERA)).thenReturn(List.of(question(1, HERO_WITH_PORTRAIT, ANCIENT_ERA)));
        when(questions.findAllByOrderByIdAsc()).thenReturn(List.of());

        StarterQuestionDto dto = service.starterQuiz(7).get(0);

        assertEquals("hero-11", dto.heroSlug());
        assertEquals("Ajdod 11", dto.heroNameUz());
        assertEquals("Предок 11", dto.heroNameRu());
        assertEquals("/img/a.jpg", dto.portraitUrl());
        assertEquals(4, dto.options().size());
    }

    @Test
    void shortEraIsTopUpFromTheWholeBank() {
        when(questions.findByEraId(ANCIENT_ERA)).thenReturn(List.of(question(1, null, ANCIENT_ERA)));
        when(questions.findAllByOrderByIdAsc()).thenReturn(List.of(
                question(1, null, ANCIENT_ERA), question(2, null, ARAB_ERA), question(3, null, ARAB_ERA)));

        List<StarterQuestionDto> quiz = service.starterQuiz(7);

        assertEquals(3, quiz.size());
        assertEquals(3, quiz.stream().map(StarterQuestionDto::id).distinct().count());
    }

    @Test
    void emptyBankIs404() {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.starterQuiz(7));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
    }

    // ============================ submit starter ============================

    private SubmitResult submitStarter(String pattern) {
        List<AnswerItem> items = new ArrayList<>();
        for (int i = 0; i < pattern.length(); i++) {
            when(questions.findById((long) (i + 1))).thenReturn(Optional.of(question(i + 1, null, ANCIENT_ERA)));
            items.add(new AnswerItem((long) (i + 1), pattern.charAt(i) == 'x' ? 1 : 0, null));
        }
        return service.submit("client-7", "starter", Difficulty.EASY, items);
    }

    @Test
    void firstAttemptPaysScoreTimesXpPerCorrect() {
        SubmitResult result = submitStarter("xx.");

        assertTrue(result.firstAttempt());
        assertEquals(20, result.xpEarned());
        assertEquals(20, result.totalXp());
        assertEquals(0, result.streakBonusXp());
    }

    @Test
    void perfectStarterIsThirtyAndGivesNoShield() {
        SubmitResult result = submitStarter("xxx");

        assertEquals(30, result.xpEarned());
        assertFalse(result.shieldGranted());
    }

    @Test
    void secondStarterPaysNothing() {
        when(results.findByProfileIdAndScope(PROFILE_ID, "starter"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "starter", 1, 3, 10)));

        SubmitResult result = submitStarter("xxx");

        assertFalse(result.firstAttempt());
        assertEquals(0, result.xpEarned());
        assertFalse(result.recordBeaten());
    }

    @Test
    void moreThanThreeAnswersIs400() {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> submitStarter("xxxx"));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
    }

    @Test
    void starterIsNotAValidDuelTopic() {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.duelPool("starter"));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
    }
}
