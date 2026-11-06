package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

/** Sinf kodini taxmin qilishga qarshi cheklov: oynada MAX_MISSES ta 404 → 429, oyna tugagach ochiladi. */
class CodeGuessThrottleTest {

    private static final class MutableClock extends Clock {
        private long millis = 1_000_000_000L;

        void advanceMinutes(long m) {
            millis += m * 60_000;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return Instant.ofEpochMilli(millis);
        }
    }

    private final MutableClock clock = new MutableClock();
    private final CodeGuessThrottle throttle = new CodeGuessThrottle(clock);

    @Test
    void limitgachaHechNarsaTosilmaydi() {
        for (int i = 0; i < CodeGuessThrottle.MAX_MISSES - 1; i++) {
            throttle.miss(1L);
        }
        assertDoesNotThrow(() -> throttle.check(1L));
    }

    @Test
    void limitdanKeyin429() {
        for (int i = 0; i < CodeGuessThrottle.MAX_MISSES; i++) {
            throttle.miss(1L);
        }
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> throttle.check(1L));
        assertEquals(429, e.getStatusCode().value());
    }

    @Test
    void boshqaHisobgaTegmaydi() {
        for (int i = 0; i < CodeGuessThrottle.MAX_MISSES; i++) {
            throttle.miss(1L);
        }
        assertDoesNotThrow(() -> throttle.check(2L));
    }

    @Test
    void oynaTugagachQaytaOchiladi() {
        for (int i = 0; i < CodeGuessThrottle.MAX_MISSES; i++) {
            throttle.miss(1L);
        }
        clock.advanceMinutes(CodeGuessThrottle.WINDOW_MINUTES + 1);
        assertDoesNotThrow(() -> throttle.check(1L));
        throttle.miss(1L);
        assertDoesNotThrow(() -> throttle.check(1L));
    }
}
