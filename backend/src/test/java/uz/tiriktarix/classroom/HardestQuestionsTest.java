package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.classroom.QuestionReport.MistakeRow;
import uz.tiriktarix.classroom.QuestionReport.QuestionStat;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizQuestion;

/** «Eng qiyin savollar» va o'quvchi xatolarining sof mantig'i (B57). */
class HardestQuestionsTest {

    private static final OffsetDateTime T0 = OffsetDateTime.parse("2026-11-01T10:00:00+05:00");

    private static QuizQuestion question(long id, int correctIndex) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setQuestionUz("Savol " + id);
        q.setQuestionRu("Вопрос " + id);
        q.setOptions(List.of("A" + id, "B" + id, "C" + id, "D" + id));
        q.setOptionsRu(List.of("а" + id, "б" + id, "в" + id, "г" + id));
        q.setCorrectIndex(correctIndex);
        q.setFactCardId(100 + id);
        return q;
    }

    private static QuizAnswer answer(long profile, long question, int chosen, boolean correct, int minutes) {
        QuizAnswer a = new QuizAnswer(null, profile, question, "era:temuriylar:medium", QuizAnswer.SOURCE_QUIZ,
                chosen, correct, false);
        ReflectionTestUtils.setField(a, "answeredAt", T0.plusMinutes(minutes));
        return a;
    }

    private static Map<Long, QuizQuestion> bank(QuizQuestion... qs) {
        Map<Long, QuizQuestion> m = new HashMap<>();
        for (QuizQuestion q : qs) m.put(q.getId(), q);
        return m;
    }

    /** Savolga ketma-ket javoblar: har bir javob — (tanlangan indeks, to'g'rimi). */
    private static List<QuizAnswer> attempts(long question, int correctIndex, int... chosen) {
        List<QuizAnswer> out = new ArrayList<>();
        for (int i = 0; i < chosen.length; i++) {
            out.add(answer(i + 1, question, chosen[i], chosen[i] == correctIndex, i));
        }
        return out;
    }

    @Test
    void questionWithTwoAttemptsIsExcluded() {
        List<QuizAnswer> answers = attempts(1, 0, 1, 2); // 2 ta urinish — ikkalasi ham xato
        assertTrue(QuestionReport.hardest(answers, bank(question(1, 0)), null).isEmpty());
    }

    @Test
    void sortedByWrongPctThenAttempts() {
        List<QuizAnswer> answers = new ArrayList<>();
        answers.addAll(attempts(1, 0, 0, 0, 1));          // 33 % xato, 3 urinish
        answers.addAll(attempts(2, 0, 1, 1, 0, 0));       // 50 % xato, 4 urinish
        answers.addAll(attempts(3, 0, 1, 2, 3));          // 100 % xato, 3 urinish
        answers.addAll(attempts(4, 0, 1, 1, 0, 0, 1, 0)); // 50 % xato, 6 urinish — ko'proq urinish oldinda
        List<QuestionStat> stats = QuestionReport.hardest(answers,
                bank(question(1, 0), question(2, 0), question(3, 0), question(4, 0)), null);

        assertEquals(List.of(3L, 4L, 2L, 1L), stats.stream().map(QuestionStat::questionId).toList());
        assertEquals(100, stats.get(0).wrongPct());
        assertEquals(50, stats.get(1).wrongPct());
        assertEquals(33, stats.get(3).wrongPct());
    }

    @Test
    void distributionSumsToAttemptsAndCountsNoAnswer() {
        // variantlar: 0 ×2, 1 ×1, 3 ×1, javobsiz (-1) ×1, diapazondan tashqari (9) ×1
        List<QuizAnswer> answers = attempts(1, 0, 0, 0, 1, 3, -1, 9);
        QuestionStat s = QuestionReport.hardest(answers, bank(question(1, 0)), null).get(0);

        assertEquals(List.of(2L, 1L, 0L, 1L, 2L), s.distribution());
        assertEquals(s.attempts(), s.distribution().stream().mapToLong(Long::longValue).sum());
        assertEquals(6, s.attempts());
        assertEquals(6, s.pupils());
        assertEquals(67, s.wrongPct());
        assertEquals("A1", s.options().get(0));
        assertEquals("а1", s.optionsRu().get(0));
        assertEquals(101L, s.factCardId());
    }

    @Test
    void limitedToTenQuestions() {
        List<QuizAnswer> answers = new ArrayList<>();
        QuizQuestion[] qs = new QuizQuestion[12];
        for (int i = 0; i < 12; i++) {
            qs[i] = question(i + 1, 0);
            answers.addAll(attempts(i + 1, 0, 1, 1, 1));
        }
        assertEquals(QuestionReport.HARDEST_LIMIT, QuestionReport.hardest(answers, bank(qs), null).size());
    }

    @Test
    void hintsTopicAndMissingQuestionsAreHandled() {
        List<QuizAnswer> answers = attempts(1, 0, 1, 1, 0);
        ReflectionTestUtils.setField(answers.get(0), "hintUsed", true);
        answers.addAll(attempts(99, 0, 1, 1, 1)); // bazada yo'q savol — tashlanadi

        List<QuestionStat> stats = QuestionReport.hardest(answers, bank(question(1, 0)),
                q -> new QuestionReport.Topic("amir-temur", null, "Amir Temur", "Амир Темур"));

        assertEquals(1, stats.size());
        assertEquals(1, stats.get(0).hintUsed());
        assertEquals("amir-temur", stats.get(0).heroSlug());
        assertEquals("Амир Темур", stats.get(0).scopeLabelRu());
    }

    @Test
    void daysAreNormalised() {
        assertEquals(7, QuestionReport.normalizeDays(7));
        assertEquals(90, QuestionReport.normalizeDays(90));
        assertEquals(30, QuestionReport.normalizeDays(5));
        assertEquals(30, QuestionReport.normalizeDays(-1));
    }

    // ============================== Xatolar ==============================

    @Test
    void mistakeIsFixedWhenLaterAnswerIsCorrect() {
        List<QuizAnswer> answers = List.of(
                answer(1, 1, 2, false, 0),   // xato
                answer(1, 1, 0, true, 10),   // keyin to'g'ri — tuzatilgan
                answer(1, 2, 3, false, 5),   // xato, keyin to'g'ri javob yo'q
                answer(1, 3, 0, true, 1),    // to'g'ri javob avval, xato keyin — tuzatilmagan
                answer(1, 3, 1, false, 20));
        List<MistakeRow> rows = QuestionReport.mistakes(answers, bank(question(1, 0), question(2, 0), question(3, 0)));

        assertEquals(3, rows.size());
        // yangilari birinchi: 3-savol (20 daq), 1-savol (0 daq), 2-savol (5 daq) -> 3, 2, 1
        assertEquals(List.of(3L, 2L, 1L), rows.stream().map(MistakeRow::questionId).toList());
        assertFalse(rows.get(0).fixed());
        assertFalse(rows.get(1).fixed());
        assertTrue(rows.get(2).fixed());
        assertEquals("B3", rows.get(0).chosen());
        assertEquals("A3", rows.get(0).correct());
        assertEquals("б3", rows.get(0).chosenRu());
    }

    @Test
    void repeatedMistakesOnOneQuestionCollapseToTheLatest() {
        List<QuizAnswer> answers = List.of(answer(1, 1, 1, false, 0), answer(1, 1, 2, false, 5));
        List<MistakeRow> rows = QuestionReport.mistakes(answers, bank(question(1, 0)));

        assertEquals(1, rows.size());
        assertEquals("C1", rows.get(0).chosen());
    }

    @Test
    void mistakesLimitedAndIgnoreCorrectOnlyQuestions() {
        List<QuizAnswer> answers = new ArrayList<>();
        QuizQuestion[] qs = new QuizQuestion[130];
        for (int i = 0; i < 130; i++) {
            qs[i] = question(i + 1, 0);
            answers.add(answer(1, i + 1, 1, false, i));
        }
        answers.add(answer(1, 500, 0, true, 0));
        List<MistakeRow> rows = QuestionReport.mistakes(answers, bank(qs));

        assertEquals(QuestionReport.MISTAKES_LIMIT, rows.size());
        assertEquals(130L, rows.get(0).questionId());
    }

    @Test
    void unansweredChoiceShowsDash() {
        List<MistakeRow> rows = QuestionReport.mistakes(List.of(answer(1, 1, -1, false, 0)), bank(question(1, 0)));
        assertEquals("—", rows.get(0).chosen());
    }
}
