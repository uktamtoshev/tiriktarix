package uz.tiriktarix.profile;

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
}
