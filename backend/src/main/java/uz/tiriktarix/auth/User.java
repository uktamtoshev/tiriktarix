package uz.tiriktarix.auth;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Foydalanuvchi hisobi. Bolalar platformasi bo'lgani uchun elektron pochta va
 * telefon so'ralmaydi — faqat taxallus va parol saqlanadi.
 */
@Entity
@Table(name = "users")
public class User {

    public static final String ROLE_USER = "USER";
    public static final String ROLE_ADMIN = "ADMIN";
    /** O'qituvchi (V320): o'z sinfini ko'radi, boshqaruv paneliga kirmaydi. */
    public static final String ROLE_TEACHER = "TEACHER";

    /** Ariza holatlari (V347). Ruxsat manbai — {@link #role}; bu faqat ariza bosqichi. */
    public static final String TEACHER_PENDING = "PENDING";
    public static final String TEACHER_APPROVED = "APPROVED";
    public static final String TEACHER_REJECTED = "REJECTED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;

    private String passwordHash;

    /** USER — o'quvchi, ADMIN — boshqaruv paneli egasi (V37), TEACHER — o'qituvchi (V320). */
    private String role;

    private OffsetDateTime createdAt;

    /** O'qituvchi arizasi holati (V347): null — ariza yo'q; PENDING / APPROVED / REJECTED. */
    private String teacherStatus;

    private OffsetDateTime teacherRequestedAt;

    private OffsetDateTime teacherReviewedAt;

    /** V356: shu paytdan oldin berilgan tokenlar yaroqsiz (parol boshqa kishi tomonidan tiklanganda). */
    private OffsetDateTime tokensValidAfter;

    protected User() {
    }

    public User(String username, String passwordHash) {
        this(username, passwordHash, ROLE_USER);
    }

    public User(String username, String passwordHash, String role) {
        this.username = username;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public OffsetDateTime getTokensValidAfter() {
        return tokensValidAfter;
    }

    /** Eski tokenlarni bekor qiladi: parolni o'qituvchi/admin tiklaganda chaqiriladi. */
    public void revokeTokens() {
        this.tokensValidAfter = OffsetDateTime.now();
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getRole() {
        return role == null ? ROLE_USER : role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isAdmin() {
        return ROLE_ADMIN.equals(getRole());
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public String getTeacherStatus() {
        return teacherStatus;
    }

    public OffsetDateTime getTeacherRequestedAt() {
        return teacherRequestedAt;
    }

    public OffsetDateTime getTeacherReviewedAt() {
        return teacherReviewedAt;
    }

    public boolean isPendingTeacher() {
        return TEACHER_PENDING.equals(teacherStatus);
    }

    /** «Men o'qituvchiman» arizasi: rol hali USER, metodist tasdiqlaguncha hech narsa ochilmaydi. */
    public void requestTeacher() {
        this.teacherStatus = TEACHER_PENDING;
        this.teacherRequestedAt = OffsetDateTime.now();
        this.teacherReviewedAt = null;
    }

    /** Metodist tasdiqladi (yoki rolni qo'lda TEACHER qildi): rol beriladi. */
    public void approveTeacher() {
        this.role = ROLE_TEACHER;
        this.teacherStatus = TEACHER_APPROVED;
        this.teacherReviewedAt = OffsetDateTime.now();
    }

    /** Ariza rad etildi; rol o'zgarmaydi. */
    public void rejectTeacher() {
        this.teacherStatus = TEACHER_REJECTED;
        this.teacherReviewedAt = OffsetDateTime.now();
    }
}
