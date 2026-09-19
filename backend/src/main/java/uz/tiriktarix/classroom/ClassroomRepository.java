package uz.tiriktarix.classroom;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClassroomRepository extends JpaRepository<Classroom, Long> {

    Optional<Classroom> findByCode(String code);

    List<Classroom> findByTeacherUserIdOrderByCreatedAtAsc(Long teacherUserId);

    boolean existsByCode(String code);
}
