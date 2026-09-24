package uz.tiriktarix.avatar;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

/** Maskot kodlari katalogi — frontenddagi fayllar bilan bir xil bo'lishi shart. */
class MascotsTest {

    @Test
    void catalogHasFiftyMascots() {
        assertEquals(50, Mascots.total());
    }

    @Test
    void acceptsCodesInsideEachFamily() {
        assertTrue(Mascots.isValid("critter-01"));
        assertTrue(Mascots.isValid("critter-20"));
        assertTrue(Mascots.isValid("clay-12"));
        assertTrue(Mascots.isValid("sprout-08"));
        assertTrue(Mascots.isValid("mood-06"));
        assertTrue(Mascots.isValid("bot-04"));
    }

    /** Fayl yo'q kod saqlanmasin: oiladan tashqari raqam, noma'lum oila, boshqa shakl. */
    @Test
    void rejectsUnknownCodes() {
        assertFalse(Mascots.isValid("critter-21"));
        assertFalse(Mascots.isValid("critter-00"));
        assertFalse(Mascots.isValid("critter-1"));
        assertFalse(Mascots.isValid("dragon-01"));
        assertFalse(Mascots.isValid("../etc"));
        assertFalse(Mascots.isValid(""));
        assertFalse(Mascots.isValid(null));
    }
}
