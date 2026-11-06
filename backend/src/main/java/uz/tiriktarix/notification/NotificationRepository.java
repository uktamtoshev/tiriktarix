package uz.tiriktarix.notification;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** Lenta: yangisi birinchi; hajm {@link Pageable} bilan chegaralanadi. */
    List<Notification> findByProfileIdOrderByCreatedAtDescIdDesc(Long profileId, Pageable page);

    List<Notification> findByTeacherUserIdOrderByCreatedAtDescIdDesc(Long teacherUserId, Pageable page);

    long countByProfileIdAndReadAtIsNull(Long profileId);

    long countByTeacherUserIdAndReadAtIsNull(Long teacherUserId);

    /** «Hammasini o'qildi»: faqat o'qilmaganlar yangilanadi. */
    @Transactional
    @Modifying
    @Query("update Notification n set n.readAt = :now where n.profileId = :id and n.readAt is null")
    int markAllReadForProfile(@Param("id") Long profileId, @Param("now") OffsetDateTime now);

    @Transactional
    @Modifying
    @Query("update Notification n set n.readAt = :now where n.teacherUserId = :id and n.readAt is null")
    int markAllReadForTeacher(@Param("id") Long teacherUserId, @Param("now") OffsetDateTime now);

    /** Tanlanganlar — faqat adresatning O'Z qatorlari (begona id jim o'tkazib yuboriladi). */
    @Transactional
    @Modifying
    @Query("update Notification n set n.readAt = :now where n.profileId = :id and n.id in :ids and n.readAt is null")
    int markReadForProfile(@Param("id") Long profileId, @Param("ids") Collection<Long> ids,
                           @Param("now") OffsetDateTime now);

    @Transactional
    @Modifying
    @Query("update Notification n set n.readAt = :now where n.teacherUserId = :id and n.id in :ids and n.readAt is null")
    int markReadForTeacher(@Param("id") Long teacherUserId, @Param("ids") Collection<Long> ids,
                           @Param("now") OffsetDateTime now);

    /** Takrorni rad etish («muddat ertaga» kecha yuborilgan): tur + havola + vaqt. */
    boolean existsByProfileIdAndKindAndLinkAndCreatedAtAfter(Long profileId, String kind, String link,
                                                             OffsetDateTime after);

    boolean existsByTeacherUserIdAndKindAndLinkAndCreatedAtAfter(Long teacherUserId, String kind, String link,
                                                                 OffsetDateTime after);

    /** 90 kundan eski qatorlarni tozalash (planlovchi). */
    @Transactional
    @Modifying
    @Query("delete from Notification n where n.createdAt < :before")
    int deleteByCreatedAtBefore(@Param("before") OffsetDateTime before);

    /**
     * Haftalik xulosa uchun: berilgan vaqtdan keyingi sinovlar bo'yicha profil, jami XP va
     * sinovlar soni. Faqat shu hafta sinov yechgan profillar chiqadi.
     */
    @Query("""
            select r.profileId, coalesce(sum(r.xpEarned), 0), count(r)
              from QuizResult r
             where r.createdAt >= :since
             group by r.profileId
            """)
    List<Object[]> weekTotalsSince(@Param("since") OffsetDateTime since);
}
