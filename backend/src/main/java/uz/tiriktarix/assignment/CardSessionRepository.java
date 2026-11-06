package uz.tiriktarix.assignment;

import java.time.OffsetDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CardSessionRepository extends JpaRepository<CardSession, Long> {

    /** Berilgan vaqtdan keyingi birinchi to'plam — bajarilgan payti shundan. */
    Optional<CardSession> findFirstByProfileIdAndScopeAndCreatedAtAfterOrderByCreatedAtAsc(
            Long profileId, String scope, OffsetDateTime after);

    /** Butun sinf uchun bitta so'rov: eng eskisi birinchi (jadval, N+1 siz). */
    java.util.List<CardSession> findByProfileIdInAndScopeAndCreatedAtAfterOrderByCreatedAtAsc(
            java.util.Collection<Long> profileIds, String scope, OffsetDateTime after);

    /** Shu bola shu to'plamni oxirgi marta qachon tugatgan (spam yozuvlarni to'sish uchun). */
    Optional<CardSession> findFirstByProfileIdAndScopeOrderByCreatedAtDesc(Long profileId, String scope);
}
