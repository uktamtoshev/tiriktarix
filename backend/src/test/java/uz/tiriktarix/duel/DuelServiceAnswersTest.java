package uz.tiriktarix.duel;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.avatar.AvatarService.AvatarLook;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizService;
import uz.tiriktarix.quiz.QuizService.AnswerReview;
import uz.tiriktarix.quiz.QuizService.QuestionDto;

/**
 * V335: bellashuvdagi har bir javob quiz_answers ga tushadi — resultId null
 * (bellashuvda quiz_results yo'q), source DUEL, correct server tekshiruvidan.
 * Ilvirs bilan o'yin ishlatiladi: xona ochilishi bilan boshlanadi, kod va
 * raqibni kutish yo'q.
 */
class DuelServiceAnswersTest {

    private static final long PROFILE_ID = 5L;

    private final QuizService quizService = mock(QuizService.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final AvatarService avatars = mock(AvatarService.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final DuelService service = new DuelService(quizService, profiles, avatars, answers);

    DuelServiceAnswersTest() {
        LearnerProfile profile = new LearnerProfile("client-7");
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(avatars.lookOf(any())).thenReturn(new AvatarLook("MALE", "jangchi", Map.of(), null));
        when(quizService.duelPool("era:temuriylar")).thenReturn(List.of(
                new QuestionDto(1L, "S1", List.of("a", "b"), null, null),
                new QuestionDto(2L, "S2", List.of("a", "b"), null, null)));
        when(quizService.check(anyLong(), anyInt())).thenAnswer(inv -> {
            long id = inv.getArgument(0);
            int chosen = inv.getArgument(1);
            // Har savolda to'g'ri javob — 1-variant
            return new AnswerReview(id, chosen, 1, chosen == 1, null, null);
        });
    }

    private String startBotDuel() {
        return service.createBot("client-7", "Bola", "era:temuriylar", DuelService.BotLevel.OSON).code();
    }

    /** Birinchi savolga javob → bitta yozuv: resultId null, DUEL, bellashuv scope'i, correct serverdan. */
    @Test
    void answerIsRecordedWithDuelSourceAndNoResult() {
        String code = startBotDuel();

        service.answer(code, "client-7", 1L, 1);

        ArgumentCaptor<QuizAnswer> captor = ArgumentCaptor.forClass(QuizAnswer.class);
        verify(answers).save(captor.capture());
        QuizAnswer row = captor.getValue();
        assertNull(row.getResultId());
        assertEquals(PROFILE_ID, row.getProfileId());
        assertEquals(1L, row.getQuestionId());
        assertEquals("era:temuriylar", row.getScope());
        assertEquals(QuizAnswer.SOURCE_DUEL, row.getSource());
        assertEquals(1, row.getChosenIndex());
        assertTrue(row.isCorrect());
        assertFalse(row.isHintUsed());
    }

    /** Noto'g'ri javob ham yoziladi — correct=false; ball esa qo'shilmaydi. */
    @Test
    void wrongAnswerIsRecordedAsIncorrect() {
        String code = startBotDuel();

        DuelService.DuelStateDto state = service.answer(code, "client-7", 1L, 0);

        ArgumentCaptor<QuizAnswer> captor = ArgumentCaptor.forClass(QuizAnswer.class);
        verify(answers).save(captor.capture());
        assertFalse(captor.getValue().isCorrect());
        assertEquals(0, captor.getValue().getChosenIndex());
        assertEquals(0, state.me().score());
    }

    /** Joriy bo'lmagan savolga javob — holat o'zgarmaydi, yozuv ham yo'q. */
    @Test
    void staleQuestionIsNotRecorded() {
        String code = startBotDuel();
        service.answer(code, "client-7", 1L, 1);

        // Endi joriy savol — 2; eski 1 ni qayta yuborish va umuman begona 99
        service.answer(code, "client-7", 1L, 1);
        service.answer(code, "client-7", 99L, 1);

        verify(answers, times(1)).save(any());
    }

    /** Ilvirs answer() ni chaqirmaydi — holatni so'rash bot javobini yozmaydi. */
    @Test
    void botAnswersAreNeverRecorded() {
        String code = startBotDuel();

        service.state(code, "client-7");
        service.state(code, "client-7");

        verify(answers, times(0)).save(any());
    }

    /** Yozuv yiqilsa ham o'yin davom etadi: ball hisoblanadi, kursor siljiydi. */
    @Test
    void failedRecordingDoesNotBreakTheDuel() {
        when(answers.save(any())).thenThrow(new IllegalStateException("db yo'q"));
        String code = startBotDuel();

        DuelService.DuelStateDto state = service.answer(code, "client-7", 1L, 1);

        // 2-savolga o'tildi: eski savolni qayta yuborish endi hisobga olinmaydi
        assertEquals(2L, state.question().id());
    }
}
