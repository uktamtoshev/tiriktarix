package uz.tiriktarix.pair;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PairStreakRepository extends JpaRepository<PairStreak, Long> {

    /** Bola ishtirok etgan (taklif qilgan yoki taklif qilingan) shu holatdagi qatorlar. */
    @Query("select s from PairStreak s where s.status = :status and (s.inviterProfileId = :id or s.inviteeProfileId = :id)")
    List<PairStreak> findInvolving(@Param("id") Long profileId, @Param("status") String status);

    Optional<PairStreak> findFirstByInviterProfileIdAndStatus(Long inviterProfileId, String status);

    List<PairStreak> findByInviteeProfileIdAndStatusOrderByCreatedAtDesc(Long inviteeProfileId, String status);

    Optional<PairStreak> findFirstByInviterProfileIdAndInviteeProfileIdAndStatus(Long inviter, Long invitee,
                                                                                 String status);

    /** Rad etishdan keyingi kutish (7 kun): shu adresat yaqinda rad etganmi. */
    boolean existsByInviterProfileIdAndInviteeProfileIdAndStatusAndRespondedAtAfter(Long inviter, Long invitee,
                                                                                    String status,
                                                                                    OffsetDateTime after);

    /** Sinfda kim allaqachon juftli (nomzodlar ro'yxatidan chiqariladi). */
    List<PairStreak> findByClassroomIdAndStatus(Long classroomId, String status);
}
