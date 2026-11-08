package uz.tiriktarix.assignment;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssignmentGuestResultRepository extends JpaRepository<AssignmentGuestResult, Long> {

    List<AssignmentGuestResult> findByAssignmentIdOrderByCreatedAtDesc(Long assignmentId);

    Optional<AssignmentGuestResult> findByAssignmentIdAndAnonymousClientId(Long assignmentId, String anonymousClientId);

    /** Ro'yxatdan o'tgan bola uchun: hali hech kimga bog'lanmagan mehmon natijalari. */
    List<AssignmentGuestResult> findByAnonymousClientIdAndAttachedProfileIdIsNull(String anonymousClientId);

    boolean existsByAssignmentIdAndAnonymousClientId(Long assignmentId, String anonymousClientId);

    long countByAssignmentId(Long assignmentId);

    /**
     * Bog'laydi, agar hali bog'lanmagan bo'lsa; o'zgargan satrlar sonini qaytaradi
     * (1 — bog'landi, 0 — allaqachon bog'langan). Ikki parallel bosish ikki marta yozmasin.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update AssignmentGuestResult g set g.attachedProfileId = :profileId "
            + "where g.id = :id and g.attachedProfileId is null")
    int attachIfFree(@Param("id") Long id, @Param("profileId") Long profileId);
}
