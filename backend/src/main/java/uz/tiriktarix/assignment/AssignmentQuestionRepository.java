package uz.tiriktarix.assignment;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssignmentQuestionRepository extends JpaRepository<AssignmentQuestion, AssignmentQuestion.Key> {

    /** Topshiriq savollari — o'qituvchi tanlagan tartibda. */
    List<AssignmentQuestion> findByAssignmentIdOrderByPositionAsc(Long assignmentId);

    /** Bir so'rovda bir nechta topshiriqning savollari. */
    List<AssignmentQuestion> findByAssignmentIdIn(Collection<Long> assignmentIds);

    void deleteByAssignmentId(Long assignmentId);
}
