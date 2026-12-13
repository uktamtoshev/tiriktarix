package uz.tiriktarix.profile;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileService {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** Faollik natijasi: yangilangan profil va seriya o'zgarishlari (qalqon, bosqich). */
    public record Activity(LearnerProfile profile, LearnerProfile.TouchResult touch) {
    }

    private final LearnerProfileRepository repository;
    private final ActivityDayRepository activityDays;

    public ProfileService(LearnerProfileRepository repository, ActivityDayRepository activityDays) {
        this.repository = repository;
        this.activityDays = activityDays;
    }

    /** clientId uzunligi chegarasi: mijoz UUID yuboradi; cheksiz matn bilan jadval to'ldirilmasin. */
    public static final int MAX_CLIENT_ID = 64;

    @Transactional
    public LearnerProfile getOrCreate(String clientId) {
        return repository.findByClientId(clientId)
                .orElseGet(() -> {
                    if (clientId == null || clientId.isBlank() || clientId.length() > MAX_CLIENT_ID) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri mijoz identifikatori");
                    }
                    return repository.save(new LearnerProfile(clientId));
                });
    }

    /** Profil bor bo'lsa — qaytaradi, yo'q bo'lsa YARATMAYDI (faqat o'qiydigan so'rovlar uchun). */
    @Transactional(readOnly = true)
    public Optional<LearnerProfile> find(String clientId) {
        return repository.findByClientId(clientId);
    }

    /**
     * Yozuvchi endpointlar uchun egalik tekshiruvi: hisobga bog'langan profilga faqat egasi
     * ({@code principalClientId} shu clientId) yozadi — clientId reytingda va havolalarda
     * ko'rinishi mumkin, u o'zi ruxsat bermaydi. Mehmon profil (va hali yo'q profil) — ochiq.
     *
     * @return topilgan profil (yaratilmaydi)
     */
    @Transactional(readOnly = true)
    public Optional<LearnerProfile> requireOwnerIfLinked(String clientId, String principalClientId) {
        Optional<LearnerProfile> found = repository.findByClientId(clientId);
        if (found.isPresent() && found.get().getUserId() != null && !clientId.equals(principalClientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
        }
        return found;
    }

    /**
     * Profil qatorini tranzaksiya oxirigacha qulflaydi (SELECT … FOR UPDATE): «tekshir, keyin yoz»
     * (kunlik birinchi urinish, bitta urinishli nazorat) parallel so'rovlarda ikki marta o'tmasin.
     */
    @Transactional
    public void lockForUpdate(Long profileId) {
        if (profileId != null) {
            repository.lockById(profileId);
        }
    }

    /** Bellashuv reytingi. Profil hali bo'lmasa — boshlang'ich 1000 bilan yaratiladi. */
    @Transactional
    public int duelRating(String clientId) {
        return getOrCreate(clientId).getDuelRating();
    }

    /**
     * Bellashuvda ustunlik uchun: XP dan hisoblangan hozirgi daraja.
     * Reyting ({@link #duelRating}) bilan aralashtirmang — bu boshqa shkala.
     */
    @Transactional
    public int rankLevel(String clientId) {
        return Levels.of(getOrCreate(clientId).getXp()).level();
    }

    /**
     * Bellashuv natijasini yozadi.
     *
     * @param outcome 1 — g'alaba, 0 — mag'lubiyat, -1 — durang
     */
    @Transactional
    public LearnerProfile applyDuelResult(String clientId, int delta, int outcome) {
        LearnerProfile profile = getOrCreate(clientId);
        profile.recordDuel(delta, outcome);
        return profile;
    }

    @Transactional
    public LearnerProfile recordActivity(String clientId, int xpEarned) {
        return recordActivityDetailed(clientId, xpEarned).profile();
    }

    /**
     * Faollikni yozadi (seriya, XP) va seriya o'zgarishlarini ham qaytaradi: qalqon
     * ishladimi, yangi bosqich bormi. Bugungi kun {@code learner_activity_days} ga
     * yoziladi (haftalik doiralar uchun); qalqon yopgan kun ham yoziladi — seriya uzilmagan.
     */
    @Transactional
    public Activity recordActivityDetailed(String clientId, int xpEarned) {
        LearnerProfile profile = getOrCreate(clientId);
        LocalDate today = LocalDate.now(TASHKENT);
        LearnerProfile.TouchResult touch = profile.touch(today);
        if (touch.newDay()) {
            markActive(profile.getId(), today);
            if (touch.shieldUsed()) {
                markActive(profile.getId(), today.minusDays(1));
            }
        }
        if (xpEarned > 0) {
            profile.addXp(xpEarned);
        }
        return new Activity(profile, touch);
    }

    private void markActive(Long profileId, LocalDate day) {
        if (profileId != null && !activityDays.existsByProfileIdAndDay(profileId, day)) {
            activityDays.save(new ActivityDay(profileId, day));
        }
    }

    /** Bola bosqich bayramini ko'rdi. */
    @Transactional
    public LearnerProfile markMilestoneSeen(String clientId, int milestone) {
        LearnerProfile profile = getOrCreate(clientId);
        profile.markMilestoneSeen(milestone);
        return profile;
    }

    /** Xatosiz test mukofoti: qalqon (eng ko'pi bilan {@link LearnerProfile#MAX_SHIELDS}). {@code true} — qo'shildi. */
    @Transactional
    public boolean grantPerfectShield(String clientId) {
        return getOrCreate(clientId).grantShield();
    }

    /**
     * Oxirgi 7 kun (kun-6 … bugun): har biri faol bo'ldimi. Bugun — profilning
     * oxirgi faollik sanasidan ham aniqlanadi (jadvalga yozilishi shart emas).
     */
    @Transactional(readOnly = true)
    public List<Boolean> weekDays(LearnerProfile profile, LocalDate today) {
        Set<LocalDate> active = new HashSet<>();
        if (profile.getId() != null) {
            activityDays.findByProfileIdAndDayAfterOrderByDay(profile.getId(), today.minusDays(7))
                    .forEach(d -> active.add(d.getDay()));
        }
        if (profile.getLastActiveDate() != null) {
            active.add(profile.getLastActiveDate());
        }
        List<Boolean> days = new ArrayList<>(7);
        for (int i = 6; i >= 0; i--) {
            days.add(active.contains(today.minusDays(i)));
        }
        return days;
    }
}
