package uz.tiriktarix.profile;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * Kunlik sandiq (V336): «bola shu kuni sandiqni ochdi» fakti. Bir profil — bir
 * kun (Toshkent) — bitta yozuv; takrorni bazadagi UNIQUE(profile_id, day) to'sadi.
 * Topshiriqlarning o'zi bu yerda saqlanmaydi — {@link DailyQuestService} ularni
 * har so'rovda qayta hisoblaydi.
 */
@Entity
@Table(name = "daily_chests")
public class DailyChest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long profileId;

    private LocalDate day;

    private OffsetDateTime openedAt;

    /** Hozircha faqat «XP»; «ITEM» va «SHIELD» keyingi sprintlar uchun zaxirada. */
    private String rewardKind;

    private int rewardValue;

    protected DailyChest() {
    }

    public DailyChest(Long profileId, LocalDate day, String rewardKind, int rewardValue) {
        this.profileId = profileId;
        this.day = day;
        this.rewardKind = rewardKind;
        this.rewardValue = rewardValue;
        this.openedAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getProfileId() {
        return profileId;
    }

    public LocalDate getDay() {
        return day;
    }

    public OffsetDateTime getOpenedAt() {
        return openedAt;
    }

    public String getRewardKind() {
        return rewardKind;
    }

    public int getRewardValue() {
        return rewardValue;
    }
}
