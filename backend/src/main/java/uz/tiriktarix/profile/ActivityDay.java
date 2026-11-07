package uz.tiriktarix.profile;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;

/**
 * Faol kun (V344): «bola shu kuni (Toshkent) kamida bir marta faol bo'ldi».
 * Profildagi haftalik 7 doira uchun. Kalit — (profil, kun), shuning uchun
 * takror yozuv bo'lmaydi.
 */
@Entity
@Table(name = "learner_activity_days")
@IdClass(ActivityDay.Key.class)
public class ActivityDay {

    /** Birlamchi kalit: profil + kun. */
    public static class Key implements Serializable {

        private Long profileId;

        private LocalDate day;

        public Key() {
        }

        public Key(Long profileId, LocalDate day) {
            this.profileId = profileId;
            this.day = day;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key k && Objects.equals(profileId, k.profileId)
                    && Objects.equals(day, k.day);
        }

        @Override
        public int hashCode() {
            return Objects.hash(profileId, day);
        }
    }

    @Id
    private Long profileId;

    @Id
    private LocalDate day;

    protected ActivityDay() {
    }

    public ActivityDay(Long profileId, LocalDate day) {
        this.profileId = profileId;
        this.day = day;
    }

    public Long getProfileId() {
        return profileId;
    }

    public LocalDate getDay() {
        return day;
    }
}
