package uz.tiriktarix.assignment;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizService;

/** O'quvchi tomoni (B27): o'z topshiriqlari va flesh-kartalar to'plami fakti. Kirgan hisob talab qilinadi. */
@RestController
@RequestMapping("/api/classroom")
public class PupilAssignmentController {

    public record CardSessionRequest(String scope, int cards) {
    }

    /** «Xatolar ustida ish» topshirig'iga javoblar. */
    public record AnswersRequest(List<QuizService.AnswerItem> answers) {
    }

    private final AssignmentService service;
    private final QuizService quizService;

    public PupilAssignmentController(AssignmentService service, QuizService quizService) {
        this.service = service;
        this.quizService = quizService;
    }

    /** Yon ta'sir: bajarilganlar yoziladi va bonus XP beriladi (bir marta). */
    @GetMapping("/assignments/mine")
    public List<AssignmentService.MyAssignment> mine(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.mine(pupil);
    }

    /** «Xatolar ustida ish» savollari: o'qituvchi tanlagan ro'yxat, faqat shu sinf o'quvchisiga. */
    @GetMapping("/assignments/{id}/questions")
    public List<QuizService.QuestionDto> questions(@AuthenticationPrincipal AuthPrincipal pupil,
                                                   @PathVariable Long id) {
        return service.pupilQuestions(pupil, id).stream().map(QuizService.QuestionDto::from).toList();
    }

    /** Javoblar quiz_answers ga yoziladi (topshiriq shundan hisoblanadi); XP yo'q, bonus alohida. */
    @PostMapping("/assignments/{id}/submit")
    public QuizService.SubmitResult submit(@AuthenticationPrincipal AuthPrincipal pupil,
                                           @PathVariable Long id,
                                           @RequestBody(required = false) AnswersRequest request) {
        if (request == null || request.answers() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        List<Long> ids = service.pupilQuestions(pupil, id).stream().map(QuizQuestion::getId).toList();
        return quizService.submitAssignment(pupil.clientId(), id, ids, request.answers());
    }

    @PostMapping("/cards-session")
    public void cardsSession(@AuthenticationPrincipal AuthPrincipal pupil,
                             @RequestBody(required = false) CardSessionRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        service.recordCardSession(pupil, request.scope(), request.cards());
    }
}
