package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.AnswerReview;
import uz.tiriktarix.quiz.QuizService.Difficulty;
import uz.tiriktarix.quiz.QuizService.SubmitResult;
import uz.tiriktarix.review.ReviewService;

/**
 * B22: maslahat bilan to'g'ri topilgan savol XP da yarim og'irlik oladi;
 * HARD da maslahat yo'q (server rad etadi); quiz_answers.hint_used saqlanadi;
 * tahlilga kartochka va qahramon maydonlari qo'shiladi.
 */
class QuizHintXpTest {

    private static final long PROFILE_ID = 5L;
    private static final long ERA_ID = 3L;

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final FactCardRepository cards = mock(FactCardRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(questions, results, answers, heroes, eras,
            mock(FilmRepository.class), mock(FilmWatchService.class), profiles,
            mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            mock(ReviewService.class), cards);

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizHintXpTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(profiles.recordActivity(any(), anyInt())).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenReturn(
                new ProfileService.Activity(profile, new LearnerProfile.TouchResult(false, false, 0, false)));
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
    }

    private QuizQuestion question(long id) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setEraId(ERA_ID);
        q.setOptions(List.of("a", "b", "c"));
        q.setCorrectIndex(1);
        when(questions.findById(id)).thenReturn(Optional.of(q));
        return q;
    }

    /**
     * {@code correct} savoldan birinchi {@code hinted} tasi maslahat bilan; qolgan
     * {@code total - correct} ta javob xato (maslahatsiz).
     */
    private SubmitResult submit(Difficulty difficulty, int total, int correct, int hinted) {
        List<AnswerItem> items = new ArrayList<>();
        for (int i = 0; i < total; i++) {
            question(i + 1);
            boolean right = i < correct;
            items.add(new AnswerItem((long) (i + 1), right ? 1 : 0, i < hinted));
        }
        return service.submit("client-7", "era:temuriylar", difficulty, items);
    }

    /** Seriya bonusi (alohida qoida) ni olib tashlab, faqat maslahat qoidasi bo'yicha XP. */
    private static int baseXp(SubmitResult result) {
        return result.xpEarned() - result.streakBonusXp();
    }

    @Test
    void perfectWithoutHintsPaysFullBand() {
        assertEquals(15, baseXp(submit(Difficulty.EASY, 10, 10, 0)));
    }

    @Test
    void perfectWithAllHintsPaysHalfBand() {
        assertEquals(8, baseXp(submit(Difficulty.EASY, 10, 10, 10)), "round(15 × 0.5) = 8");
    }

    @Test
    void twoHintsAmongFiveCorrectScaleTheBand() {
        // 5/10 → o'rta band 15; round(15 × (5 − 1) / 5) = 12
        assertEquals(12, baseXp(submit(Difficulty.MEDIUM, 10, 5, 2)));
    }

    @Test
    void hintOnWrongAnswerCostsNothing() {
        // maslahat faqat to'g'ri topilgan savol uchun hisoblanadi: 8/10 bu yerda xato javoblarda
        List<AnswerItem> items = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            question(i + 1);
            items.add(new AnswerItem((long) (i + 1), i < 8 ? 1 : 0, i >= 8));
        }
        SubmitResult result = service.submit("client-7", "era:temuriylar", Difficulty.EASY, items);
        assertEquals(15, baseXp(result));
    }

    @Test
    void hintAdjustedIsIdentityWithoutHints() {
        assertEquals(35, QuizService.hintAdjusted(35, 9, 0));
        assertEquals(0, QuizService.hintAdjusted(0, 3, 3));
        assertEquals(8, QuizService.hintAdjusted(15, 10, 10));
    }

    @Test
    void hintInHardIsRejected() {
        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> submit(Difficulty.HARD, 3, 3, 1));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
        verify(answers, never()).saveAll(any());
    }

    @Test
    void hardWithoutHintsIsFine() {
        assertEquals(35, baseXp(submit(Difficulty.HARD, 10, 10, 0)));
    }

    @Test
    void hintFlagIsStoredPerAnswerAndEchoedInReviews() {
        SubmitResult result = submit(Difficulty.EASY, 3, 3, 1);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<QuizAnswer>> captor = ArgumentCaptor.forClass(Iterable.class);
        verify(answers).saveAll(captor.capture());
        List<QuizAnswer> rows = new ArrayList<>();
        captor.getValue().forEach(rows::add);
        assertTrue(rows.get(0).isHintUsed());
        assertFalse(rows.get(1).isHintUsed());
        assertFalse(rows.get(2).isHintUsed());
        assertTrue(result.reviews().get(0).hintUsed());
        assertFalse(result.reviews().get(1).hintUsed());
    }

    @Test
    void reviewCarriesVerifiedCardAndHero() {
        QuizQuestion q = question(1L);
        q.setFactCardId(10L);
        q.setHeroId(7L);
        FactCard card = new FactCard();
        ReflectionTestUtils.setField(card, "id", 10L);
        ReflectionTestUtils.setField(card, "verified", true);
        ReflectionTestUtils.setField(card, "factUz", "Fakt matni.");
        ReflectionTestUtils.setField(card, "factRu", "Текст факта.");
        when(cards.findById(10L)).thenReturn(Optional.of(card));
        Hero hero = new Hero();
        ReflectionTestUtils.setField(hero, "id", 7L);
        ReflectionTestUtils.setField(hero, "slug", "amir-temur");
        ReflectionTestUtils.setField(hero, "nameUz", "Amir Temur");
        ReflectionTestUtils.setField(hero, "nameRu", "Амир Темур");
        when(heroes.findById(7L)).thenReturn(Optional.of(hero));

        AnswerReview review = service.check(1L, 1, true);

        assertTrue(review.correct());
        assertEquals(10L, review.factCardId());
        assertEquals("Fakt matni.", review.factUz());
        assertEquals("Текст факта.", review.factRu());
        assertEquals("amir-temur", review.heroSlug());
        assertEquals("Amir Temur", review.heroNameUz());
        assertEquals("Амир Темур", review.heroNameRu());
        assertTrue(review.hintUsed());
    }

    @Test
    void unverifiedCardIsNotExposed() {
        QuizQuestion q = question(1L);
        q.setFactCardId(10L);
        FactCard card = new FactCard();
        ReflectionTestUtils.setField(card, "id", 10L);
        ReflectionTestUtils.setField(card, "verified", false);
        ReflectionTestUtils.setField(card, "factUz", "Yashirin.");
        when(cards.findById(10L)).thenReturn(Optional.of(card));

        AnswerReview review = service.check(1L, 0);

        assertFalse(review.correct());
        assertEquals(null, review.factCardId());
        assertEquals(null, review.factUz());
        assertEquals(null, review.heroSlug());
    }
}
