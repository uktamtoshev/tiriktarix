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

/** «Bugun» endpointlari: hisobga bog'langan profilni faqat egasi ko'radi/ochadi, GET profil yaratmaydi. */
class ProfileControllerDailyTest {

    private final ProfileService profiles = mock(ProfileService.class);
    private final DailyQuestService daily = mock(DailyQuestService.class);
    private final ProfileController controller = new ProfileController(profiles,
            mock(QuizResultRepository.class), mock(ConversationRepository.class),
            mock(AchievementService.class), mock(ProgressSummaryService.class), daily);

    private static LearnerProfile profile(String clientId, Long userId) {
        LearnerProfile p = new LearnerProfile(clientId);
        if (userId != null) {
            p.attachTo(userId);
        }
        return p;
    }

    @Test
    void unknownClientIdGivesEmptyStateAndCreatesNothing() {
        when(profiles.find("yoq")).thenReturn(Optional.empty());

        DailyQuestService.DailyState state = controller.daily("yoq", null);

        assertTrue(state.quests().isEmpty());
        verify(profiles, never()).getOrCreate("yoq");
    }

    @Test
    void chestForUnknownProfileIs404() {
        when(profiles.find("yoq")).thenReturn(Optional.empty());

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> controller.openChest("yoq", null));

        assertEquals(404, e.getStatusCode().value());
        verify(daily, never()).openChest("yoq");
    }

    @Test
    void guestProfileIsOpenByClientId() {
        LearnerProfile guest = profile("g-1", null);
        DailyQuestService.DailyState expected = DailyQuestService.emptyState();
        when(profiles.find("g-1")).thenReturn(Optional.of(guest));
        when(daily.stateOf(guest)).thenReturn(expected);

        assertSame(expected, controller.daily("g-1", null));
    }

    @Test
    void linkedProfileStateRequiresItsOwner() {
        LearnerProfile linked = profile("u-1", 42L);
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));

        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> controller.daily("u-1", null)).getStatusCode().value());
        AuthPrincipal stranger = new AuthPrincipal(43L, "u-2", "USER");
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> controller.daily("u-1", stranger)).getStatusCode().value());
        verify(daily, never()).stateOf(linked);
    }

    @Test
    void linkedProfileChestRequiresItsOwner() {
        LearnerProfile linked = profile("u-1", 42L);
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));
        AuthPrincipal stranger = new AuthPrincipal(43L, "u-2", "USER");

        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> controller.openChest("u-1", stranger)).getStatusCode().value());
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> controller.openChest("u-1", null)).getStatusCode().value());
        verify(daily, never()).openChest("u-1");
    }

    @Test
    void ownerOpensOwnChest() {
        LearnerProfile linked = profile("u-1", 42L);
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));

        controller.openChest("u-1", new AuthPrincipal(42L, "u-1", "USER"));

        verify(daily).openChest("u-1");
    }
}
