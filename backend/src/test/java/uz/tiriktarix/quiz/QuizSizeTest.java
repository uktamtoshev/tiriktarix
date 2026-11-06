package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;

/**
 * «Sinf jangi» uchun ?size= parametri: chegaralash va davr savollarini
 * so'ralgan songacha qaytarish (bank kichik bo'lsa — borichasi).
 */
class QuizSizeTest {

    @Test
    void bosh_qiymatdaOdatiySon() {
        assertEquals(10, QuizService.clampSize(null, 10));
    }

    @Test
    void oraliqdagiQiymatOzgarmaydi() {
        assertEquals(16, QuizService.clampSize(16, 10));
        assertEquals(1, QuizService.clampSize(1, 10));
        assertEquals(QuizService.MAX_QUIZ_SIZE, QuizService.clampSize(QuizService.MAX_QUIZ_SIZE, 10));
    }

    @Test
    void yuqoriChegaraQirqta() {
        assertEquals(40, QuizService.MAX_QUIZ_SIZE);
        assertEquals(40, QuizService.clampSize(100, 10));
    }

    @Test
    void noldanKichikQiymatBirgaKeltiriladi() {
        assertEquals(1, QuizService.clampSize(0, 10));
        assertEquals(1, QuizService.clampSize(-5, 10));
    }

    @Test
    void eraQuizSoralganSongachaVaBankdanOshmaydi() {
        var questionRepository = mock(QuizQuestionRepository.class);
        var eraRepository = mock(EraRepository.class);
        var era = mock(Era.class);
        when(era.getId()).thenReturn(7L);
        when(eraRepository.findByCode("temuriylar")).thenReturn(Optional.of(era));
        var big = bank(25);
        when(questionRepository.findByEraId(anyLong())).thenReturn(big);

        var service = new QuizService(questionRepository, null, null, null, eraRepository,
                null, null, null, null, null, null);

        assertEquals(16, service.eraQuiz("temuriylar", 16).size());
        assertEquals(25, service.eraQuiz("temuriylar", 40).size());

        var smallBank = bank(5);
        when(questionRepository.findByEraId(anyLong())).thenReturn(smallBank);
        List<QuizService.QuestionDto> small = service.eraQuiz("temuriylar", 16);
        assertTrue(small.size() <= 16);
        assertEquals(5, small.size());
    }

    private static List<QuizQuestion> bank(int n) {
        return LongStream.rangeClosed(1, n).mapToObj(id -> {
            var q = mock(QuizQuestion.class);
            when(q.getId()).thenReturn(id);
            when(q.getQuestionUz()).thenReturn("Savol " + id);
            when(q.getOptions()).thenReturn(List.of("A", "B", "C", "D"));
            return q;
        }).toList();
    }
}
