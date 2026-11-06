package uz.tiriktarix.film;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FilmWatchRepository extends JpaRepository<FilmWatch, Long> {

    Optional<FilmWatch> findByProfileIdAndFilmId(Long profileId, Long filmId);

    List<FilmWatch> findByProfileId(Long profileId);

    /** «Bugun» bloki (B02): berilgan vaqtdan keyin to'liq ko'rilgan filmlar soni. */
    long countByProfileIdAndCompletedAtAfter(Long profileId, OffsetDateTime after);

    void deleteByProfileId(Long profileId);
}
