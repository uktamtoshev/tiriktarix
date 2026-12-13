package uz.tiriktarix.assignment;

import java.time.OffsetDateTime;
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

    /**
     * Halol nazorat tahlili (B91): ball, savollar va har javobning tahlili (to'g'ri variant, izoh,
     * fakt kartochkasi — B22 dagi kabi). Faqat muddatdan keyin.
     */
    public record RevealDto(Long id, String titleUz, String titleRu, int score, int total,
                            OffsetDateTime submittedAt, List<QuizService.QuestionDto> questions,
                            List<QuizService.AnswerReview> reviews) {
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

    /*
      Eski «/assignments/{id}/questions» olib tashlandi: u savollarni OPEN/LOCKED holatiga
      qaramay berardi — halol nazoratni chetlab o'tish yo'li edi. Savollar endi faqat /sheet da.
    */

    /** Topshiriq sahifasi (B57/B91): holat (OPEN/SUBMITTED/LOCKED/REVEALED) va savollar (to'g'ri javobsiz). */
    @GetMapping("/assignments/{id}/sheet")
    public AssignmentService.Sheet sheet(@AuthenticationPrincipal AuthPrincipal pupil, @PathVariable Long id) {
        return service.sheet(pupil, id);
    }

    /** Halol nazorat tahlili (B91): muddatgacha 409, natija yo'q — 404. */
    @GetMapping("/assignments/{id}/review")
    public RevealDto review(@AuthenticationPrincipal AuthPrincipal pupil, @PathVariable Long id) {
        AssignmentService.Reveal r = service.revealFor(pupil, id);
        // Savollar revealFor da bitta so'rovda yuklangan — tahlil ham N+1 siz
        List<QuizService.AnswerReview> reviews = quizService.reviewAll(r.questions(), r.answers());
        return new RevealDto(r.assignment().getId(), r.assignment().getTitleUz(), r.assignment().getTitleRu(),
                r.result().getScore(), r.result().getTotal(), r.result().getCreatedAt(),
                r.questions().stream().map(QuizService.QuestionDto::from).toList(), reviews);
    }

    /**
     * Javoblar quiz_answers ga yoziladi (topshiriq shundan hisoblanadi); XP yo'q, bonus alohida.
     * Halol nazorat (B91): «muddatdan keyin» rejimida javob niqoblanadi ({@link AssignmentService#masked}).
     */
    @PostMapping("/assignments/{id}/submit")
    public QuizService.SubmitResult submit(@AuthenticationPrincipal AuthPrincipal pupil,
                                           @PathVariable Long id,
                                           @RequestBody(required = false) AnswersRequest request) {
        if (request == null || request.answers() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        AssignmentService.SubmitTicket ticket = service.ticket(pupil, id, request.answers().size());
        // Yopiq nazoratda varaq bank id lari o'rniga token beradi (AssignmentService.sheet) — qaytaramiz
        List<QuizService.AnswerItem> answers = ticket.sealed()
                ? AssignmentService.fromTokens(id, ticket.questionIds(), request.answers())
                : request.answers();
        QuizService.SubmitResult res = quizService.submitAssignment(pupil.clientId(), id, ticket.questionIds(),
                answers, ticket.sealed());
        return ticket.sealed() ? AssignmentService.masked(res) : res;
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
