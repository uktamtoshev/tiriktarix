package uz.tiriktarix.assignment;

import java.time.OffsetDateTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.quiz.QuizService;
import uz.tiriktarix.review.ReviewService;

/**
 * Halol nazorat (B91): muddati kelgan «javoblar muddatdan keyin» topshiriqlarini ochadi.
 *
 * <p>Har 10 daqiqada: {@link AssignmentService#claimReveal} topshiriqni ochilgan deb belgilaydi
 * ({@code revealed_at}), so'ng yuborgan bolalarning noto'g'ri javoblari xatolar daftariga (B11)
 * tushadi va ularga «Javoblar ochildi» bildirishnomasi yuboriladi. Daftar faqat shu yerda
 * to'ldiriladi — muddatgacha u qaysi savol xato ekanini oshkor qilardi. Takroriy ishga tushish
 * hech narsani takrorlamaydi: {@code revealed_at} allaqachon qo'yilgan.
 *
 * <p>Tahlil sahifasi rejalashtiruvchiga bog'liq emas (muddat o'tgani — {@code now ≥ dueAt} — yetarli);
 * bu yerdan faqat qo'ng'iroqcha va daftar. Bitta replika uchun (NotificationScheduler kabi).
 */
@Component
public class RevealScheduler {

    private static final Logger log = LoggerFactory.getLogger(RevealScheduler.class);

    private final AssignmentService assignments;
    private final ReviewService reviewService;
    private final NotificationService notifications;
    /** Har topshiriq alohida tranzaksiyada; null — sinovlar (to'g'ridan-to'g'ri chaqiriladi). */
    private final TransactionTemplate tx;

    /** Sinovlar uchun: tranzaksiyasiz. */
    RevealScheduler(AssignmentService assignments, ReviewService reviewService,
                    NotificationService notifications) {
        this(assignments, reviewService, notifications, null);
    }

    @Autowired
    public RevealScheduler(AssignmentService assignments, ReviewService reviewService,
                           NotificationService notifications, TransactionTemplate tx) {
        this.assignments = assignments;
        this.reviewService = reviewService;
        this.notifications = notifications;
        this.tx = tx;
    }

    @Scheduled(cron = "0 */10 * * * *", zone = "Asia/Tashkent")
    public void revealDue() {
        try {
            revealDue(OffsetDateTime.now());
        } catch (RuntimeException e) {
            log.error("Halol nazorat javoblarini ochib bo'lmadi", e);
        }
    }

    /**
     * Har topshiriq o'z tranzaksiyasida: belgi ({@code revealed_at}), xatolar daftari va
     * bildirishnoma birga yoziladi. Bittasi yiqilsa — faqat shu topshiriq qaytadi (keyingi
     * ishga tushishda qayta uriniladi), qolganlari odatdagidek ochiladi.
     */
    void revealDue(OffsetDateTime now) {
        for (Long id : assignments.dueRevealIds(now)) {
            try {
                if (tx == null) {
                    revealOne(id, now);
                } else {
                    tx.executeWithoutResult(status -> revealOne(id, now));
                }
            } catch (RuntimeException e) {
                log.error("Halol nazorat #{} javoblarini ochib bo'lmadi — keyingi safar qayta uriniladi", id, e);
            }
        }
    }

    private void revealOne(Long id, OffsetDateTime now) {
        assignments.claimReveal(id, now).ifPresent(r -> {
            r.answersByProfile().forEach((profileId, answers) -> {
                List<QuizService.AnswerReview> wrong = answers.stream()
                        .filter(x -> !x.isCorrect())
                        .map(x -> new QuizService.AnswerReview(x.getQuestionId(), x.getChosenIndex(), -1,
                                false, null, null))
                        .toList();
                if (!wrong.isEmpty()) {
                    reviewService.recordFromQuiz(profileId, wrong);
                }
            });
            // Faqat yuborganlarga: qolganlarda tahlil qilinadigan narsa yo'q
            notifications.notifyPupils(r.answersByProfile().keySet(), Notification.ASSIGNMENT_REVEALED,
                    NotificationMessages.answersRevealed(r.assignmentId(), r.titleUz(), r.titleRu()));
        });
    }
}
