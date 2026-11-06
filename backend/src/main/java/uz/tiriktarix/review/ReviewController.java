package uz.tiriktarix.review;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.Arrays;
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
import uz.tiriktarix.quiz.QuizService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.QuestionDto;
import uz.tiriktarix.review.ReviewService.ReviewSubmitResult;
import uz.tiriktarix.review.ReviewService.ReviewSummary;

/**
 * Xatolar daftari. Mehmon (hisobsiz) profil uchun token talab qilinmaydi va clientId
 * bo'yicha ishlaydi; hisobga bog'langan profilni faqat egasi ko'radi va yuboradi
 * ({@link ReviewService#requireOwnerIfLinked}) — clientId reytingda ochiq bo'lgani uchun.
 * XP faqat yopilgan xato uchun (+5), savol esa daftarda bo'lishi shart.
 */
@RestController
@RequestMapping("/api/review")
public class ReviewController {

    public record SubmitRequest(
            @NotEmpty @Size(max = QuizService.MAX_ANSWERS) List<AnswerItem> answers) {
    }

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/{clientId}/summary")
    public ReviewSummary summary(@PathVariable String clientId,
                                 @AuthenticationPrincipal AuthPrincipal principal) {
        reviewService.requireOwnerIfLinked(clientId, principal == null ? null : principal.clientId());
        return reviewService.summary(clientId);
    }

    /** {@code ids=1,2,3} berilsa — aynan shu (ochiq) xatolar, muddat tekshirilmaydi. */
    @GetMapping("/{clientId}/quiz")
    public List<QuestionDto> quiz(@PathVariable String clientId,
                                  @RequestParam(required = false) Integer limit,
                                  @RequestParam(required = false) String ids,
                                  @AuthenticationPrincipal AuthPrincipal principal) {
        reviewService.requireOwnerIfLinked(clientId, principal == null ? null : principal.clientId());
        List<Long> only = parseIds(ids);
        // ids berilgan, lekin birortasi yaroqsiz — muddatli ro'yxatga o'tib ketmaymiz
        if (only != null && only.isEmpty()) {
            return List.of();
        }
        return reviewService.quiz(clientId, ReviewService.clampLimit(limit, only), only);
    }

    @PostMapping("/{clientId}/submit")
    public ReviewSubmitResult submit(@PathVariable String clientId,
                                     @Valid @RequestBody SubmitRequest request,
                                     @AuthenticationPrincipal AuthPrincipal principal) {
        reviewService.requireOwnerIfLinked(clientId, principal == null ? null : principal.clientId());
        return reviewService.submit(clientId, request.answers());
    }

    /** «1,2,x,3» → [1,2,3]: yaroqsiz bo'laklar tashlab yuboriladi, soni chegaralanadi. */
    static List<Long> parseIds(String ids) {
        if (ids == null || ids.isBlank()) {
            return null;
        }
        return Arrays.stream(ids.split(","))
                .map(String::trim)
                .filter(s -> s.matches("\\d{1,18}"))
                .map(Long::valueOf)
                .distinct()
                .limit(ReviewService.MAX_IDS)
                .toList();
    }
}
