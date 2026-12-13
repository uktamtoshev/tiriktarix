package uz.tiriktarix.notification;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Sayt ichidagi bildirishnoma (V342): qo'ng'iroqchadagi bitta qator.
 *
 * <p>Adresat — o'quvchi profili YOKI o'qituvchi hisobi (ikkisidan aynan bittasi;
 * bazada CHECK bilan ham himoyalangan). Matn ikki tilda saqlanadi: server
 * hodisa paytida tilni bilmaydi, tanlovni mijoz qiladi.
 */
@Entity
@Table(name = "notifications")
public class Notification {

    /** Turlar. Mijoz emojini shu qiymatlar bo'yicha tanlaydi (lib/notifications.ts). */
    public static final String ASSIGNMENT_NEW = "ASSIGNMENT_NEW";
    public static final String DUE_TOMORROW = "DUE_TOMORROW";
    /** O'qituvchi maqtovi (B30) — hozircha faqat ilgak. */
    public static final String PRAISE = "PRAISE";
    public static final String ACHIEVEMENT = "ACHIEVEMENT";
    public static final String WEEK_SUMMARY = "WEEK_SUMMARY";
    /** Seriya qalqoni ishlagani (B05) — hozircha faqat ilgak. */
    public static final String SHIELD = "SHIELD";
    public static final String TEACHER_NEW_PUPIL = "TEACHER_NEW_PUPIL";
    public static final String TEACHER_OVERDUE = "TEACHER_OVERDUE";
    /** Halol nazorat (B91): javoblar ochildi. */
    public static final String ASSIGNMENT_REVEALED = "ASSIGNMENT_REVEALED";
    /** Juft seriya (B89): taklif. */
    public static final String PAIR_INVITE = "PAIR_INVITE";
    /** Juft seriya: taklif qabul qilindi. */
    public static final String PAIR_ACCEPTED = "PAIR_ACCEPTED";
    /** Juft seriya: «Turtki». */
    public static final String PAIR_NUDGE = "PAIR_NUDGE";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long profileId;

    private Long teacherUserId;

    private String kind;

    private String titleUz;

    private String titleRu;

    private String bodyUz;

    private String bodyRu;

    private String link;

    private OffsetDateTime createdAt;

    private OffsetDateTime readAt;

    protected Notification() {
    }

    private Notification(Long profileId, Long teacherUserId, String kind, String titleUz, String titleRu,
                         String bodyUz, String bodyRu, String link) {
        this.profileId = profileId;
        this.teacherUserId = teacherUserId;
        this.kind = kind;
        this.titleUz = titleUz;
        this.titleRu = titleRu;
        this.bodyUz = bodyUz;
        this.bodyRu = bodyRu;
        this.link = link;
        this.createdAt = OffsetDateTime.now();
    }

    public static Notification forPupil(Long profileId, String kind, String titleUz, String titleRu,
                                        String bodyUz, String bodyRu, String link) {
        return new Notification(profileId, null, kind, titleUz, titleRu, bodyUz, bodyRu, link);
    }

    public static Notification forTeacher(Long userId, String kind, String titleUz, String titleRu,
                                          String bodyUz, String bodyRu, String link) {
        return new Notification(null, userId, kind, titleUz, titleRu, bodyUz, bodyRu, link);
    }

    public Long getId() {
        return id;
    }

    public Long getProfileId() {
        return profileId;
    }

    public Long getTeacherUserId() {
        return teacherUserId;
    }

    public String getKind() {
        return kind;
    }

    public String getTitleUz() {
        return titleUz;
    }

    public String getTitleRu() {
        return titleRu;
    }

    public String getBodyUz() {
        return bodyUz;
    }

    public String getBodyRu() {
        return bodyRu;
    }

    public String getLink() {
        return link;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getReadAt() {
        return readAt;
    }

    public boolean isRead() {
        return readAt != null;
    }
}
