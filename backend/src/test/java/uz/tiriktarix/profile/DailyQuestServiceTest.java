package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.chat.ChatMessage;
import uz.tiriktarix.chat.ChatMessageRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.profile.DailyQuestService.DailyState;
import uz.tiriktarix.profile.DailyQuestService.Quest;
import uz.tiriktarix.profile.DailyQuestService.QuestKind;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * «Bugun» bloki: to'plam tanlovi (sof funksiya) va progress/sandiq mantig'i
 * repozitoriylarning soxta nusxalari bilan.
 */
class DailyQuestServiceTest {

    private static final String CLIENT = "c-1";
    private static final long PROFILE_ID = 9L;

    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final ChatMessageRepository chatMessages = mock(ChatMessageRepository.class);
    private final FilmWatchRepository filmWatches = mock(FilmWatchRepository.class);
    private final FilmRepository films = mock(FilmRepository.class);
    private final DailyChestRepository chests = mock(DailyChestRepository.class);
    private final AvatarService avatars = mock(AvatarService.class);
    private final DailyQuestService service = new DailyQuestService(profiles, quizResults,
            chatMessages, filmWatches, films, chests, avatars);
    private final LearnerProfile profile = new LearnerProfile(CLIENT);

    DailyQuestServiceTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate(CLIENT)).thenReturn(profile);
        when(films.existsByStatusAndVideoUrlIsNotNull("PUBLISHED")).thenReturn(true);
    }

    private void progress(long quiz, long chat, boolean riddle, long film) {
        when(quizResults.countByProfileIdAndScopeNotAndCreatedAtAfter(eq(PROFILE_ID), eq("riddle"),
                any(OffsetDateTime.class))).thenReturn(quiz);
        when(chatMessages.countUserMessagesSince(eq(CLIENT), eq(ChatMessage.Role.USER),
                any(OffsetDateTime.class))).thenReturn(chat);
        when(quizResults.existsByProfileIdAndScopeAndCreatedAtAfter(eq(PROFILE_ID), eq("riddle"),
                any(OffsetDateTime.class))).thenReturn(riddle);
        when(filmWatches.countByProfileIdAndCompletedAtAfter(eq(PROFILE_ID), any(OffsetDateTime.class)))
                .thenReturn(film);
    }

    // ===== pickKinds =====

    @Test
    void pickKindsDeterministicVaQuizBirinchi() {
        for (long day = 20_000; day < 20_060; day++) {
            List<QuestKind> a = DailyQuestService.pickKinds(7, day, true);
            assertEquals(a, DailyQuestService.pickKinds(7, day, true));
            assertEquals(3, a.size());
            assertEquals(QuestKind.QUIZ, a.get(0));
            assertEquals(3, new HashSet<>(a).size(), "takroriy turlar bo'lmasligi kerak");
        }
    }

    @Test
    void filmSizBoLsaFaqatSuhbatVaTopishmoq() {
        for (long day = 20_000; day < 20_060; day++) {
            assertEquals(List.of(QuestKind.QUIZ, QuestKind.CHAT, QuestKind.RIDDLE),
                    DailyQuestService.pickKinds(3, day, false));
        }
    }

    @Test
    void oyIchidaUchalaJuftUchraydi() {
        Set<List<QuestKind>> pairs = new HashSet<>();
        for (long day = 20_000; day < 20_030; day++) {
            pairs.add(DailyQuestService.pickKinds(11, day, true).subList(1, 3));
        }
        assertEquals(Set.of(
                List.of(QuestKind.CHAT, QuestKind.RIDDLE),
                List.of(QuestKind.CHAT, QuestKind.FILM),
                List.of(QuestKind.RIDDLE, QuestKind.FILM)), pairs);
    }

    // ===== state =====

    @Test
    void stateProgressniTogriMapQiladi() {
        // Bu profil uchun bugungi to'plamni topamiz va har turga turli progress beramiz
        progress(1, 1, true, 5);
        DailyState state = service.state(CLIENT);

        assertEquals(3, state.quests().size());
        assertEquals(QuestKind.QUIZ, state.quests().get(0).kind());
        for (Quest q : state.quests()) {
            switch (q.kind()) {
                case QUIZ -> assertTrue(q.done());
                case CHAT -> {
                    assertEquals(1, q.progress());
                    assertEquals(2, q.target());
                    assertFalse(q.done());
                }
                case RIDDLE -> assertTrue(q.done());
                case FILM -> {
                    // 5 ta ko'rilgan film maqsad (1) dan oshmasligi kerak
                    assertEquals(1, q.progress());
                    assertTrue(q.done());
                }
            }
        }
        assertEquals(20, state.chestXp());
        assertFalse(state.chestOpened());
    }

    @Test
    void doneProgressMaqsadgaTengBoLganda() {
        progress(0, 2, false, 0);
        DailyState state = service.state(CLIENT);

        for (Quest q : state.quests()) {
            switch (q.kind()) {
                case QUIZ, RIDDLE, FILM -> assertFalse(q.done());
                case CHAT -> assertTrue(q.done());
            }
        }
        assertFalse(state.allDone());
    }

    @Test
    void hammaBajarilsaAllDone() {
        progress(3, 4, true, 2);
        assertTrue(service.state(CLIENT).allDone());
    }

    // ===== openChest =====

    @Test
    void bajarilmaganBoLsa400() {
        progress(0, 0, false, 0);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.openChest(CLIENT));

        assertEquals(400, e.getStatusCode().value());
        verify(profiles, never()).recordActivity(anyString(), anyInt());
    }

    @Test
    void allaqachonOchilganBoLsaXpBerilmaydi() {
        progress(3, 4, true, 2);
        when(chests.existsByProfileIdAndDay(eq(PROFILE_ID), any(LocalDate.class))).thenReturn(true);

        DailyQuestService.ChestResult result = service.openChest(CLIENT);

        assertTrue(result.alreadyOpened());
        assertFalse(result.opened());
        assertEquals(0, result.xpEarned());
        verify(profiles, never()).recordActivity(anyString(), anyInt());
        verify(chests, never()).saveAndFlush(any(DailyChest.class));
    }

    @Test
    void birinchiMartaYoziladiVaXpBeriladi() {
        progress(3, 4, true, 2);
        LearnerProfile updated = new LearnerProfile(CLIENT);
        updated.touch(LocalDate.now(DailyQuestService.TASHKENT));
        updated.addXp(120);
        when(profiles.recordActivity(CLIENT, 20)).thenReturn(updated);

        DailyQuestService.ChestResult result = service.openChest(CLIENT);

        assertTrue(result.opened());
        assertFalse(result.alreadyOpened());
        assertEquals(20, result.xpEarned());
        assertEquals(120, result.totalXp());
        ArgumentCaptor<DailyChest> saved = ArgumentCaptor.forClass(DailyChest.class);
        verify(chests).saveAndFlush(saved.capture());
        assertEquals(PROFILE_ID, saved.getValue().getProfileId());
        assertEquals("XP", saved.getValue().getRewardKind());
        assertEquals(20, saved.getValue().getRewardValue());
        verify(profiles).recordActivity(CLIENT, 20);
    }

    @Test
    void poygaUniqueBuzilsaAlreadyOpened() {
        progress(3, 4, true, 2);
        when(chests.saveAndFlush(any(DailyChest.class)))
                .thenThrow(new DataIntegrityViolationException("daily_chests_profile_day_uniq"));

        DailyQuestService.ChestResult result = service.openChest(CLIENT);

        assertTrue(result.alreadyOpened());
        assertEquals(0, result.xpEarned());
        verify(profiles, never()).recordActivity(anyString(), anyInt());
    }

    @Test
    void xpBerishYiqilsaSandiqBelgisiOchiriladi() {
        progress(3, 4, true, 2);
        DailyChest saved = new DailyChest(PROFILE_ID, LocalDate.now(DailyQuestService.TASHKENT), "XP", 20);
        when(chests.saveAndFlush(any(DailyChest.class))).thenReturn(saved);
        when(profiles.recordActivity(CLIENT, 20)).thenThrow(new IllegalStateException("db"));

        assertThrows(IllegalStateException.class, () -> service.openChest(CLIENT));

        // Mukofot berilmadi — sandiq yana ochilishi uchun yozuv o'chiriladi
        verify(chests).delete(saved);
    }

    @Test
    void bosHolatdaTopshiriqYoq() {
        DailyState empty = DailyQuestService.emptyState();

        assertTrue(empty.quests().isEmpty());
        assertFalse(empty.allDone());
        assertFalse(empty.chestOpened());
    }
}
