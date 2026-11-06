package uz.tiriktarix.assignment;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/**
 * «Shu savollardan topshiriq» (V343): QUESTIONS turidagi topshiriqning aniq
 * savollar ro'yxati. {@code position} — o'qituvchi tanlagan tartib.
 */
@Entity
@Table(name = "assignment_questions")
@IdClass(AssignmentQuestion.Key.class)
public class AssignmentQuestion {

    /** Murakkab kalit: (topshiriq, savol). */
    public static class Key implements Serializable {
        private Long assignmentId;
        private Long questionId;

        public Key() {
        }

        public Key(Long assignmentId, Long questionId) {
            this.assignmentId = assignmentId;
            this.questionId = questionId;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Key k && Objects.equals(assignmentId, k.assignmentId)
                    && Objects.equals(questionId, k.questionId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(assignmentId, questionId);
        }
    }

    @Id
    private Long assignmentId;

    @Id
    private Long questionId;

    private int position;

    protected AssignmentQuestion() {
    }

    public AssignmentQuestion(Long assignmentId, Long questionId, int position) {
        this.assignmentId = assignmentId;
        this.questionId = questionId;
        this.position = position;
    }

    public Long getAssignmentId() {
        return assignmentId;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public int getPosition() {
        return position;
    }
}
