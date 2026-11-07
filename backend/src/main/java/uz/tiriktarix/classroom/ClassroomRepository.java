package uz.tiriktarix.classroom;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClassroomRepository extends JpaRepository<Classroom, Long> {

    Optional<Classroom> findByCode(String code);

    List<Classroom> findByTeacherUserIdOrderByCreatedAtAsc(Long teacherUserId);

    boolean existsByCode(String code);

    /** Sinf qatorini yozish uchun qulflaydi (parallel maqtovlar ketma-ket bajarilsin). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Classroom c where c.id = :id")
    Optional<Classroom> lockById(@Param("id") Long id);
}
