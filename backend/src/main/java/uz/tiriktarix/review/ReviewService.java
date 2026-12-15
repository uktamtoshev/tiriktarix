package uz.tiriktarix.review;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.AnswerReview;
import uz.tiriktarix.quiz.QuizService.QuestionDto;

/**
 * Xatolar daftari (B11): noto'g'ri javoblar to'planadi va oraliqlar bilan
 * qaytariladi. Oddiy sinov daftarni faqat TO'LDIRADI ({@link #recordFromQuiz});
 * yopish faqat daftardagi takrorlash orqali ({@link #submit}) bo'ladi.
 *
 * <p>Daftar «sinov» emas: {@code quiz_results} yozilmaydi, birinchi urinish
 * tushunchasi yo'q. XP faqat yopilgan xato uchun — {@link #XP_PER_CLOSED}, va har
 * savol uchun umrida bir marta ({@link ReviewItem#isXpPaid()}).
 */
@Service
public class ReviewService {

    /** Bitta xato yopilganda beriladigan XP. */
    public static final int XP_PER_CLOSED = 5;

    /** Bir takrorlashdagi savollarning odatiy soni. */
    public static final int DEFAULT_LIMIT = 10;

    /** Bir takrorlashdagi savollarning yuqori chegarasi (muddat bo'yicha ro'yxatda). */
    public static final int MAX_LIMIT = 20;

    /**
     * «Xatolarni hozir takrorlash» (aniq savollar) uchun chegara: bir sinovdagi savollar
     * soniga teng — natijadagi xatolar jimgina tashlab yuborilmasin.
     */
    public static final int MAX_IDS = QuizService.MAX_QUIZ_SIZE;

    /** Daftar holati: ochiq xatolar, takrorlashga tayyorlari va yopilganlar soni. */
    public record ReviewSummary(long open, long due, long closedTotal) {
    }

    /** {@code SubmitResult} bilan bir xil shakl + {@code closedCount} — mijoz natijani o'zgarishsiz chizadi. */
    public record ReviewSubmitResult(int score, int total, int xpEarned, int totalXp,
                                     int streakDays, boolean firstAttempt,
                                     List<AnswerReview> reviews,
                                     List<AvatarService.UnlockedItem> newlyUnlocked,
                                     int closedCount) {
    }

    private final ReviewItemRepository itemRepository;
    private final QuizQuestionRepository questionRepository;
    private final ProfileService profileService;

    public ReviewService(ReviewItemRepository itemRepository,
                         QuizQuestionRepository questionRepository,
                         ProfileService profileService) {
        this.itemRepository = itemRepository;
        this.questionRepository = questionRepository;
        this.profileService = profileService;
    }

    /** So'ralgan hajmni 1..{@link #MAX_LIMIT} oralig'iga keltiradi; bo'sh (null) — odatiy. */
    static int clampLimit(Integer limit) {
        if (limit == null) {
            return DEFAULT_LIMIT;
        }
        return Math.max(1, Math.min(limit, MAX_LIMIT));
    }

    /**
     * Aniq savollar ro'yxati berilsa va hajm so'ralmasa — hammasi (chegara {@link #MAX_IDS});
     * aks holda {@link #clampLimit(Integer)}.
     */
    static int clampLimit(Integer limit, List<Long> ids) {
        if (limit == null && ids != null && !ids.isEmpty()) {
            return Math.min(ids.size(), MAX_IDS);
        }
        return clampLimit(limit);
    }

    /**
     * Hisobga bog'langan profilni faqat egasi o'qiydi va yuboradi (clientId reytingda
     * ochiq, shuning uchun u o'zi ruxsat bermaydi). Mehmon yoki hali yo'q profil — ochiq.
     */
    @Transactional(readOnly = true)
    public void requireOwnerIfLinked(String clientId, String principalClientId) {
        profileService.find(clientId).ifPresent(profile -> {
            if (profile.getUserId() != null && !clientId.equals(principalClientId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
            }
        });
    }

    /**
     * Oddiy sinov natijasidagi xatolarni daftarga yozadi. Savol daftarda yo'q
     * bo'lsa — yangi yozuv; yopilgan bo'lsa — qayta ochiladi; ochiq bo'lsa —
     * xato soni oshadi. To'g'ri javoblar daftarga tegmaydi.
     */
    @Transactional
    public void recordFromQuiz(Long profileId, List<AnswerReview> reviews) {
        OffsetDateTime now = OffsetDateTime.now();
        for (AnswerReview review : reviews) {
            if (review.correct()) {
                continue;
            }
            Optional<ReviewItem> existing =
                    itemRepository.findByProfileIdAndQuestionId(profileId, review.questionId());
            if (existing.isPresent()) {
                existing.get().recordWrong(now);
                itemRepository.save(existing.get());
            } else {
                itemRepository.save(new ReviewItem(profileId, review.questionId(), now));
            }
        }
    }

    /** Daftar holati. Profil hali yo'q bo'lsa — bo'sh (profil YARATILMAYDI). */
    @Transactional(readOnly = true)
    public ReviewSummary summary(String clientId) {
        Optional<LearnerProfile> profile = profileService.find(clientId);
        if (profile.isEmpty()) {
            return new ReviewSummary(0, 0, 0);
        }
        Long id = profile.get().getId();
        OffsetDateTime now = OffsetDateTime.now();
        return new ReviewSummary(
                itemRepository.countByProfileIdAndClosedAtIsNull(id),
                itemRepository.countByProfileIdAndClosedAtIsNullAndDueAtLessThanEqual(id, now),
                itemRepository.countByProfileIdAndClosedAtIsNotNull(id));
    }

    /**
     * Takrorlash uchun savollar. {@code onlyQuestionIds} berilmasa — muddati
     * yetgan ochiq xatolar (eng eskisi birinchi); berilsa — faqat shu savollar,
     * ular ochiq bo'lsa (muddat tekshirilmaydi: «Xatolarni hozir takrorlash»).
     * Tartib aralashtiriladi.
     */
    @Transactional(readOnly = true)
    public List<QuestionDto> quiz(String clientId, int limit, List<Long> onlyQuestionIds) {
        Optional<LearnerProfile> profile = profileService.find(clientId);
        if (profile.isEmpty()) {
            return List.of();
        }
        Long profileId = profile.get().getId();
        int size = Math.max(1, Math.min(limit, MAX_IDS));
        List<ReviewItem> items;
        if (onlyQuestionIds != null && !onlyQuestionIds.isEmpty()) {
            items = itemRepository.findByProfileIdAndQuestionIdInAndClosedAtIsNull(
                    profileId, new HashSet<>(onlyQuestionIds));
        } else {
            items = itemRepository.findByProfileIdAndClosedAtIsNullAndDueAtLessThanEqualOrderByDueAtAsc(
                    profileId, OffsetDateTime.now());
        }
        List<Long> ids = items.stream().limit(size).map(ReviewItem::getQuestionId).toList();
        if (ids.isEmpty()) {
            return List.of();
        }
        List<QuestionDto> questions = new ArrayList<>(
                questionRepository.findAllById(ids).stream().map(QuestionDto::from).toList());
        Collections.shuffle(questions);
        return questions;
    }

    /**
     * Takrorlash javoblarini hisoblaydi. Har bir savol daftarda ochiq bo'lishi
     * shart — aks holda 400 (begona savollar bilan XP yig'ib bo'lmasin).
     */
    @Transactional
    public ReviewSubmitResult submit(String clientId, List<AnswerItem> answers) {
        if (answers == null || answers.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Javoblar bo'sh");
        }
        if (answers.size() > QuizService.MAX_ANSWERS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Javoblar juda ko'p");
        }
        Set<Long> seen = new HashSet<>();
        for (AnswerItem answer : answers) {
            if (answer == null || answer.questionId() == null || !seen.add(answer.questionId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Savol takrorlangan yoki bo'sh");
            }
        }
        LearnerProfile before = profileService.getOrCreate(clientId);
        OffsetDateTime now = OffsetDateTime.now();
        List<AnswerReview> reviews = new ArrayList<>();
        int score = 0;
        int closedCount = 0;
        int paidCount = 0;
        for (AnswerItem answer : answers) {
            QuizQuestion question = questionRepository.findById(answer.questionId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Savol topilmadi: " + answer.questionId()));
            ReviewItem item = itemRepository.findByProfileIdAndQuestionId(before.getId(), question.getId())
                    .filter(ReviewItem::isOpen)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Bu savol daftarda yo'q"));
            boolean correct = question.getCorrectIndex() == answer.chosenIndex();
            if (correct) {
                score++;
                if (item.recordCorrect(now)) {
                    closedCount++;
                    // XP savol uchun umrida bir marta: qayta ochilgan xato qayta to'lanmaydi
                    if (!item.isXpPaid()) {
                        item.markXpPaid();
                        paidCount++;
                    }
                }
            } else {
                item.recordWrongInReview(now);
            }
            itemRepository.save(item);
            reviews.add(new AnswerReview(question.getId(), answer.chosenIndex(),
                    question.getCorrectIndex(), correct, question.getExplanationUz(),
                    question.getExplanationRu(), null, null, null, null, null, null, false,
                    question.getExplanationEn(), null, null));
        }
        int xp = paidCount * XP_PER_CLOSED;
        LearnerProfile profile = profileService.recordActivity(clientId, xp);
        return new ReviewSubmitResult(score, answers.size(), xp, profile.getXp(),
                profile.getStreakDays(), false, reviews, List.of(), closedCount);
    }
}
