package uz.tiriktarix.assignment;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.Objects;

/**
 * Topshiriq bajarilgani (V337): bola uchun bir marta yoziladi, shu sabab
 * bonus XP ikki marta berilmaydi. Faqat talab to'liq bajarilganda
 * (natija {@code minScore} dan kam bo'lmaganda) yoziladi.
 */
@Entity
@Table(name = "assignment_completions")
@IdClass(AssignmentCompletion.Key.class)
public class AssignmentCompletion {

    /** Murakkab kalit: (topshiriq, profil). */
    public static class Key implements Serializable {
        private Long assignmentId;
        private Long profileId;

        public Key() {
        }

        public Key(Long assignmentId, Long profileId) {
            this.assignmentId = assignmentId;
            this.profileId = profileId;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Key k && Objects.equals(assignmentId, k.assignmentId)
                    && Objects.equals(profileId, k.profileId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(assignmentId, profileId);
        }
    }

    @Id
    private Long assignmentId;

    @Id
    private Long profileId;

    /** Talabni bajargan natija qachon bo'lgan (sahifa ochilgan payt emas). */
    private OffsetDateTime completedAt;

    private Integer bestScorePct;

    /** Muddatdan keyin bajarilgan — bonus yarmi. */
    private boolean late;

    /** Aslida berilgan bonus XP. */
    private int bonusXp;

    protected AssignmentCompletion() {
    }

    public AssignmentCompletion(Long assignmentId, Long profileId, OffsetDateTime completedAt,
                                Integer bestScorePct, boolean late, int bonusXp) {
        this.assignmentId = assignmentId;
        this.profileId = profileId;
        this.completedAt = completedAt;
        this.bestScorePct = bestScorePct;
        this.late = late;
        this.bonusXp = bonusXp;
    }

    public Long getAssignmentId() {
        return assignmentId;
    }

    public Long getProfileId() {
        return profileId;
    }

    public OffsetDateTime getCompletedAt() {
        return completedAt;
    }

    public Integer getBestScorePct() {
        return bestScorePct;
    }

    public boolean isLate() {
        return late;
    }

    public int getBonusXp() {
        return bonusXp;
    }
}
