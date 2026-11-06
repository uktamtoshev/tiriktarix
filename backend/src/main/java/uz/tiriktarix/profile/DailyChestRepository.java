package uz.tiriktarix.profile;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DailyChestRepository extends JpaRepository<DailyChest, Long> {

    Optional<DailyChest> findByProfileIdAndDay(Long profileId, LocalDate day);

    boolean existsByProfileIdAndDay(Long profileId, LocalDate day);

    void deleteByProfileId(Long profileId);
}
