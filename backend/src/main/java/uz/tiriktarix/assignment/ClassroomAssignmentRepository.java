package uz.tiriktarix.assignment;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClassroomAssignmentRepository extends JpaRepository<ClassroomAssignment, Long> {

    List<ClassroomAssignment> findByClassroomIdOrderByDueAtDesc(Long classroomId);

    /** Kirishsiz havola kodi bo'yicha (V349); kod allaqachon to'g'rilangan (katta harf). */
    java.util.Optional<ClassroomAssignment> findByGuestCode(String guestCode);

    boolean existsByGuestCode(String guestCode);

    /** O'quvchi ko'radigan topshiriqlar: yopilmaganlari. */
    List<ClassroomAssignment> findByClassroomIdAndClosedAtIsNull(Long classroomId);

    /** Sinfdagi yopilmagan topshiriqlar soni (yaratish chegarasi uchun). */
    long countByClassroomIdAndClosedAtIsNull(Long classroomId);

    /** Xuddi shu turdagi va mavzudagi hali amal qiladigan topshiriq bormi (takrorni rad etish uchun). */
    boolean existsByClassroomIdAndKindAndScopeAndClosedAtIsNullAndDueAtAfter(
            Long classroomId, ClassroomAssignment.Kind kind, String scope, java.time.OffsetDateTime now);

    /** Muddati [from, to) oralig'iga tushgan yopilmagan topshiriqlar — tungi bildirishnomalar (B29). */
    List<ClassroomAssignment> findByClosedAtIsNullAndDueAtGreaterThanEqualAndDueAtLessThan(
            java.time.OffsetDateTime from, java.time.OffsetDateTime to);

    /** Halol nazorat (B91): muddati kelgan, javoblari hali ochilmagan topshiriqlar (RevealScheduler). */
    List<ClassroomAssignment> findByRevealAfterDueTrueAndRevealedAtIsNullAndDueAtLessThanEqual(
            java.time.OffsetDateTime now);
}
