package uz.tiriktarix.review;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Xatolar daftaridagi bitta yozuv (V338): bola noto'g'ri javob bergan savol.
 *
 * <p>Takrorlash oraliqlari {@link #INTERVAL_DAYS}: to'g'ri javobdan so'ng quti
 * bittaga oshadi va keyingi takrorlash {@code INTERVAL_DAYS[quti - 1]} kundan
 * keyin bo'ladi. Ketma-ket {@link #CLOSE_STREAK} marta to'g'ri javob — xato
 * yopiladi. Noto'g'ri javob qutini 0 ga qaytaradi ({@code dueAt} = hozir).
 *
 * <p>Holat o'zgarishi shu sinfning ichida (vaqt tashqaridan beriladi) — shu
 * tufayli mantiq bazasiz sinaladi.
 */
@Entity
@Table(name = "review_items")
public class ReviewItem {

    /** Quti 1..4 uchun kunlar: 1 → 3 → 7 → 14. */
    public static final int[] INTERVAL_DAYS = {1, 3, 7, 14};

    /** Eng yuqori quti. */
    public static final int MAX_BOX = INTERVAL_DAYS.length;

    /** Xato yopilishi uchun ketma-ket to'g'ri javoblar soni. */
    public static final int CLOSE_STREAK = 2;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long profileId;

    private Long questionId;

    /** 0 — darhol, 1..4 — {@link #INTERVAL_DAYS} bo'yicha. */
    private int box;

    private int correctStreak;

    private OffsetDateTime dueAt;

    /** null — xato hali ochiq. */
    private OffsetDateTime closedAt;

    private int wrongCount;

    /**
     * Shu savol uchun yopilish XP si allaqachon berilganmi (V340). Qayta ochilganda
     * o'zgarmaydi — XP savol uchun umrida bir marta.
     */
    private boolean xpPaid;

    private OffsetDateTime createdAt;

    private OffsetDateTime updatedAt;

    protected ReviewItem() {
    }

    /** Yangi xato: quti 0, takrorlash darhol. */
    public ReviewItem(Long profileId, Long questionId, OffsetDateTime now) {
        this.profileId = profileId;
        this.questionId = questionId;
        this.box = 0;
        this.correctStreak = 0;
        this.dueAt = now;
        this.wrongCount = 1;
        this.createdAt = now;
        this.updatedAt = now;
    }

    /**
     * Oddiy sinovda xato qilindi. Yopilgan yozuv qayta ochiladi; ochiq yozuvda
     * xato soni oshadi. Ikkala holatda ham quti 0 ga qaytadi.
     */
    public void recordWrong(OffsetDateTime now) {
        closedAt = null;
        box = 0;
        correctStreak = 0;
        dueAt = now;
        wrongCount++;
        updatedAt = now;
    }

    /**
     * Daftardagi takrorlashda to'g'ri javob berildi.
     *
     * @return yozuv shu javob bilan yopildimi
     */
    public boolean recordCorrect(OffsetDateTime now) {
        correctStreak++;
        box = Math.min(box + 1, MAX_BOX);
        dueAt = now.plusDays(INTERVAL_DAYS[box - 1]);
        updatedAt = now;
        if (correctStreak >= CLOSE_STREAK) {
            closedAt = now;
            return true;
        }
        return false;
    }

    /** Daftardagi takrorlashda xato: ketma-ketlik va quti boshidan. */
    public void recordWrongInReview(OffsetDateTime now) {
        correctStreak = 0;
        box = 0;
        dueAt = now;
        wrongCount++;
        updatedAt = now;
    }

    public boolean isXpPaid() {
        return xpPaid;
    }

    /** Yopilish XP si berildi — qayta ochilsa ham bayroq saqlanadi. */
    public void markXpPaid() {
        xpPaid = true;
    }

    public boolean isOpen() {
        return closedAt == null;
    }

    public Long getId() {
        return id;
    }

    public Long getProfileId() {
        return profileId;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public int getBox() {
        return box;
    }

    public int getCorrectStreak() {
        return correctStreak;
    }

    public OffsetDateTime getDueAt() {
        return dueAt;
    }

    public OffsetDateTime getClosedAt() {
        return closedAt;
    }

    public int getWrongCount() {
        return wrongCount;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}
