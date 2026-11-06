package uz.tiriktarix.assignment;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/**
 * Topshiriq alohida o'quvchilar uchun (V337). Topshiriqda bunday satr
 * bo'lmasa — u butun sinfga berilgan.
 */
@Entity
@Table(name = "assignment_targets")
@IdClass(AssignmentTarget.Key.class)
public class AssignmentTarget {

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

    protected AssignmentTarget() {
    }

    public AssignmentTarget(Long assignmentId, Long profileId) {
        this.assignmentId = assignmentId;
        this.profileId = profileId;
    }

    public Long getAssignmentId() {
        return assignmentId;
    }

    public Long getProfileId() {
        return profileId;
    }
}
