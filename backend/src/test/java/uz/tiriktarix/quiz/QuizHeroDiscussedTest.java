package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.review.ReviewService;

/** B19: mikro-sinov suhbatda muhokama qilingan kartochkalardan boshlanadi, qolgani tasodifiy to'ldiriladi. */
class QuizHeroDiscussedTest {

    private static final long HERO_ID = 3L;

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final QuizService service = new QuizService(questions, mock(QuizResultRepository.class),
            mock(QuizAnswerRepository.class), heroes, mock(EraRepository.class), mock(FilmRepository.class),
            mock(FilmWatchService.class), mock(ProfileService.class), mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10, 5, 3, 5), null, null, null, null),
            mock(ReviewService.class), mock(FactCardRepository.class));

    QuizHeroDiscussedTest() {
        Hero hero = new Hero();
        ReflectionTestUtils.setField(hero, "id", HERO_ID);
        when(heroes.findBySlug("temur")).thenReturn(Optional.of(hero));
    }

    private static QuizQuestion q(long id, Long cardId) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setHeroId(HERO_ID);
        q.setFactCardId(cardId);
        q.setOptions(List.of("a", "b", "c"));
        return q;
    }

    @Test
    void muhokamaSavollariBirinchiVaMikroSinovHajmigaTolgaziladi() {
        QuizQuestion a = q(1, 11L);
        QuizQuestion b = q(2, 22L);
        List<QuizQuestion> all = List.of(a, b, q(3, 33L), q(4, null), q(5, 55L), q(6, 66L), q(7, 77L));
        when(questions.findByHeroIdAndFactCardIdIn(anyLong(), any())).thenReturn(List.of(a, b));
        when(questions.findByHeroId(HERO_ID)).thenReturn(all);

        List<QuizService.QuestionDto> quiz = service.heroQuizDiscussed("temur", List.of(22L, 11L));

        assertEquals(5, quiz.size());
        // Birinchi ikkitasi — muhokama tartibida (22, so'ng 11)
        assertEquals(2L, quiz.get(0).id());
        assertEquals(1L, quiz.get(1).id());
        assertEquals(5, quiz.stream().map(QuizService.QuestionDto::id).distinct().count());
    }

    @Test
    void savollarYetmasaBorichaQaytadi() {
        QuizQuestion a = q(1, 11L);
        when(questions.findByHeroIdAndFactCardIdIn(anyLong(), any())).thenReturn(List.of(a));
        when(questions.findByHeroId(HERO_ID)).thenReturn(List.of(a, q(2, null)));

        List<QuizService.QuestionDto> quiz = service.heroQuizDiscussed("temur", List.of(11L));

        assertEquals(2, quiz.size());
        assertTrue(quiz.stream().anyMatch(d -> d.id() == 1L));
    }

    @Test
    void bittaKartochkaButunSinovniEgallamaydi() {
        QuizQuestion a1 = q(1, 11L);
        QuizQuestion a2 = q(2, 11L);
        QuizQuestion a3 = q(3, 11L);
        QuizQuestion b = q(4, 22L);
        when(questions.findByHeroIdAndFactCardIdIn(anyLong(), any())).thenReturn(List.of(a1, a2, a3, b));
        when(questions.findByHeroId(HERO_ID)).thenReturn(List.of(a1, a2, a3, b));

        List<QuizService.QuestionDto> quiz = service.heroQuizDiscussed("temur", List.of(11L, 22L), 2);

        // Navbat bilan: har kartochkadan bittadan
        assertEquals(2, quiz.size());
        assertTrue(quiz.stream().anyMatch(d -> d.id() == 4L));
    }
}
