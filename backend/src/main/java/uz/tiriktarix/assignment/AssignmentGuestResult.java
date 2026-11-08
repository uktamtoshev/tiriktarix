package uz.tiriktarix.assignment;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Kirishsiz havola orqali (tiriktarix.uz/v/K7P3) yechilgan topshiriq natijasi (V349).
 * Hisob ochilmaydi: faqat ism (2–40 belgi) va brauzerning anonim clientId si saqlanadi.
 * Bitta brauzer — bitta topshiriqqa bitta qator; qayta urinish eng yaxshi natijani yangilaydi.
 *
 * <p>{@code attachedProfileId} — natija ro'yxatdagi bolaga bog'langan: bola o'sha brauzerdan
 * ro'yxatdan o'tganda ({@link GuestAssignmentService#claim}) yoki o'qituvchi qo'lda
 * bog'laganda ({@link GuestAssignmentService#attach}).
 */
@Entity
@Table(name = "assignment_guest_results")
public class AssignmentGuestResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long assignmentId;

    private String displayName;

    private String anonymousClientId;

    private int score;

    private int total;

    private int xpEarned;

    private Long attachedProfileId;

    private OffsetDateTime createdAt;

    protected AssignmentGuestResult() {
    }

    public AssignmentGuestResult(Long assignmentId, String displayName, String anonymousClientId,
                                 int score, int total, int xpEarned) {
        this.assignmentId = assignmentId;
        this.displayName = displayName;
        this.anonymousClientId = anonymousClientId;
        this.score = score;
        this.total = total;
        this.xpEarned = xpEarned;
        this.createdAt = OffsetDateTime.now();
    }

    /**
     * Qayta urinish: natija FAQAT yaxshilansa almashadi (ulushi bo'yicha); XP esa har doim
     * qo'shiladi (server qaytargan — 0 bo'lishi ham mumkin). Ism oxirgisiga yangilanadi.
     */
    public void retry(String displayName, int score, int total, int xpEarned) {
        this.displayName = displayName;
        this.xpEarned += xpEarned;
        if (betterThan(score, total)) {
            this.score = score;
            this.total = total;
        }
    }

    /** Yangi natija joriydan yaxshimi: {@code score/total} ulushi (kasrlarni ko'paytirib solishtiramiz). */
    boolean betterThan(int newScore, int newTotal) {
        if (newTotal <= 0) return false;
        if (total <= 0) return true;
        return (long) newScore * total > (long) score * newTotal;
    }

    public Long getId() {
        return id;
    }

    public Long getAssignmentId() {
        return assignmentId;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getAnonymousClientId() {
        return anonymousClientId;
    }

    public int getScore() {
        return score;
    }

    public int getTotal() {
        return total;
    }

    public int getXpEarned() {
        return xpEarned;
    }

    public Long getAttachedProfileId() {
        return attachedProfileId;
    }

    public void setAttachedProfileId(Long attachedProfileId) {
        this.attachedProfileId = attachedProfileId;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}
