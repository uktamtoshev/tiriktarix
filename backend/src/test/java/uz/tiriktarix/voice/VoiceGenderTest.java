package uz.tiriktarix.voice;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

/**
 * Ovoz jinsga qarab tanlanadi (V321). Erkak ajdod hech qachon ayol ovozi
 * bilan gapirmasligi kerak — hatto erkak ovozi ulanmagan bo'lsa ham.
 */
class VoiceGenderTest {

    @Test
    void femaleHeroesUseTheMainVoice() {
        assertEquals("TTS_MAIN", VoiceService.ttsKeyFor("FEMALE"));
    }

    @Test
    void maleHeroesUseOnlyTheMaleVoice() {
        assertEquals("TTS_MALE", VoiceService.ttsKeyFor("MALE"));
        // Jinsi yozilmagan (eski yozuv) — erkak deb qaraladi, ayol ovozi berilmaydi
        assertEquals("TTS_MALE", VoiceService.ttsKeyFor(null));
    }
}
