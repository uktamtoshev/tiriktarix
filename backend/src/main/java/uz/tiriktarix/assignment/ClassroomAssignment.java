package uz.tiriktarix.assignment;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * O'qituvchining sinfga topshirig'i (V337): nima qilish kerak ({@link Kind} +
 * {@code scope}), qachongacha ({@code dueAt}) va qanday natija yetarli
 * ({@code minScore}). Bajarilgani bu yerda saqlanmaydi — u mavjud faktlardan
 * ({@code quiz_results}, {@code film_watches}, {@code conversations},
 * {@code card_sessions}) topshiriq berilgan paytdan keyingisi bo'yicha
 * hisoblanadi ({@link AssignmentService}).
 */
@Entity
@Table(name = "classroom_assignments")
public class ClassroomAssignment {

    /** Topshiriq turi. Bazada matn sifatida saqlanadi (CHECK bilan cheklangan). */
    public enum Kind {
        QUIZ_ERA, QUIZ_HERO, FILM, HERO_TALK, CARDS,
        /** Aniq savollar ro'yxati (B57: «Shu savollardan topshiriq»), scope doim {@code questions}. */
        QUESTIONS;

        /** Sinov turlari — natijaga ({@code minScore}) qaraladi. */
        public boolean isQuiz() {
            return this == QUIZ_ERA || this == QUIZ_HERO;
        }

        /** Natija foizi (chegara) mazmunli turlar: sinov, film testi va savollar ro'yxati. */
        public boolean hasScore() {
            return isQuiz() || this == FILM || this == QUESTIONS;
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long classroomId;

    private Long teacherUserId;

    @Enumerated(EnumType.STRING)
    private Kind kind;

    /** quiz_results dagi kabi: era:{code}, hero:{slug}, film:{id}. */
    private String scope;

    private String titleUz;

    /** Ruscha sarlavha; null — o'zbekcha (o'qituvchi o'zi yozgan) sarlavha ko'rsatiladi. */
    private String titleRu;

    private OffsetDateTime dueAt;

    /** Foizda; null — bajarilgani yetarli. */
    private Integer minScore;

    /** Urinishlar soni — hozircha faqat ma'lumot uchun, hisobga ta'sir qilmaydi. */
    private Integer attempts;

    private int bonusXp;

    private OffsetDateTime createdAt;

    /** Yopilgan topshiriq o'quvchiga ko'rinmaydi. */
    private OffsetDateTime closedAt;

    /** Kirishsiz qisqa havola kodi (V349): tiriktarix.uz/v/K7P3; 4 belgi, yagona. */
    private String guestCode;

    protected ClassroomAssignment() {
    }

    public ClassroomAssignment(Long classroomId, Long teacherUserId, Kind kind, String scope,
                               String titleUz, String titleRu, OffsetDateTime dueAt,
                               Integer minScore, Integer attempts, int bonusXp) {
        this.classroomId = classroomId;
        this.teacherUserId = teacherUserId;
        this.kind = kind;
        this.scope = scope;
        this.titleUz = titleUz;
        this.titleRu = titleRu;
        this.dueAt = dueAt;
        this.minScore = minScore;
        this.attempts = attempts;
        this.bonusXp = bonusXp;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getClassroomId() {
        return classroomId;
    }

    public Long getTeacherUserId() {
        return teacherUserId;
    }

    public Kind getKind() {
        return kind;
    }

    public String getScope() {
        return scope;
    }

    public String getTitleUz() {
        return titleUz;
    }

    public String getTitleRu() {
        return titleRu;
    }

    public OffsetDateTime getDueAt() {
        return dueAt;
    }

    public void setDueAt(OffsetDateTime dueAt) {
        this.dueAt = dueAt;
    }

    public Integer getMinScore() {
        return minScore;
    }

    public Integer getAttempts() {
        return attempts;
    }

    public int getBonusXp() {
        return bonusXp;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(OffsetDateTime closedAt) {
        this.closedAt = closedAt;
    }

    public String getGuestCode() {
        return guestCode;
    }

    public void setGuestCode(String guestCode) {
        this.guestCode = guestCode;
    }
}
