package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.quiz.QuizResultRepository;

/** progress-summary: hisobga bog'langan profilni faqat egasi o'qiydi, GET profil yaratmaydi. */
class ProfileControllerProgressTest {

    private final ProfileService profiles = mock(ProfileService.class);
    private final ProgressSummaryService summaries = mock(ProgressSummaryService.class);
    private final ProfileController controller = new ProfileController(profiles,
            mock(QuizResultRepository.class), mock(ConversationRepository.class),
            mock(AchievementService.class), summaries, mock(DailyQuestService.class),
            mock(NextStepsService.class));

    private static LearnerProfile profile(String clientId, Long userId) {
        LearnerProfile p = new LearnerProfile(clientId);
        if (userId != null) {
            p.attachTo(userId);
        }
        return p;
    }

    @Test
    void unknownClientIdGivesEmptySummaryAndCreatesNothing() {
        when(profiles.find("yoq")).thenReturn(Optional.empty());

        ProgressSummaryService.Summary s = controller.progressSummary("yoq", null);

        assertTrue(s.eras().isEmpty());
        assertTrue(s.heroes().isEmpty());
        assertTrue(s.films().isEmpty());
        verify(profiles, never()).getOrCreate("yoq");
    }

    @Test
    void guestProfileIsReadableByClientId() {
        LearnerProfile guest = profile("g-1", null);
        ProgressSummaryService.Summary expected = ProgressSummaryService.empty();
        when(profiles.find("g-1")).thenReturn(Optional.of(guest));
        when(summaries.summaryOf(guest)).thenReturn(expected);

        assertSame(expected, controller.progressSummary("g-1", null));
    }

    @Test
    void linkedProfileRequiresItsOwner() {
        LearnerProfile linked = profile("u-1", 42L);
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));

        ResponseStatusException anon = assertThrows(ResponseStatusException.class,
                () -> controller.progressSummary("u-1", null));
        assertEquals(403, anon.getStatusCode().value());

        AuthPrincipal stranger = new AuthPrincipal(43L, "u-2", "USER");
        ResponseStatusException other = assertThrows(ResponseStatusException.class,
                () -> controller.progressSummary("u-1", stranger));
        assertEquals(403, other.getStatusCode().value());
        verify(summaries, never()).summaryOf(linked);
    }

    @Test
    void ownerReadsOwnLinkedProfile() {
        LearnerProfile linked = profile("u-1", 42L);
        ProgressSummaryService.Summary expected = ProgressSummaryService.empty();
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));
        when(summaries.summaryOf(linked)).thenReturn(expected);

        assertSame(expected, controller.progressSummary("u-1", new AuthPrincipal(42L, "u-1", "USER")));
    }
}
