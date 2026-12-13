package uz.tiriktarix.classroom;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeacherAwardRepository extends JpaRepository<TeacherAward, Long> {

    /** Bolaning barcha maqtovlari, yangisi birinchi. */
    List<TeacherAward> findByProfileIdOrderByCreatedAtDesc(Long profileId);

    long countByProfileId(Long profileId);

    /** Kunlik chegara: shu o'qituvchi shu bolani {@code after} dan keyin maqtaganmi. */
    boolean existsByProfileIdAndTeacherUserIdAndCreatedAtAfter(Long profileId, Long teacherUserId, OffsetDateTime after);

    /** Sinf hisoboti uchun: har bir bolaning maqtovlari soni — {@code [profileId, count]}, bitta so'rovda. */
    @Query("select a.profileId, count(a) from TeacherAward a where a.profileId in :ids group by a.profileId")
    List<Object[]> countGroupedByProfile(@Param("ids") java.util.Collection<Long> ids);

    /** Sinf hisoboti uchun: shu o'qituvchi {@code after} dan keyin maqtagan bolalar (kunlik belgi). */
    @Query("select distinct a.profileId from TeacherAward a "
            + "where a.profileId in :ids and a.teacherUserId = :teacherUserId and a.createdAt > :after")
    List<Long> profileIdsAwardedAfter(@Param("ids") java.util.Collection<Long> ids,
                                      @Param("teacherUserId") Long teacherUserId,
                                      @Param("after") OffsetDateTime after);

    /** Ochilmagan «xatlar» soni — sarlavhadagi konvert uchun. */
    long countByProfileIdAndSeenAtIsNull(Long profileId);

    /** Sinfning so'nggi maqtovlari, yangisi birinchi. */
    List<TeacherAward> findByClassroomIdAndCreatedAtAfterOrderByCreatedAtDesc(Long classroomId, OffsetDateTime after);

    /** Ota-ona kartasi (B50): oynadagi maqtovlar, yangisi birinchi. */
    List<TeacherAward> findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(Long profileId, OffsetDateTime after);

    /** Boladan boshqa birovning xatiga tegib bo'lmaydi: id va profil birga tekshiriladi. */
    Optional<TeacherAward> findByIdAndProfileId(Long id, Long profileId);
}
