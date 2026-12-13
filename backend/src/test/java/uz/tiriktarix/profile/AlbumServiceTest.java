package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/** Ajdodlar albomi (B48): suhbat yoki 2 ta turli to'g'ri javob kartani ochadi. */
class AlbumServiceTest {

    private static final long PROFILE_ID = 7L;
    private static final String CLIENT_ID = "client-7";

    private final HeroRepository heroes = mock(HeroRepository.class);
    private final ConversationRepository conversations = mock(ConversationRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final AlbumService service = new AlbumService(heroes, conversations, answers, questions, results);

    private static Hero hero(long id, String slug, String tier) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "id", id);
        ReflectionTestUtils.setField(h, "slug", slug);
        ReflectionTestUtils.setField(h, "fameTier", tier);
        ReflectionTestUtils.setField(h, "eraId", 1L);
        return h;
    }

    private static List<Object[]> rows(long... pairs) {
        List<Object[]> out = new ArrayList<>();
        for (int i = 0; i < pairs.length; i += 2) {
            out.add(new Object[] {pairs[i], pairs[i + 1]});
        }
        return out;
    }

    @BeforeEach
    void defaults() {
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(
                hero(11L, "amir-temur", "S"), hero(12L, "ulugbek", "A"), hero(13L, "navoiy", "B")));
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of());
        when(answers.countCorrectQuestionsByHero(PROFILE_ID)).thenReturn(List.of());
        when(questions.countGroupedByHero()).thenReturn(rows(11L, 30L, 12L, 5L));
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "kimbu:")).thenReturn(List.of());
    }

    @Test
    void conversationOpensCardViaTalk() {
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(11L, CLIENT_ID)));

        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ");

        AlbumService.Card card = album.cards().get("amir-temur");
        assertTrue(card.opened());
        assertEquals(AlbumService.VIA_TALK, card.via());
        assertEquals(1, album.opened());
        assertEquals(3, album.total());
        assertEquals("UZ", album.country());
    }

    @Test
    void twoDistinctCorrectQuestionsOpenCardViaQuiz() {
        when(answers.countCorrectQuestionsByHero(PROFILE_ID)).thenReturn(rows(12L, 2L));

        AlbumService.Card card = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ").cards().get("ulugbek");

        assertTrue(card.opened());
        assertEquals(AlbumService.VIA_QUIZ, card.via());
        assertEquals(2, card.correct());
    }

    @Test
    void oneCorrectQuestionKeepsCardClosed() {
        when(answers.countCorrectQuestionsByHero(PROFILE_ID)).thenReturn(rows(12L, 1L));

        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ");
        AlbumService.Card card = album.cards().get("ulugbek");

        assertFalse(card.opened());
        assertNull(card.via());
        assertEquals(1, card.correct());
        assertEquals(0, album.opened());
    }

    @Test
    void correctCountIsCappedAtQuizToOpen() {
        when(answers.countCorrectQuestionsByHero(PROFILE_ID)).thenReturn(rows(11L, 5L));

        AlbumService.Card card = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ").cards().get("amir-temur");

        assertEquals(AlbumService.QUIZ_TO_OPEN, card.correct());
        assertTrue(card.opened());
    }

    @Test
    void talkWinsOverQuiz() {
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(11L, CLIENT_ID)));
        when(answers.countCorrectQuestionsByHero(PROFILE_ID)).thenReturn(rows(11L, 2L));

        AlbumService.Card card = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ").cards().get("amir-temur");

        assertEquals(AlbumService.VIA_TALK, card.via());
        assertEquals(2, card.correct());
    }

    @Test
    void heroWithoutQuestionsHasNoQuestionsFlag() {
        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ");

        assertTrue(album.cards().get("amir-temur").hasQuestions());
        assertFalse(album.cards().get("navoiy").hasQuestions());
    }

    @Test
    void missingProfileSkipsAnswersButCountsConversations() {
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(13L, CLIENT_ID)));

        AlbumService.Album album = service.albumOf(null, CLIENT_ID, "UZ");

        verify(answers, never()).countCorrectQuestionsByHero(any());
        assertTrue(album.cards().get("navoiy").opened());
        assertEquals(1, album.opened());
    }

    @Test
    void totalAndKeyOrderFollowFameOrder() {
        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ");

        assertEquals(3, album.total());
        assertEquals(List.of("amir-temur", "ulugbek", "navoiy"), new ArrayList<>(album.cards().keySet()));
        assertEquals(0, album.opened());
    }

    @Test
    void conversationWithoutHeroIsIgnored() {
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(null, CLIENT_ID)));

        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ");

        assertEquals(0, album.opened());
    }

    @Test
    void otherCountryUsesItsOwnHeroes() {
        when(heroes.findByCountryOrderByFame("RU")).thenReturn(List.of(hero(21L, "petr-1", "S")));

        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "RU");

        assertEquals("RU", album.country());
        assertEquals(1, album.total());
        assertEquals(List.of("petr-1"), new ArrayList<>(album.cards().keySet()));
    }

    // ============================ «Kim bu?» (B47) ============================

    @Test
    void guessedKimBuOpensCardViaKimbu() {
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "kimbu:"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "kimbu:navoiy", 3, 4, 12)));

        AlbumService.Album album = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ");
        AlbumService.Card card = album.cards().get("navoiy");

        assertTrue(card.opened());
        assertEquals(AlbumService.VIA_KIMBU, card.via());
        assertEquals(1, album.opened());
    }

    @Test
    void failedKimBuKeepsCardClosed() {
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "kimbu:"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "kimbu:navoiy", 0, 4, 0)));

        AlbumService.Card card = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ").cards().get("navoiy");

        assertFalse(card.opened());
        assertNull(card.via());
    }

    @Test
    void talkWinsOverKimBu() {
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(11L, CLIENT_ID)));
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "kimbu:"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "kimbu:amir-temur", 4, 4, 15)));

        AlbumService.Card card = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ").cards().get("amir-temur");

        assertEquals(AlbumService.VIA_TALK, card.via());
    }

    @Test
    void quizWinsOverKimBu() {
        when(answers.countCorrectQuestionsByHero(PROFILE_ID)).thenReturn(rows(12L, 2L));
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "kimbu:"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "kimbu:ulugbek", 1, 4, 6)));

        AlbumService.Card card = service.albumOf(PROFILE_ID, CLIENT_ID, "UZ").cards().get("ulugbek");

        assertEquals(AlbumService.VIA_QUIZ, card.via());
    }

    @Test
    void missingProfileDoesNotQueryKimBuResults() {
        service.albumOf(null, CLIENT_ID, "UZ");

        verify(results, never()).findByProfileIdAndScopeStartingWith(any(), any());
    }

    /**
     * Halol nazorat (B91): yopiq testning savollar bo'yicha natijasi albomda ko'rinmasin —
     * so'rov «assignment:» javoblarini chiqarib tashlaydi (JPQL ni shu yerda tekshiramiz,
     * repozitoriy testlarda mock).
     */
    @Test
    void albumQueryExcludesHonestAssignmentAnswers() throws NoSuchMethodException {
        String jpql = QuizAnswerRepository.class.getMethod("countCorrectQuestionsByHero", Long.class)
                .getAnnotation(org.springframework.data.jpa.repository.Query.class).value();
        assertTrue(jpql.contains("a.scope not like 'assignment:%'"), jpql);
    }
}
