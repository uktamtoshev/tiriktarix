package uz.tiriktarix.profile;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Anonim o'quvchi profili. MVPda ro'yxatdan o'tish yo'q — brauzer
 * clientId (UUID) orqali taniladi, shaxsiy ma'lumotlar saqlanmaydi.
 */
@Entity
@Table(name = "learner_profiles")
public class LearnerProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String clientId;

    private String displayName;

    private int xp;

    private int streakDays;

    private LocalDate lastActiveDate;

    /** Akkauntga biriktirilgan bo'lsa to'ladi; mehmonlarda bo'sh. */
    private Long userId;

    /** Qahramon jinsi: MALE / FEMALE. Mehmonlarda bo'sh. */
    private String avatarGender;

    /** Qahramon tipi (arxetip): jangchi, malika, olima… Mehmonlarda bo'sh. */
    private String avatarArchetype;

    /** Maskot — bola tanlagan rasm kodi (V324, katalog {@code Mascots}). Bo'sh bo'lishi mumkin. */
    private String mascot;

    /**
     * Shaxsiy ma'lumotlar (V91) — ro'yxatdan o'tishda so'raladi, mehmonlarda
     * bo'sh. Bu maydonlar OCHIQ EMAS: reytingda va suhbatda taxallus
     * ({@link #displayName}) ko'rinadi, haqiqiy ism faqat boshqaruv panelida.
     */
    private String firstName;

    private String lastName;

    private LocalDate birthDate;

    private String regionUz;

    private String districtUz;

    private String schoolUz;

    /** O'quvchining sinf raqami (V350, 1–11); ro'yxatdan o'tishda ixtiyoriy. null — noma'lum. */
    @JdbcTypeCode(SqlTypes.SMALLINT) // ustun SMALLINT (V350): ddl-auto=validate turni tekshiradi
    private Integer grade;

    /** Sinf (V320). null — sinfga qo'shilmagan; sinf o'chsa, baza null ga qaytaradi. */
    private Long classroomId;

    /** Bellashuv reytingi (V89). Boshlang'ich qiymat — 1000. */
    private int duelRating = 1000;

    private int duelWins;

    private int duelLosses;

    private int duelDraws;

    /** O'qituvchi hisobi (V347): ochiq reytingda ko'rinmaydi — bolalar jadvalida kattalar bo'lmasin. */
    private boolean excludedFromRanking;

    // ===== Seriya qalqoni va bosqichlar (V344) =====

    /** Seriyani saqlovchi qalqonlar soni (0–{@link #MAX_SHIELDS}). */
    private int streakShields;

    /** Qalqon oxirgi marta berilgan seriya uzunligi (7 ning karrasi) — bir seriya uchun ikki marta bermaslik uchun. */
    private int shieldAwardedStreak;

    /** Qalqon seriyani saqlab qolgan oxirgi kun. */
    private LocalDate shieldUsedOn;

    /** Bola bayramini ko'rgan eng katta bosqich (3/7/14/30/100); 0 — hali yo'q. */
    private int milestoneSeen;

    /** Eng uzun seriya (hech qachon kamaymaydi). */
    private int bestStreak;

    /** Bir vaqtda ushlab turish mumkin bo'lgan qalqonlar soni. */
    public static final int MAX_SHIELDS = 2;

    /** Seriya bosqichlari: shu kunlarda «muhr» ekrani va jihoz beriladi. */
    public static final int[] MILESTONES = {3, 7, 14, 30, 100};

    /**
     * {@link #touch} natijasi.
     *
     * @param newDay        bugun birinchi faollik (seriya hisoblandi)
     * @param shieldUsed    o'tkazib yuborilgan kunni qalqon yopdi
     * @param milestone     bugun erishilgan yangi bosqich (0 — yo'q)
     * @param shieldEarned  yetti kunlik seriya uchun yangi qalqon berildi
     */
    public record TouchResult(boolean newDay, boolean shieldUsed, int milestone, boolean shieldEarned) {

        static final TouchResult NONE = new TouchResult(false, false, 0, false);
    }

    protected LearnerProfile() {
    }

    public LearnerProfile(String clientId) {
        this.clientId = clientId;
        this.xp = 0;
        this.streakDays = 0;
    }

    /**
     * Faollik seriyasini (strik) yangilaydi.
     * <ul>
     *   <li>kecha faol edi — seriya +1;</li>
     *   <li>aynan bir kun o'tkazilgan va qalqon bor — qalqon sarflanadi, seriya davom etadi;</li>
     *   <li>aks holda — seriya 1 dan boshlanadi (va yetti kunlik qalqon hisobi nolga qaytadi).</li>
     * </ul>
     */
    public TouchResult touch(LocalDate today) {
        if (today.equals(lastActiveDate)) {
            return TouchResult.NONE;
        }
        boolean shieldUsed = false;
        if (lastActiveDate != null && lastActiveDate.plusDays(1).equals(today)) {
            streakDays++;
        } else if (lastActiveDate != null && lastActiveDate.plusDays(2).equals(today)
                && streakShields > 0 && streakDays > 0) {
            streakShields--;
            shieldUsedOn = today;
            shieldUsed = true;
            streakDays++;
        } else {
            streakDays = 1;
            // Yangi seriya — yetti kunlik qalqon qaytadan hisoblanadi
            shieldAwardedStreak = 0;
        }
        lastActiveDate = today;
        bestStreak = Math.max(bestStreak, streakDays);

        boolean shieldEarned = false;
        if (streakDays % 7 == 0 && streakDays > shieldAwardedStreak) {
            shieldAwardedStreak = streakDays;
            shieldEarned = grantShield();
        }
        int milestone = 0;
        for (int m : MILESTONES) {
            if (streakDays == m && m > milestoneSeen) {
                milestone = m;
            }
        }
        return new TouchResult(true, shieldUsed, milestone, shieldEarned);
    }

    /** Qalqon beradi (eng ko'pi {@link #MAX_SHIELDS}). {@code true} — haqiqatan qo'shildi. */
    public boolean grantShield() {
        if (streakShields >= MAX_SHIELDS) {
            return false;
        }
        streakShields++;
        return true;
    }

    /** Bola bosqich bayramini ko'rdi: ekran shu bosqich uchun qayta chiqmaydi. */
    public void markMilestoneSeen(int milestone) {
        milestoneSeen = Math.max(milestoneSeen, milestone);
    }

    /** Ko'rilmagan eng katta bosqich (seriyadan oshmaydi); yo'q bo'lsa 0. */
    public int pendingMilestone() {
        int pending = 0;
        for (int m : MILESTONES) {
            if (m <= streakDays && m > milestoneSeen) {
                pending = m;
            }
        }
        return pending;
    }

    /** Bugun qalqon seriyani saqlab qoldimi. */
    public boolean shieldUsedToday(LocalDate today) {
        return today.equals(shieldUsedOn);
    }

    public void addXp(int amount) {
        this.xp += amount;
    }

    /**
     * Bellashuv natijasini yozadi.
     *
     * @param delta   reyting o'zgarishi (manfiy bo'lishi mumkin)
     * @param outcome 1 — g'alaba, 0 — mag'lubiyat, boshqasi — durang
     */
    public void recordDuel(int delta, int outcome) {
        // Reyting nolga tushib ketmasin: bola uchun «0 ball» tushkunlik beradi
        this.duelRating = Math.max(100, this.duelRating + delta);
        if (outcome > 0) {
            this.duelWins++;
        } else if (outcome == 0) {
            this.duelLosses++;
        } else {
            this.duelDraws++;
        }
    }

    public int getDuelRating() {
        return duelRating;
    }

    public int getDuelWins() {
        return duelWins;
    }

    public int getDuelLosses() {
        return duelLosses;
    }

    public int getDuelDraws() {
        return duelDraws;
    }

    public Long getId() {
        return id;
    }

    public String getClientId() {
        return clientId;
    }

    public String getDisplayName() {
        return displayName;
    }

    public int getXp() {
        return xp;
    }

    public int getStreakDays() {
        return streakDays;
    }

    /**
     * Ko'rsatiladigan «tirik» seriya. Bazadagi {@code streakDays} keyingi {@link #touch} gacha
     * nolga tushmaydi — bola uch oy kirmagan bo'lsa ham eski son turadi. Shu sabab ekranga
     * (profil, reyting, o'qituvchi, maskot) doim shu qiymat beriladi, xom maydon emas.
     */
    public int liveStreak(LocalDate today) {
        return liveStreak(streakDays, lastActiveDate, streakShields, today);
    }

    /**
     * Sof qoida ({@link #touch} bilan bir xil): bugun yoki kecha faol — seriya tirik;
     * o'tgan kuni faol va qalqon (B05) bor — qalqon hali qutqaradi; aks holda 0.
     */
    public static int liveStreak(int streakDays, LocalDate lastActive, int shields, LocalDate today) {
        if (lastActive == null || streakDays <= 0) {
            return 0;
        }
        if (!lastActive.isBefore(today.minusDays(1))) {
            return streakDays;
        }
        if (lastActive.equals(today.minusDays(2)) && shields > 0) {
            return streakDays;
        }
        return 0;
    }

    /** «Seriya xavf ostida» — {@link #streakAtRisk(int, LocalDate, int, LocalDate)} shu profil uchun. */
    public boolean streakAtRisk(LocalDate today) {
        return streakAtRisk(streakDays, lastActiveDate, streakShields, today);
    }

    /**
     * Seriya xavf ostida: seriya tirik ({@link #liveStreak}), lekin bola bugun hali faol emas —
     * kecha faol bo'lgan yoki faqat qalqon ushlab turgan (o'tgan kuni faol). Bugun kirmasa,
     * ertaga seriya uziladi yoki qalqon sarflanadi. Qoida bitta joyda (profil va «Vazifalar»).
     */
    public static boolean streakAtRisk(int streakDays, LocalDate lastActive, int shields, LocalDate today) {
        return liveStreak(streakDays, lastActive, shields, today) > 0 && !today.equals(lastActive);
    }

    public LocalDate getLastActiveDate() {
        return lastActiveDate;
    }

    public int getStreakShields() {
        return streakShields;
    }

    public int getShieldAwardedStreak() {
        return shieldAwardedStreak;
    }

    public LocalDate getShieldUsedOn() {
        return shieldUsedOn;
    }

    public int getMilestoneSeen() {
        return milestoneSeen;
    }

    public int getBestStreak() {
        return bestStreak;
    }

    public Long getUserId() {
        return userId;
    }

    public String getAvatarGender() {
        return avatarGender;
    }

    /** Anonim profilni akkauntga biriktiradi — XP va seriya saqlanib qoladi. */
    public void attachTo(Long userId) {
        this.userId = userId;
    }

    public void setAvatarGender(String avatarGender) {
        this.avatarGender = avatarGender;
    }

    public String getAvatarArchetype() {
        return avatarArchetype;
    }

    public void setAvatarArchetype(String avatarArchetype) {
        this.avatarArchetype = avatarArchetype;
    }

    public String getMascot() {
        return mascot;
    }

    public void setMascot(String mascot) {
        this.mascot = mascot;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    // ===== Shaxsiy ma'lumotlar (V91) =====

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public String getRegionUz() {
        return regionUz;
    }

    public String getDistrictUz() {
        return districtUz;
    }

    public Long getClassroomId() {
        return classroomId;
    }

    public void setClassroomId(Long classroomId) {
        this.classroomId = classroomId;
    }

    public String getSchoolUz() {
        return schoolUz;
    }

    /** Ro'yxatdan o'tishda bir marta to'ldiriladi (AuthService tekshiruvidan keyin). */
    public void fillPersonalDetails(String firstName, String lastName, LocalDate birthDate,
                                    String regionUz, String districtUz, String schoolUz) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.birthDate = birthDate;
        this.regionUz = regionUz;
        this.districtUz = districtUz;
        this.schoolUz = schoolUz;
    }

    /** O'quvchining sinf raqami (V350); noma'lum bo'lsa null. */
    public Integer getGrade() {
        return grade;
    }

    public void setGrade(Integer grade) {
        this.grade = grade;
    }

    public boolean isExcludedFromRanking() {
        return excludedFromRanking;
    }

    public void setExcludedFromRanking(boolean excludedFromRanking) {
        this.excludedFromRanking = excludedFromRanking;
    }

    /** O'qituvchi kabinetidagi profil tahriri: ism, familiya, maktab va hudud (tekshiruv AuthService da). */
    public void updateTeacherDetails(String firstName, String lastName, String schoolUz,
                                     String regionUz, String districtUz) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.schoolUz = schoolUz;
        this.regionUz = regionUz;
        this.districtUz = districtUz;
    }

    // ===== Boshqaruv paneli uchun (V37) =====

    /** Faqat administrator tuzatishi uchun: noto'g'ri hisoblangan XP ni qo'lda to'g'rilash. */
    public void setXp(int xp) {
        this.xp = xp;
    }

    public void setStreakDays(int streakDays) {
        this.streakDays = streakDays;
    }

    /** Hisob o'chirilganda profil anonim holatiga qaytadi — progress yo'qolmaydi. */
    public void detach() {
        this.userId = null;
    }
}
