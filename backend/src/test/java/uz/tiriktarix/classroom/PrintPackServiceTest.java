package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.classroom.PrintPackService.PrintPack;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;

/** B63 «Chop etish»: seed barqarorligi, n chegarasi, xulosa, qahramonlar, noma'lum mavzu. */
class PrintPackServiceTest {

    private static final long ERA_ID = 4L;

    private final EraRepository eras = mock(EraRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final FactCardRepository cards = mock(FactCardRepository.class);
    private final PrintPackService service = new PrintPackService(eras, heroes, questions, cards);

    private Era era(String bio, String description) {
        Era e = new Era();
        ReflectionTestUtils.setField(e, "id", ERA_ID);
        e.setCode("temuriylar");
        e.setNameUz("Temuriylar davri");
        e.setNameRu("Эпоха Темуридов");
        e.setBiographyUz(bio);
        e.setDescriptionUz(description);
        e.setDescriptionRu("Описание эпохи");
        ReflectionTestUtils.setField(e, "country", "UZ");
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(e));
        return e;
    }

    private static QuizQuestion question(long id) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        ReflectionTestUtils.setField(q, "questionUz", "Savol " + id);
        ReflectionTestUtils.setField(q, "options", List.of("a", "b", "c", "d"));
        ReflectionTestUtils.setField(q, "correctIndex", 2);
        ReflectionTestUtils.setField(q, "explanationUz", "Izoh " + id);
        return q;
    }

    private static FactCard card(long id, String detail, String questionRu) {
        FactCard c = new FactCard();
        ReflectionTestUtils.setField(c, "id", id);
        c.setQuestionUz("Kartochka " + id + "?");
        ReflectionTestUtils.setField(c, "questionRu", questionRu);
        c.setFactUz("Fakt " + id);
        c.setDetailUz(detail);
        return c;
    }

    private static Hero hero(long id, String slug, Long eraId) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "id", id);
        h.setSlug(slug);
        h.setNameUz("Ism " + slug);
        ReflectionTestUtils.setField(h, "eraId", eraId);
        return h;
    }

    private void questionsOfEra(int count) {
        when(questions.findByEraId(ERA_ID)).thenReturn(
                IntStream.rangeClosed(1, count).mapToObj(PrintPackServiceTest::question).toList());
    }

    private static List<Long> ids(PrintPack p) {
        return p.questions().stream().map(PrintPackService.PrintQuestion::id).toList();
    }

    @Test
    void sameSeedGivesSameSetAndOrder() {
        era("", "Tavsif");
        questionsOfEra(30);
        List<Long> a = ids(service.build("era:temuriylar", 10, 7));
        List<Long> b = ids(service.build("era:temuriylar", 10, 7));
        assertEquals(a, b);
        assertEquals(10, a.size());
        assertFalse(a.equals(ids(service.build("era:temuriylar", 10, 8))));
    }

    @Test
    void sizeIsClampedToFiveAndTwenty() {
        era("", "Tavsif");
        questionsOfEra(40);
        assertEquals(20, service.build("era:temuriylar", 50, 1).questions().size());
        assertEquals(5, service.build("era:temuriylar", 1, 1).questions().size());
        assertEquals(5, service.build("era:temuriylar", -3, 1).questions().size());
    }

    @Test
    void smallPoolReturnsAllQuestions() {
        era("", "Tavsif");
        questionsOfEra(7);
        assertEquals(7, service.build("era:temuriylar", 15, 1).questions().size());
    }

    @Test
    void questionsCarryTheKeyAndExplanation() {
        era("", "Tavsif");
        questionsOfEra(6);
        PrintPackService.PrintQuestion q = service.build("era:temuriylar", 5, 1).questions().get(0);
        assertEquals(2, q.correctIndex());
        assertTrue(q.explanationUz().startsWith("Izoh"));
    }

    @Test
    void summaryTakesTwoSectionsAndStripsMarkdown() {
        era("## Boshlanish\nBirinchi **muhim** bo'lim.\n\n## O'rtasi\nIkkinchi *bo'lim* matni.\n\n## Oxiri\nUchinchi bo'lim.", "Tavsif");
        PrintPack p = service.build("era:temuriylar", 10, 1);
        assertEquals("Birinchi muhim bo'lim.\n\nIkkinchi bo'lim matni.", p.summaryUz());
        assertFalse(p.summaryUz().contains("#"));
        assertFalse(p.summaryUz().contains("*"));
        assertFalse(p.summaryUz().contains("Uchinchi"));
    }

    @Test
    void emptyBiographyFallsBackToDescription() {
        era("  ", "Qisqa tavsif");
        PrintPack p = service.build("era:temuriylar", 10, 1);
        assertEquals("Qisqa tavsif", p.summaryUz());
        assertEquals("Описание эпохи", p.summaryRu());
    }

    @Test
    void longSummaryIsCutAtSentenceBoundary() {
        String sentence = "Bu bir gap uchun matn bo'lib, uzunligi yetarli darajada. ";
        String bio = "## Bo'lim\n" + sentence.repeat(60);
        era(bio, "Tavsif");
        String s = service.build("era:temuriylar", 10, 1).summaryUz();
        assertTrue(s.length() <= PrintPackService.SUMMARY_MAX);
        assertTrue(s.endsWith("."));
    }

    @Test
    void erasTopThreeHeroesByFameWithMatchingEra() {
        era("", "Tavsif");
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(
                hero(1, "a", 99L), hero(2, "b", ERA_ID), hero(3, "c", ERA_ID), hero(4, "d", 99L),
                hero(5, "e", ERA_ID), hero(6, "f", ERA_ID)));
        PrintPack p = service.build("era:temuriylar", 10, 1);
        assertEquals(List.of("b", "c", "e"), p.heroes().stream().map(PrintPackService.PrintHero::slug).toList());
    }

    @Test
    void discussionUsesCardsWithLongestDetail() {
        era("", "Tavsif");
        when(cards.findByEraIdAndVerifiedTrue(ERA_ID)).thenReturn(List.of(
                card(1, "qisqa", "Вопрос 1?"), card(2, "x".repeat(50), null), card(3, "x".repeat(40), "Вопрос 3?"),
                card(4, "x".repeat(60), "Вопрос 4?"), card(5, null, "Вопрос 5?")));
        PrintPack p = service.build("era:temuriylar", 10, 1);
        assertEquals(List.of("Muhokama: Kartochka 4?", "Muhokama: Kartochka 2?", "Muhokama: Kartochka 3?"),
                p.discussionUz());
        // 2-kartochkada ruscha savol yo'q — jimgina tashlanadi
        assertEquals(2, p.discussionRu().size());
    }

    @Test
    void unknownScopeIsBadRequest() {
        when(eras.findByCode("yoq")).thenReturn(Optional.empty());
        for (String scope : new String[]{"era:yoq", "film:x", "temuriylar", "era:", ":x", "", null}) {
            ResponseStatusException e = assertThrows(ResponseStatusException.class,
                    () -> service.build(scope, 10, 1), String.valueOf(scope));
            assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
        }
    }

    @Test
    void heroScopeUsesHeroQuestionsAndHeroItself() {
        Hero h = hero(9, "amir-temur", ERA_ID);
        h.setBirthYear(1336);
        when(heroes.findBySlug("amir-temur")).thenReturn(Optional.of(h));
        when(questions.findByHeroId(9L)).thenReturn(List.of(question(100), question(101), question(102)));
        PrintPack p = service.build("hero:amir-temur", 10, 3);
        assertEquals(3, p.questions().size());
        assertEquals(1, p.heroes().size());
        assertEquals("amir-temur", p.heroes().get(0).slug());
        assertEquals("Ism amir-temur", p.titleUz());
        assertNull(p.summaryRu());
    }
}
