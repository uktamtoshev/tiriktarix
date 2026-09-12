package uz.tiriktarix.duel;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

/**
 * Bellashuv reytingi (Elo). Bu hisob bazada emas, kodda yashaydi va jimgina
 * buzilishi mumkin: bola g'alaba qozonib, reyting pasayib ketsa — hech kim
 * xato borligini bilmaydi. Shuning uchun asosiy xossalar shu yerda qotiriladi.
 */
class DuelRatingTest {

    private static final double WIN = 1;
    private static final double LOSS = 0;
    private static final double DRAW = 0.5;

    /** Teng kuchli raqiblar: g'alaba — yarim K, ya'ni 12 ball. */
    @Test
    void equalOpponentsSplitTheFullStake() {
        assertEquals(12, DuelService.eloDelta(1000, 1000, WIN));
        assertEquals(-12, DuelService.eloDelta(1000, 1000, LOSS));
    }

    /** Teng kuchlilarda durang hech kimning reytingini qimirlatmaydi. */
    @Test
    void drawBetweenEqualsChangesNothing() {
        assertEquals(0, DuelService.eloDelta(1000, 1000, DRAW));
    }

    /**
     * Kuchsiz raqibni yengish arzon, kuchlini yengish qimmat — aks holda
     * yuqoridagilar zaiflarni yengib reyting to'plab ketaverardi.
     */
    @Test
    void beatingAStrongerRivalIsWorthMore() {
        int overFavourite = DuelService.eloDelta(1200, 1000, WIN);
        int overStronger = DuelService.eloDelta(1000, 1200, WIN);

        assertTrue(overStronger > overFavourite,
                "kuchli raqib ustidan g'alaba ko'proq beradi: " + overStronger + " vs " + overFavourite);
        assertTrue(overFavourite > 0, "g'alaba hech qachon reytingni pasaytirmaydi");
    }

    /** Mag'lubiyat ham simmetrik: favoritning yutqazgani ko'proq turadi. */
    @Test
    void losingToAWeakerRivalCostsMore() {
        int favouriteLost = DuelService.eloDelta(1200, 1000, LOSS);
        int underdogLost = DuelService.eloDelta(1000, 1200, LOSS);

        assertTrue(favouriteLost < underdogLost);
        assertTrue(underdogLost < 0, "mag'lubiyat hech qachon reyting qo'shmaydi");
    }

    /** Ikki tomon o'zgarishi yig'indisi nolga teng — reyting yo'qdan paydo bo'lmaydi. */
    @Test
    void ratingIsNeitherCreatedNorDestroyed() {
        int[][] pairs = {{1000, 1000}, {1200, 1000}, {900, 1500}, {1337, 1000}, {1000, 2000}};
        for (int[] pair : pairs) {
            int winner = DuelService.eloDelta(pair[0], pair[1], WIN);
            int loser = DuelService.eloDelta(pair[1], pair[0], LOSS);
            assertEquals(0, winner + loser,
                    "reyting " + pair[0] + " va " + pair[1] + " o'rtasida saqlanishi kerak");
        }
    }

    /**
     * Kuchlar farqi qanchalik katta bo'lmasin, bitta o'yin K dan oshmaydi —
     * reyting bir kechada sakrab ketmaydi.
     */
    @Test
    void oneDuelNeverMovesMoreThanTheStake() {
        assertTrue(Math.abs(DuelService.eloDelta(100, 3000, WIN)) <= 24);
        assertTrue(Math.abs(DuelService.eloDelta(3000, 100, LOSS)) <= 24);
    }
}
