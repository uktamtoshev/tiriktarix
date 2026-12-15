package uz.tiriktarix.quiz;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ProbeService;
import uz.tiriktarix.config.IpRateLimiter;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.BestScore;
import uz.tiriktarix.quiz.QuizService.Difficulty;
import uz.tiriktarix.quiz.QuizService.QuestionDto;
import uz.tiriktarix.quiz.QuizService.SubmitResult;

@RestController
@RequestMapping("/api/quiz")
public class QuizController {

    public record SubmitRequest(@NotBlank @Size(max = 64) String clientId, @NotBlank @Size(max = 200) String scope,
                                Difficulty difficulty,
                                @NotEmpty @Size(max = QuizService.MAX_ANSWERS) List<AnswerItem> answers) {

        Difficulty difficultyOrDefault() {
            return difficulty == null ? Difficulty.EASY : difficulty;
        }
    }

    /** Bitta savolni darhol tekshirish — savolma-savol rejimi uchun. */
    public record CheckRequest(@NotNull Long questionId, int chosenIndex) {
    }

    /** Savolma-savol javob (B22): {@code hintUsed} — shu savolda maslahat ochilgan. */
    public record AnswerRequest(@NotNull Long questionId, int chosenIndex, boolean hintUsed) {
    }

    private final QuizService quizService;
    private final ProbeService probeService;
    private final ProfileService profileService;
    private final IpRateLimiter limiter;

    /*
      Darhol tekshiruv (/check, /answer, /hint) to'g'ri javobni qaytaradi. Savol id lari ketma-ket,
      shuning uchun cheklovsiz butun bankning kaliti (halol nazorat savollari ham) bir necha daqiqada
      yig'ib olinardi. Chegara saxiy: sinf (bitta IP, 30 bola) bemalol test yechadi.
     */
    private static final int MAX_CHECKS_PER_IP = 1500;
    private static final long CHECK_WINDOW_MS = 10 * 60_000L;

    public QuizController(QuizService quizService, ProbeService probeService, ProfileService profileService,
                          IpRateLimiter limiter) {
        this.quizService = quizService;
        this.probeService = probeService;
        this.profileService = profileService;
        this.limiter = limiter;
    }

    @GetMapping("/hero/{slug}")
    public List<QuestionDto> heroQuiz(@PathVariable String slug,
                                      @RequestParam(required = false) Integer size,
                                      @RequestParam(required = false) String clientId,
                                      @AuthenticationPrincipal AuthPrincipal principal) {
        // clientId berilsa va suhbatda muhokama qilingan kartochkalar bo'lsa (B19) — savollar shulardan.
        // Hisobga bog'langan profilning suhbat mavzularini faqat egasi oladi: begonaga clientId
        // e'tiborga olinmaydi va oddiy test beriladi.
        if (clientId != null && !clientId.isBlank()
                && probeService.isOwnerOrGuest(clientId, principal == null ? null : principal.clientId())) {
            List<Long> discussed = probeService.discussedFactCardIds(slug, clientId);
            if (!discussed.isEmpty()) {
                return size == null ? quizService.heroQuizDiscussed(slug, discussed)
                        : quizService.heroQuizDiscussed(slug, discussed, QuizService.clampSize(size, 0));
            }
        }
        return size == null ? quizService.heroQuiz(slug) : quizService.heroQuiz(slug, QuizService.clampSize(size, 0));
    }

    /**
     * «Birinchi sandiq» (B34): ro'yxatdan o'tmagan bola uchun 3 savol (rasmli ajdodlar afzal).
     * {@code grade} — sinf (7–9); noma'lum bo'lsa eng birinchi davr.
     */
    @GetMapping("/starter")
    public List<QuizService.StarterQuestionDto> starterQuiz(@RequestParam(required = false) Integer grade) {
        return quizService.starterQuiz(grade);
    }

    @GetMapping("/era/{code}")
    public List<QuestionDto> eraQuiz(@PathVariable String code,
                                     @RequestParam(required = false) Integer size) {
        return size == null ? quizService.eraQuiz(code) : quizService.eraQuiz(code, QuizService.clampSize(size, 0));
    }

    @GetMapping("/riddle")
    public QuestionDto riddleOfDay() {
        return quizService.riddleOfDay();
    }

    /** Film testi: savollar film qahramoni va/yoki davri pulidan olinadi. */
    @GetMapping("/film/{id}")
    public List<QuestionDto> filmQuiz(@PathVariable Long id,
                                      @RequestParam(required = false) Integer size) {
        return size == null ? quizService.filmQuiz(id) : quizService.filmQuiz(id, QuizService.clampSize(size, 0));
    }

    /** Savolma-savol rejimi: darhol to'g'ri javob va izoh. XP bermaydi. */
    @PostMapping("/check")
    public QuizService.AnswerReview check(@Valid @RequestBody CheckRequest request, HttpServletRequest http) {
        limiter.hit("quiz-check", IpRateLimiter.clientIp(http), MAX_CHECKS_PER_IP, CHECK_WINDOW_MS);
        return quizService.check(request.questionId(), request.chosenIndex());
    }

    /**
     * Davr/qahramon testida savolma-savol javob: /check bilan bir xil tahlil
     * ({@code hintUsed} ham qaytadi). XP va yozuv — faqat submit da.
     */
    @PostMapping("/answer")
    public QuizService.AnswerReview answer(@Valid @RequestBody AnswerRequest request, HttpServletRequest http) {
        limiter.hit("quiz-check", IpRateLimiter.clientIp(http), MAX_CHECKS_PER_IP, CHECK_WINDOW_MS);
        return quizService.check(request.questionId(), request.chosenIndex(), request.hintUsed());
    }

    /** Savolga maslahat: kartochkaning birinchi mos jumlasi; kartochkasiz savolga — 404. */
    @GetMapping("/hint/{id}")
    public QuizService.HintDto hint(@PathVariable Long id, HttpServletRequest http) {
        limiter.hit("quiz-check", IpRateLimiter.clientIp(http), MAX_CHECKS_PER_IP, CHECK_WINDOW_MS);
        return quizService.hint(id);
    }

    /** Mavzu bo'yicha eng yaxshi natijalar («Oltin uchun yana N ta» maslahati uchun). */
    @GetMapping("/best/{clientId}")
    public List<BestScore> bestScores(@PathVariable String clientId,
                                      @AuthenticationPrincipal AuthPrincipal principal) {
        return quizService.bestScores(clientId, principal == null ? null : principal.clientId());
    }

    @PostMapping("/submit")
    public SubmitResult submit(@Valid @RequestBody SubmitRequest request,
                               @AuthenticationPrincipal AuthPrincipal principal) {
        // Hisobga bog'langan profilga natija (XP, seriya, topshiriq bajarilishi) faqat egasidan
        profileService.requireOwnerIfLinked(request.clientId(), principal == null ? null : principal.clientId());
        return quizService.submit(request.clientId(), request.scope(),
                request.difficultyOrDefault(), request.answers());
    }
}
