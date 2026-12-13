package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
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

/** «Kim bu?» (B47): umumiy kunlik yozuv {@code recordDaily} va «eng yaxshi natijalar» dan chiqarish. */
class QuizServiceRecordDailyTest {

    private static final long PROFILE_ID = 9L;

    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(mock(QuizQuestionRepository.class), results,
            mock(QuizAnswerRepository.class), mock(HeroRepository.class), mock(EraRepository.class),
            mock(FilmRepository.class), mock(FilmWatchService.class), profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            mock(ReviewService.class));

    private final LearnerProfile profile = new LearnerProfile("client-9");

    QuizServiceRecordDailyTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-9")).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenAnswer(inv -> {
            profile.addXp(inv.getArgument(1));
            return new ProfileService.Activity(profile, new LearnerProfile.TouchResult(true, false, 0, false));
        });
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void firstRecordOfTheDayGetsGivenXp() {
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(eq(PROFILE_ID), eq("kimbu:amir-temur"), any()))
                .thenReturn(false);

        QuizService.GameResultXp xp = service.recordDaily("client-9", "kimbu:amir-temur", 2, 4, 9);

        assertTrue(xp.firstAttempt());
        assertEquals(9, xp.xpEarned());
        ArgumentCaptor<QuizResult> saved = ArgumentCaptor.forClass(QuizResult.class);
        verify(results).saveAndFlush(saved.capture());
        assertEquals("kimbu:amir-temur", saved.getValue().getScope());
        assertEquals(2, saved.getValue().getScore());
        assertEquals(4, saved.getValue().getTotal());
        assertEquals(9, saved.getValue().getXpEarned());
        verify(profiles).recordActivityDetailed("client-9", 9);
    }

    @Test
    void repeatOfTheDayGetsNoXpButIsStillWritten() {
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(anyLong(), anyString(), any())).thenReturn(true);

        QuizService.GameResultXp xp = service.recordDaily("client-9", "kimbu:amir-temur", 4, 4, 15);

        assertFalse(xp.firstAttempt());
        assertEquals(0, xp.xpEarned());
        ArgumentCaptor<QuizResult> saved = ArgumentCaptor.forClass(QuizResult.class);
        verify(results).saveAndFlush(saved.capture());
        assertEquals(0, saved.getValue().getXpEarned());
        assertEquals(4, saved.getValue().getScore());
    }

    @Test
    void recordDailyOnceSkipsWhenAlreadyRecordedTodayUnderLock() {
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(anyLong(), anyString(), any())).thenReturn(true);

        assertNull(service.recordDailyOnce("client-9", "kimbu:amir-temur", 4, 4, 15));

        // Tekshiruvdan oldin profil qulflanadi; ikkinchi qator va XP yo'q
        org.mockito.InOrder order = org.mockito.Mockito.inOrder(profiles, results);
        order.verify(profiles).lockForUpdate(PROFILE_ID);
        order.verify(results).existsByProfileIdAndScopeAndCreatedAtAfter(anyLong(), anyString(), any());
        verify(results, org.mockito.Mockito.never()).saveAndFlush(any());
        verify(profiles, org.mockito.Mockito.never()).recordActivityDetailed(any(), anyInt());
    }

    @Test
    void recordGameStillUsesGameXp() {
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(anyLong(), anyString(), any())).thenReturn(false);

        assertEquals(QuizService.gameXp(6, 6), service.recordGame("client-9", "game:juftlash:temuriylar", 6, 6).xpEarned());
    }

    @Test
    void bestScoresSkipKimBu() {
        List<QuizService.BestScore> best = QuizService.bestScoresOf(List.of(
                new QuizResult(PROFILE_ID, "kimbu:amir-temur", 4, 4, 15),
                new QuizResult(PROFILE_ID, "hero:amir-temur", 3, 5, 10)));

        assertEquals(1, best.size());
        assertEquals("hero:amir-temur", best.get(0).baseScope());
    }

    @Test
    void kimBuScopeCannotBeSubmittedThroughQuizEndpoint() {
        List<QuizService.AnswerItem> answers = List.of(new QuizService.AnswerItem(1L, 0, null));
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.submit("client-9", "kimbu:x", QuizService.Difficulty.EASY, answers));
        assertEquals(400, ex.getStatusCode().value());
    }
}
