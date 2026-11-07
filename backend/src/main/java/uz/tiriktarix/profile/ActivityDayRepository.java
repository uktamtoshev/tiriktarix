package uz.tiriktarix.profile;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityDayRepository extends JpaRepository<ActivityDay, ActivityDay.Key> {

    boolean existsByProfileIdAndDay(Long profileId, LocalDate day);

    /** {@code after} dan KEYINGI faol kunlar (o'sish tartibida). */
    List<ActivityDay> findByProfileIdAndDayAfterOrderByDay(Long profileId, LocalDate after);
}
