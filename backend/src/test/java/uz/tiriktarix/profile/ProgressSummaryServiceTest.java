package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/** Katalog kartalaridagi progress: eng yaxshi natija, suhbat va ko'rilgan filmlar. */
class ProgressSummaryServiceTest {

    private static final long PROFILE_ID = 7L;
    private static final String CLIENT_ID = "client-7";

    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final ConversationRepository conversations = mock(ConversationRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final FilmWatchRepository watches = mock(FilmWatchRepository.class);
    private final ProgressSummaryService service =
            new ProgressSummaryService(results, conversations, heroes, watches);

    private final LearnerProfile profile = profile();

    private static LearnerProfile profile() {
        LearnerProfile p = new LearnerProfile(CLIENT_ID);
        ReflectionTestUtils.setField(p, "id", PROFILE_ID);
        return p;
    }

    private static QuizResult result(String scope, int score, int total) {
        return new QuizResult(PROFILE_ID, scope, score, total, 0);
    }

    private static Hero hero(String slug) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "slug", slug);
        return h;
    }

    private void givenResults(QuizResult... rs) {
        when(results.findByProfileIdOrderByCreatedAtDesc(PROFILE_ID)).thenReturn(List.of(rs));
    }

    @Test
    void emptyProfileGivesEmptyMaps() {
        givenResults();
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.Summary s = service.summaryOf(profile);

        assertTrue(s.eras().isEmpty());
        assertTrue(s.heroes().isEmpty());
        assertTrue(s.films().isEmpty());
    }

    @Test
    void bestEraResultIsChosenByShareWithDifficultyFromSuffix() {
        givenResults(result("era:temuriylar:easy", 10, 20),
                result("era:temuriylar:hard", 14, 20));
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.EraProgress era = service.summaryOf(profile).eras().get("temuriylar");

        assertEquals(new ProgressSummaryService.EraProgress(14, 20, "HARD", 2), era);
    }

    @Test
    void equalShareFavoursHigherScore() {
        givenResults(result("era:x:easy", 5, 10), result("era:x:medium", 10, 20));
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.EraProgress era = service.summaryOf(profile).eras().get("x");

        assertEquals(10, era.best());
        assertEquals("MEDIUM", era.difficulty());
    }

    @Test
    void riddleAndFilmResultsAreIgnored() {
        givenResults(result("riddle", 1, 1), result("film:3", 5, 5));
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.Summary s = service.summaryOf(profile);

        assertTrue(s.eras().isEmpty());
        assertTrue(s.heroes().isEmpty());
    }

    @Test
    void heroWithTalkAndQuizHasBoth() {
        givenResults(result("hero:amir-temur:medium", 4, 5));
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(11L, CLIENT_ID)));
        when(heroes.findAllById(any())).thenReturn(List.of(hero("amir-temur")));
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.HeroProgress h = service.summaryOf(profile).heroes().get("amir-temur");

        assertEquals(new ProgressSummaryService.HeroProgress(true, 4, 5, 1), h);
    }

    @Test
    void talkedWithoutQuizHasNullQuizBest() {
        givenResults();
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(
                List.of(new Conversation(11L, CLIENT_ID), new Conversation(11L, CLIENT_ID)));
        when(heroes.findAllById(any())).thenReturn(List.of(hero("amir-temur")));
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.HeroProgress h = service.summaryOf(profile).heroes().get("amir-temur");

        assertTrue(h.talked());
        assertNull(h.quizBest());
        assertNull(h.quizTotal());
        assertEquals(0, h.attempts());
    }

    @Test
    void quizWithoutTalkIsNotTalked() {
        givenResults(result("hero:mirzo-ulugbek:easy", 3, 5));
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of());

        ProgressSummaryService.HeroProgress h = service.summaryOf(profile).heroes().get("mirzo-ulugbek");

        assertFalse(h.talked());
        assertEquals(3, h.quizBest());
    }

    @Test
    void onlyCompletedFilmsAreListed() {
        givenResults();
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        FilmWatch done = new FilmWatch(PROFILE_ID, 3L);
        done.setCompletedAt(OffsetDateTime.now());
        FilmWatch started = new FilmWatch(PROFILE_ID, 4L);
        started.setStartedAt(OffsetDateTime.now());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of(done, started));

        assertEquals(List.of(3L), service.summaryOf(profile).films());
    }

    @Test
    void refAndDifficultyParsing() {
        assertEquals("temuriylar", ProgressSummaryService.refOf("era:temuriylar:hard", "era:"));
        assertEquals("temuriylar", ProgressSummaryService.refOf("era:temuriylar", "era:"));
        assertNull(ProgressSummaryService.refOf("hero:x:easy", "era:"));
        assertNull(ProgressSummaryService.refOf("era:", "era:"));
        assertEquals("EASY", ProgressSummaryService.difficultyOf("era:x"));
        assertEquals("MEDIUM", ProgressSummaryService.difficultyOf("hero:x:medium"));
        assertEquals("HARD", ProgressSummaryService.difficultyOf("era:x:hard"));
        assertEquals("EASY", ProgressSummaryService.difficultyOf("era:x:weird"));
    }
}
