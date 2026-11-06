package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.quiz.QuizService.HintDto;

/**
 * B22 maslahat: kartochkaning birinchi jumlasi, unda to'g'ri javob bo'lmasa;
 * bo'lsa — ikkinchisi; ikkalasida ham bo'lsa — kartochka mavzusi.
 */
class QuizHintTest {

    private static final String TOPIC = "Amir Temur davlati";

    // ============================ safeHint (sof mantiq) ============================

    @Test
    void firstSentenceIsUsedWhenItHidesTheAnswer() {
        String fact = "Davlat poytaxti Samarqand bo'lgan. Uni Amir Temur qurdi.";
        assertEquals("Davlat poytaxti Samarqand bo'lgan.", QuizService.safeHint(fact, "Amir Temur", TOPIC));
    }

    @Test
    void sentenceWithCorrectOptionIsSkipped() {
        String fact = "Davlatni Amir Temur asos solgan. Poytaxti Samarqand bo'lgan.";
        assertEquals("Poytaxti Samarqand bo'lgan.", QuizService.safeHint(fact, "Amir Temur", TOPIC));
    }

    @Test
    void comparisonIgnoresCaseAndApostropheVariants() {
        String fact = "AMIR TEMUR davlat qurdi. Poytaxti Samarqand edi.";
        assertEquals("Poytaxti Samarqand edi.", QuizService.safeHint(fact, "amir temur", TOPIC));
        String fact2 = "Mirzo Ulugʻbek rasadxona qurgan. U olim edi.";
        assertEquals("U olim edi.", QuizService.safeHint(fact2, "Ulug'bek", TOPIC));
    }

    @Test
    void bothSentencesContainingTheAnswerFallBackToTopic() {
        String fact = "Amir Temur davlat qurdi. Amir Temur Samarqandni poytaxt qildi. Uchinchi gap.";
        assertEquals(TOPIC, QuizService.safeHint(fact, "Amir Temur", TOPIC));
    }

    @Test
    void singleSentenceWithAnswerFallsBackToTopic() {
        assertEquals(TOPIC, QuizService.safeHint("Amir Temur davlat qurdi.", "Amir Temur", TOPIC));
    }

    @Test
    void emptyOrMissingTextFallsBackToTopic() {
        assertEquals(TOPIC, QuizService.safeHint("", "Amir Temur", TOPIC));
        assertEquals(TOPIC, QuizService.safeHint("   ", "Amir Temur", TOPIC));
        assertEquals(TOPIC, QuizService.safeHint(null, "Amir Temur", TOPIC));
    }

    @Test
    void noTopicAndNoUsableSentenceGivesNull() {
        assertNull(QuizService.safeHint(null, "x", null));
        assertNull(QuizService.safeHint("Amir Temur.", "Amir Temur", " "));
    }

    @Test
    void blankCorrectOptionHidesNothing() {
        assertEquals("Birinchi gap.", QuizService.safeHint("Birinchi gap. Ikkinchi gap.", "", TOPIC));
        assertEquals("Birinchi gap.", QuizService.safeHint("Birinchi gap. Ikkinchi gap.", null, TOPIC));
    }

    // ============================ hint(id) ============================

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final FactCardRepository cards = mock(FactCardRepository.class);
    private final QuizService service = new QuizService(questions, null, null, null, null, null, null,
            null, null, null, null, cards);

    private QuizQuestion question(long id, Long cardId) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setFactCardId(cardId);
        q.setOptions(List.of("Samarqand", "Amir Temur", "Buxoro"));
        q.setOptionsRu(List.of("Самарканд", "Амир Темур", "Бухара"));
        q.setCorrectIndex(1);
        when(questions.findById(id)).thenReturn(Optional.of(q));
        return q;
    }

    private FactCard card(long id, boolean verified, String factUz, String factRu) {
        FactCard c = new FactCard();
        ReflectionTestUtils.setField(c, "id", id);
        ReflectionTestUtils.setField(c, "verified", verified);
        ReflectionTestUtils.setField(c, "factUz", factUz);
        ReflectionTestUtils.setField(c, "factRu", factRu);
        ReflectionTestUtils.setField(c, "topicUz", TOPIC);
        ReflectionTestUtils.setField(c, "topicRu", "Держава Амира Темура");
        when(cards.findById(id)).thenReturn(Optional.of(c));
        return c;
    }

    @Test
    void hintReturnsFirstSafeSentenceInBothLanguages() {
        question(1L, 10L);
        card(10L, true, "Davlat Amir Temur nomi bilan bog'liq. Poytaxti Samarqand.",
                "Державу основал Амир Темур. Столица Самарканд.");

        HintDto hint = service.hint(1L);

        assertEquals(1L, hint.questionId());
        assertEquals(10L, hint.factCardId());
        assertEquals("Poytaxti Samarqand.", hint.hintUz());
        assertEquals("Столица Самарканд.", hint.hintRu());
    }

    @Test
    void hintRuIsNullWithoutRussianFact() {
        question(1L, 10L);
        card(10L, true, "Poytaxti Samarqand edi.", null);

        HintDto hint = service.hint(1L);

        assertEquals("Poytaxti Samarqand edi.", hint.hintUz());
        assertNull(hint.hintRu());
    }

    @Test
    void questionWithoutCardGives404() {
        question(1L, null);
        assertNotFound(() -> service.hint(1L));
    }

    @Test
    void unverifiedCardGives404() {
        question(1L, 10L);
        card(10L, false, "Poytaxti Samarqand edi.", null);
        assertNotFound(() -> service.hint(1L));
    }

    @Test
    void unknownQuestionGives404() {
        when(questions.findById(99L)).thenReturn(Optional.empty());
        assertNotFound(() -> service.hint(99L));
    }

    private static void assertNotFound(Runnable action) {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
    }
}
