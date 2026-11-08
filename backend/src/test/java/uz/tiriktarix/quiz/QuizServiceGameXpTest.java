package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.review.ReviewService;

/** B73: o'yin XP si (kuniga bir marta, 5 dan kam element — XP yo'q) va /api/quiz/submit dagi himoya. */
class QuizServiceGameXpTest {

    private static final long PROFILE_ID = 9L;

    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(mock(QuizQuestionRepository.class), results,
            mock(QuizAnswerRepository.class), mock(HeroRepository.class), mock(EraRepository.class),
            mock(FilmRepository.class), mock(FilmWatchService.class), profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            mock(ReviewService.class));

    private final LearnerProfile profile = new LearnerProfile("client-9");

    QuizServiceGameXpTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-9")).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenAnswer(inv -> {
            profile.addXp(inv.getArgument(1));
            return new ProfileService.Activity(profile, new LearnerProfile.TouchResult(true, false, 0, false));
        });
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void gameXpBands() {
        assertEquals(20, QuizService.gameXp(4, 5));
        assertEquals(10, QuizService.gameXp(3, 6));
        assertEquals(0, QuizService.gameXp(2, 6));
        assertEquals(20, QuizService.gameXp(8, 8));
        assertEquals(10, QuizService.gameXp(5, 8));
        assertEquals(0, QuizService.gameXp(0, 8));
    }

    @Test
    void smallRoundGivesNoXp() {
        assertEquals(0, QuizService.gameXp(4, 4));
        assertEquals(0, QuizService.gameXp(1, 1));
    }

    @Test
    void firstGameOfTheDayGivesXpAndIsRecorded() {
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(eq(PROFILE_ID), eq("game:juftlash:temuriylar"), any()))
                .thenReturn(false);

        QuizService.GameResultXp xp = service.recordGame("client-9", "game:juftlash:temuriylar", 6, 6);

        assertTrue(xp.firstAttempt());
        assertEquals(20, xp.xpEarned());
        ArgumentCaptor<QuizResult> saved = ArgumentCaptor.forClass(QuizResult.class);
        verify(results).saveAndFlush(saved.capture());
        assertEquals("game:juftlash:temuriylar", saved.getValue().getScope());
        assertEquals(20, saved.getValue().getXpEarned());
        assertEquals(6, saved.getValue().getTotal());
    }

    @Test
    void secondGameOfTheDayIsPracticeOnly() {
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(anyLong(), anyString(), any())).thenReturn(true);

        QuizService.GameResultXp xp = service.recordGame("client-9", "game:tartibla:temuriylar", 5, 5);

        assertFalse(xp.firstAttempt());
        assertEquals(0, xp.xpEarned());
        // natija baribir yoziladi (o'qituvchi hisoboti uchun)
        verify(results).saveAndFlush(any());
    }

    @Test
    void gameScopeCannotBeSubmittedThroughQuizEndpoint() {
        List<QuizService.AnswerItem> answers = List.of(new QuizService.AnswerItem(1L, 0, null));
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.submit("client-9", "game:tezkor:temuriylar", QuizService.Difficulty.EASY, answers));
        assertEquals(400, ex.getStatusCode().value());
    }
}
