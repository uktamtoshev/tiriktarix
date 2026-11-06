package uz.tiriktarix.assignment;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssignmentCompletionRepository
        extends JpaRepository<AssignmentCompletion, AssignmentCompletion.Key> {

    List<AssignmentCompletion> findByAssignmentId(Long assignmentId);

    Optional<AssignmentCompletion> findByAssignmentIdAndProfileId(Long assignmentId, Long profileId);

    List<AssignmentCompletion> findByProfileId(Long profileId);

    void deleteByAssignmentId(Long assignmentId);

    /**
     * Bajarilganini YOZADI, agar hali yozilmagan bo'lsa; yozilgan satrlar sonini
     * qaytaradi (1 — yangi, 0 — allaqachon bor). Ikki parallel so'rov (bosh sahifa
     * va /sinfim) bir vaqtda kelsa ham bonus bir martagina beriladi: bonus
     * faqat 1 qaytganda hisoblanadi.
     */
    @Modifying(flushAutomatically = true)
    @Query(value = """
            insert into assignment_completions
                   (assignment_id, profile_id, completed_at, best_score_pct, late, bonus_xp)
            values (:assignmentId, :profileId, :completedAt, :bestScorePct, :late, :bonusXp)
            on conflict (assignment_id, profile_id) do nothing
            """, nativeQuery = true)
    int insertIfAbsent(@Param("assignmentId") Long assignmentId, @Param("profileId") Long profileId,
                       @Param("completedAt") OffsetDateTime completedAt,
                       @Param("bestScorePct") Integer bestScorePct, @Param("late") boolean late,
                       @Param("bonusXp") int bonusXp);
}
