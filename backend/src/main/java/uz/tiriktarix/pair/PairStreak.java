package uz.tiriktarix.pair;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Objects;

/**
 * «Juft seriya» (B89, V354): ikki sinfdoshning juftligi — taklifdan tugashgacha.
 *
 * <p>Holatlar: PENDING (taklif) → ACTIVE (qabul qilindi) → ENDED (uzildi yoki biri
 * sinfdan chiqdi); taklif DECLINED (rad etildi) yoki CANCELLED (bekor qilindi) bilan ham
 * yopiladi. Umumiy olov bu yerda SAQLANMAYDI — u har o'qishda faol kunlardan hisoblanadi
 * ({@link PairStreakMath}); jadval faqat juftlik va «turtki» sanalarini saqlaydi.
 */
@Entity
@Table(name = "pair_streaks")
public class PairStreak {

    public static final String PENDING = "PENDING";
    public static final String ACTIVE = "ACTIVE";
    public static final String DECLINED = "DECLINED";
    public static final String CANCELLED = "CANCELLED";
    public static final String ENDED = "ENDED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long classroomId;

    private Long inviterProfileId;

    private Long inviteeProfileId;

    private String status;

    private OffsetDateTime createdAt;

    private OffsetDateTime respondedAt;

    /** Qabul qilingan kun (Toshkent) — umumiy olov shu kundan sanaladi. */
    private LocalDate acceptedOn;

    private OffsetDateTime endedAt;

    /** Kim uzdi; null — sinfdan chiqqani uchun avtomatik yopilgan. */
    private Long endedByProfileId;

    /** Taklif qiluvchi oxirgi marta «turtki» yuborgan kun. */
    private LocalDate inviterNudgedOn;

    /** Taklif qilingan oxirgi marta «turtki» yuborgan kun. */
    private LocalDate inviteeNudgedOn;

    protected PairStreak() {
    }

    public PairStreak(Long classroomId, Long inviterId, Long inviteeId) {
        this.classroomId = classroomId;
        this.inviterProfileId = inviterId;
        this.inviteeProfileId = inviteeId;
        this.status = PENDING;
        this.createdAt = OffsetDateTime.now();
    }

    public boolean involves(Long profileId) {
        return Objects.equals(inviterProfileId, profileId) || Objects.equals(inviteeProfileId, profileId);
    }

    /** Juftlikdagi ikkinchi bola; {@code profileId} juftlikda bo'lmasa — null. */
    public Long partnerOf(Long profileId) {
        if (Objects.equals(inviterProfileId, profileId)) return inviteeProfileId;
        if (Objects.equals(inviteeProfileId, profileId)) return inviterProfileId;
        return null;
    }

    public void accept(LocalDate today, OffsetDateTime now) {
        this.status = ACTIVE;
        this.acceptedOn = today;
        this.respondedAt = now;
    }

    public void decline(OffsetDateTime now) {
        this.status = DECLINED;
        this.respondedAt = now;
    }

    public void cancel(OffsetDateTime now) {
        this.status = CANCELLED;
        this.respondedAt = now;
    }

    /** {@code byProfileId} null — bola sinfdan chiqqan (ko'rganda yopildi). */
    public void end(Long byProfileId, OffsetDateTime now) {
        this.status = ENDED;
        this.endedByProfileId = byProfileId;
        this.endedAt = now;
    }

    public LocalDate nudgedOnBy(Long profileId) {
        if (Objects.equals(inviterProfileId, profileId)) return inviterNudgedOn;
        if (Objects.equals(inviteeProfileId, profileId)) return inviteeNudgedOn;
        return null;
    }

    public void markNudged(Long profileId, LocalDate day) {
        if (Objects.equals(inviterProfileId, profileId)) {
            this.inviterNudgedOn = day;
        } else if (Objects.equals(inviteeProfileId, profileId)) {
            this.inviteeNudgedOn = day;
        }
    }

    public Long getId() {
        return id;
    }

    public Long getClassroomId() {
        return classroomId;
    }

    public Long getInviterProfileId() {
        return inviterProfileId;
    }

    public Long getInviteeProfileId() {
        return inviteeProfileId;
    }

    public String getStatus() {
        return status;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getRespondedAt() {
        return respondedAt;
    }

    public LocalDate getAcceptedOn() {
        return acceptedOn;
    }

    public OffsetDateTime getEndedAt() {
        return endedAt;
    }

    public Long getEndedByProfileId() {
        return endedByProfileId;
    }

    public LocalDate getInviterNudgedOn() {
        return inviterNudgedOn;
    }

    public LocalDate getInviteeNudgedOn() {
        return inviteeNudgedOn;
    }
}
