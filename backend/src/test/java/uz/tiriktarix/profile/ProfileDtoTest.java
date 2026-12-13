package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import uz.tiriktarix.profile.ProfileController.ProfileDto;

/**
 * «Seriya xavf ostida» belgisi (B04): faqat kecha faol bo'lgan va seriyasi
 * bor bolada yonadi. Bugungi sana tashqaridan beriladi — soatga bog'liq emas.
 */
class ProfileDtoTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 6);

    /** Oxirgi faollik sanasi va seriya kunlari berilgan profil. */
    private static LearnerProfile profile(LocalDate lastActive, int streakDays) {
        LearnerProfile p = new LearnerProfile("bola-1");
        if (lastActive != null) {
            p.touch(lastActive);
        }
        p.setStreakDays(streakDays);
        return p;
    }

    @Test
    void kechaFaolBolaXavfOstida() {
        ProfileDto dto = ProfileDto.from(profile(TODAY.minusDays(1), 5), TODAY);
        assertTrue(dto.streakAtRisk());
        assertFalse(dto.activeToday());
    }

    @Test
    void bugunFaolBolaXavfOstidaEmas() {
        ProfileDto dto = ProfileDto.from(profile(TODAY, 5), TODAY);
        assertFalse(dto.streakAtRisk());
        assertTrue(dto.activeToday());
    }

    @Test
    void faqatQalqonUshlabTurganSeriyaXavfOstida() {
        LearnerProfile p = profile(TODAY.minusDays(2), 5);
        p.grantShield();
        ProfileDto dto = ProfileDto.from(p, TODAY);
        assertEquals(5, dto.streakDays());
        assertTrue(dto.streakAtRisk(), "bugun kirmasa — ertaga seriya uziladi");
    }

    @Test
    void ikkiKunOldingiSeriyaAllaqachonUzilgan() {
        ProfileDto dto = ProfileDto.from(profile(TODAY.minusDays(2), 5), TODAY);
        assertFalse(dto.streakAtRisk());
        assertFalse(dto.activeToday());
    }

    @Test
    void seriyasizBolaXavfOstidaEmas() {
        assertFalse(ProfileDto.from(profile(TODAY.minusDays(1), 0), TODAY).streakAtRisk());
    }

    @Test
    void hechFaolBolmaganBolaXavfOstidaEmas() {
        assertFalse(ProfileDto.from(profile(null, 0), TODAY).streakAtRisk());
    }
    /** Uzilgan seriyaning eski soni (bazada keyingi touch() gacha turadi) ko'rsatilmaydi. */
    @Test
    void uzoqKirmaganBolaSeriyasiNol() {
        ProfileDto dto = ProfileDto.from(profile(TODAY.minusDays(80), 5), TODAY);
        assertEquals(0, dto.streakDays());
        assertFalse(dto.streakAtRisk());
        assertEquals(0, dto.publicView().streakDays(), "begonaga ham — tirik qiymat");
    }

    @Test
    void kechaVaBugunFaolSeriyaTirik() {
        assertEquals(5, ProfileDto.from(profile(TODAY, 5), TODAY).streakDays());
        assertEquals(5, ProfileDto.from(profile(TODAY.minusDays(1), 5), TODAY).streakDays());
        assertEquals(0, ProfileDto.from(profile(TODAY.minusDays(2), 5), TODAY).streakDays(), "qalqonsiz");
    }

    /** O'tgan kuni faol va qalqon bor — touch() seriyani saqlaydi, demak u hali tirik. */
    @Test
    void qalqonOtganKunniHaliQutqaradi() {
        LearnerProfile p = profile(TODAY.minusDays(2), 5);
        p.grantShield();
        assertEquals(5, p.liveStreak(TODAY));
        assertEquals(5, ProfileDto.from(p, TODAY).streakDays());
        assertEquals(0, p.liveStreak(TODAY.plusDays(1)), "ikki kun o'tdi — qalqon ham yopmaydi");
    }
}
