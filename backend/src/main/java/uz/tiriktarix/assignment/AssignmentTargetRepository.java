package uz.tiriktarix.assignment;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssignmentTargetRepository extends JpaRepository<AssignmentTarget, AssignmentTarget.Key> {

    List<AssignmentTarget> findByAssignmentId(Long assignmentId);

    /** Bir so'rovda bir nechta topshiriqning nishonlari (o'quvchi ro'yxati uchun). */
    List<AssignmentTarget> findByAssignmentIdIn(Collection<Long> assignmentIds);

    void deleteByAssignmentId(Long assignmentId);
}
