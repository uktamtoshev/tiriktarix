package uz.tiriktarix.lesson;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.stream.IntStream;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.lesson.LessonService.LessonDto;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResultRepository;

/** B71 «Mikro-dars»: porsiyalash, o'rin (index/cycleDone), savollarni tanlash va to'liq oqim. */
class LessonServiceTest {

    private static final long ERA_ID = 3L;
    private static final long PROFILE_ID = 5L;

    private final FactCardRepository cards = mock(FactCardRepository.class);
    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final LessonService service = new LessonService(cards, questions, results, eras,
            mock(HeroRepository.class), profiles,
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10, 5, 3, 5), null, null, null, null));

    // ============================ Porsiyalash ============================

    private static List<Integer> sizes(int cardCount, int per) {
        List<Integer> list = IntStream.range(0, cardCount).boxed().toList();
        return LessonService.portions(list, per).stream().map(List::size).toList();
    }

    @Test
    void portionsAreEvenAndWithinFourToSix() {
        assertEquals(List.of(5), sizes(5, 5));
        assertEquals(List.of(5, 5), sizes(10, 5));
        assertEquals(List.of(6, 6), sizes(12, 5));
        // 13 = 5+5+3: dum (3 < 4) alohida qolmaydi, teng taqsimlanadi
        assertEquals(List.of(5, 4, 4), sizes(13, 5));
        assertEquals(List.of(5, 5, 5, 4, 4), sizes(23, 5));
        for (int n = 8; n <= 120; n++) {
            List<Integer> parts = sizes(n, 5);
            assertEquals(n, parts.stream().mapToInt(Integer::intValue).sum(), "yo'qolgan kartochka: " + n);
            assertTrue(parts.stream().allMatch(s -> s >= 4 && s <= 6), n + " → " + parts);
        }
    }

    @Test
    void tinyTopicsStayInOneOrTwoPortions() {
        assertEquals(List.of(1), sizes(1, 5));
        assertEquals(List.of(3), sizes(3, 5));
        assertEquals(List.of(4, 3), sizes(7, 5), "7 ta bitta 7 talik porsiya bo'lmaydi");
        assertTrue(LessonService.portions(List.<Integer>of(), 5).isEmpty());
    }

    @Test
    void portionsKeepOrderAndNonPositiveSizeFallsBackToDefault() {
        List<Integer> cardsInOrder = IntStream.range(0, 13).boxed().toList();
        List<Integer> flat = LessonService.portions(cardsInOrder, 5).stream().flatMap(List::stream).toList();
        assertEquals(cardsInOrder, flat);
        assertEquals(sizes(13, 5), sizes(13, 0));
    }

    // ============================ O'rin ============================

    @Test
    void positionIsDistinctLessonsDoneUntilCycleEnds() {
        assertEquals(new LessonService.Position(0, false), LessonService.position(0, 0, 12));
        assertEquals(new LessonService.Position(3, false), LessonService.position(3, 3, 12));
        assertEquals(new LessonService.Position(11, false), LessonService.position(11, 11, 12));
    }

    @Test
    void cycleDoneWhenEveryLessonWasPassedAndRepeatsAdvance() {
        assertEquals(new LessonService.Position(0, true), LessonService.position(12, 12, 12));
        // takrorlash darsi topshirilgach navbat keyingisiga o'tadi (0 da qotib qolmaydi)
        assertEquals(new LessonService.Position(1, true), LessonService.position(12, 13, 12));
        assertEquals(new LessonService.Position(0, true), LessonService.position(12, 24, 12));
        // kartochkalar kamayib, total < distinct bo'lib qolsa ham chegaradan chiqmaydi
        assertEquals(new LessonService.Position(2, true), LessonService.position(12, 14, 4));
        assertEquals(new LessonService.Position(0, false), LessonService.position(5, 5, 0));
    }

    // ============================ Mavzu manzili ============================

    @Test
    void topicParsingAcceptsOnlyEraAndHero() {
        assertEquals(new LessonService.Topic("era", "temuriylar"), LessonService.parseTopic("era:temuriylar"));
        assertEquals(new LessonService.Topic("hero", "amir-temur"), LessonService.parseTopic("hero:amir-temur"));
        for (String bad : new String[] {null, "", "era", "era:", ":x", "film:3", "era:a:b", "riddle"}) {
            ResponseStatusException e = assertThrows(ResponseStatusException.class,
                    () -> LessonService.parseTopic(bad), String.valueOf(bad));
            assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
        }
    }

    @Test
    void scopeFormatMatchesQuizSubmitGrammar() {
        assertEquals("lesson:era:temuriylar:3", LessonService.scopeOf("era:temuriylar", 3));
    }

    // ============================ Savollar ============================

    private static QuizQuestion question(long id, Long cardId) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setEraId(ERA_ID);
        q.setFactCardId(cardId);
        return q;
    }

    private static List<Long> ids(List<QuizQuestion> list) {
        return list.stream().map(QuizQuestion::getId).toList();
    }

    @Test
    void enoughLinkedQuestionsAreCappedAndPoolIsNotTouched() {
        List<QuizQuestion> linked = List.of(question(1, 10L), question(2, 10L), question(3, 11L), question(4, 11L));

        List<QuizQuestion> picked = LessonService.pickQuestions(linked,
                () -> { throw new AssertionError("pul kerak emas"); }, 3, new Random(1));

        assertEquals(3, picked.size());
        assertTrue(linked.containsAll(picked));
    }

    @Test
    void fewLinkedQuestionsAreToppedUpFromTopicPoolWithoutDuplicates() {
        List<QuizQuestion> linked = List.of(question(1, 10L));
        List<QuizQuestion> pool = List.of(question(1, 10L), question(2, null), question(3, null), question(4, null));

        List<QuizQuestion> picked = LessonService.pickQuestions(linked, () -> pool, 3, new Random(7));

        assertEquals(3, picked.size());
        assertEquals(1L, picked.get(0).getId(), "avval kartochkaga tayangani");
        assertEquals(3, ids(picked).stream().distinct().count());
    }

    @Test
    void twoLinkedQuestionsAreEnoughAndEmptyPoolGivesEmptyList() {
        List<QuizQuestion> two = List.of(question(1, 10L), question(2, 10L));
        assertEquals(2, LessonService.pickQuestions(two, List::of, 3, new Random(1)).size());
        assertTrue(LessonService.pickQuestions(List.of(), List::of, 3, new Random(1)).isEmpty());
    }

    // ============================ To'liq oqim ============================

    private FactCard card(long id) {
        FactCard c = new FactCard();
        ReflectionTestUtils.setField(c, "id", id);
        c.setEraId(ERA_ID);
        c.setTopicUz("Mavzu " + id);
        c.setFactUz("Fakt " + id);
        c.setDetailUz("Uzun batafsil matn " + id);
        c.setDetailRu("Подробный текст " + id);
        c.setVerified(true);
        return c;
    }

    private void givenEraWithCards(int count) {
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
        List<FactCard> list = new ArrayList<>(LongStream.rangeClosed(1, count).mapToObj(this::card).toList());
        Collections.shuffle(list, new Random(3));
        when(cards.findByEraIdAndVerifiedTrue(ERA_ID)).thenReturn(list);
    }

    private void givenProgress(long distinct, long attempts) {
        LearnerProfile profile = new LearnerProfile("client-7");
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.find("client-7")).thenReturn(Optional.of(profile));
        when(results.countDistinctScopeStartingWith(PROFILE_ID, "lesson:era:temuriylar:")).thenReturn(distinct);
        when(results.countByProfileIdAndScopeStartingWith(PROFILE_ID, "lesson:era:temuriylar:")).thenReturn(attempts);
    }

    @Test
    void firstLessonHasLightCardsInIdOrderAndMatchingQuestions() {
        givenEraWithCards(13);
        when(questions.findByFactCardIdIn(anyCollection())).thenReturn(
                List.of(question(1, 1L), question(2, 2L), question(3, 3L), question(4, 4L)));

        LessonDto lesson = service.next("era:temuriylar", "client-7");

        assertEquals(0, lesson.index());
        assertEquals(3, lesson.total());
        assertFalse(lesson.cycleDone());
        assertEquals("lesson:era:temuriylar:0", lesson.scope());
        assertEquals(List.of(1L, 2L, 3L, 4L, 5L), lesson.cards().stream().map(c -> c.id()).toList());
        assertTrue(lesson.cards().stream().allMatch(c -> c.detailUz() == null && c.detailRu() == null && c.hasDetail()));
        assertEquals(3, lesson.questions().size());
    }

    @Test
    void indexFollowsPassedLessonsAndGuestStartsAtZero() {
        givenEraWithCards(13);
        givenProgress(1, 1);
        when(questions.findByFactCardIdIn(anyCollection())).thenReturn(List.of(question(1, 6L), question(2, 7L)));

        LessonDto second = service.next("era:temuriylar", "client-7");
        assertEquals(1, second.index());
        assertEquals(List.of(6L, 7L, 8L, 9L), second.cards().stream().map(c -> c.id()).toList());

        LessonDto guest = service.next("era:temuriylar", null);
        assertEquals(0, guest.index());
        verify(profiles, never()).getOrCreate(any());
    }

    @Test
    void allLessonsPassedGivesCycleDoneAndRestartsFromFirst() {
        givenEraWithCards(13);
        givenProgress(3, 3);
        when(questions.findByFactCardIdIn(anyCollection())).thenReturn(List.of(question(1, 1L), question(2, 2L)));

        LessonDto lesson = service.next("era:temuriylar", "client-7");

        assertTrue(lesson.cycleDone());
        assertEquals(0, lesson.index());
        assertEquals("lesson:era:temuriylar:0", lesson.scope());
    }

    @Test
    void questionsOfAnotherEraAreFilteredAndPoolFillsIn() {
        givenEraWithCards(5);
        QuizQuestion foreign = question(1, 1L);
        foreign.setEraId(99L);
        when(questions.findByFactCardIdIn(anyCollection())).thenReturn(List.of(foreign));
        when(questions.findByEraId(ERA_ID)).thenReturn(List.of(question(2, null), question(3, null)));

        LessonDto lesson = service.next("era:temuriylar", "client-7");

        assertEquals(List.of(2L, 3L), lesson.questions().stream().map(q -> q.id()).sorted().toList());
    }

    @Test
    void missingEraCardsOrQuestionsAre404() {
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
        when(cards.findByEraIdAndVerifiedTrue(anyLong())).thenReturn(List.of());
        assertEquals(HttpStatus.NOT_FOUND,
                assertThrows(ResponseStatusException.class, () -> service.next("era:temuriylar", "c")).getStatusCode());

        givenEraWithCards(5);
        when(questions.findByFactCardIdIn(anyCollection())).thenReturn(List.of());
        when(questions.findByEraId(eq(ERA_ID))).thenReturn(List.of());
        ResponseStatusException noQuestions = assertThrows(ResponseStatusException.class,
                () -> service.next("era:temuriylar", "c"));
        assertEquals(HttpStatus.NOT_FOUND, noQuestions.getStatusCode());
        assertEquals("Bu mavzuda savollar hali yo'q", noQuestions.getReason());

        assertEquals(HttpStatus.NOT_FOUND,
                assertThrows(ResponseStatusException.class, () -> service.next("era:yoq", "c")).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND,
                assertThrows(ResponseStatusException.class, () -> service.next("film:1", "c")).getStatusCode());
    }
}
