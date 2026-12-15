package uz.tiriktarix.auth;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

/** Kirishdagi parol terishga qarshi cheklov: 10 xato → 5 daqiqa qulf, to'g'ri kirish tozalaydi. */
class LoginThrottleTest {

    /** Qo'lda suriladigan soat. */
    private static final class MutableClock extends Clock {
        private long millis = 1_000_000_000L;

        void advanceMinutes(long m) {
            millis += m * 60_000;
        }

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return Instant.ofEpochMilli(millis);
        }
    }

    private final MutableClock clock = new MutableClock();
    private final LoginThrottle throttle = new LoginThrottle(clock);

    private void failTimes(String user, int n) {
        for (int i = 0; i < n; i++) {
            throttle.check(user);
            throttle.failed(user);
        }
    }

    @Test
    void nineFailuresStillAllowAnAttempt() {
        failTimes("ali_valiyev", LoginThrottle.MAX_FAILURES - 1);
        assertDoesNotThrow(() -> throttle.check("ali_valiyev"));
    }

    @Test
    void tenthFailureLocksAndReturns429() {
        failTimes("ali_valiyev", LoginThrottle.MAX_FAILURES);
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> throttle.check("ali_valiyev"));
        assertEquals(429, ex.getStatusCode().value());
    }

    @Test
    void lockIsPerUsernameAndCaseInsensitive() {
        failTimes("Ali_Valiyev", LoginThrottle.MAX_FAILURES);
        assertThrows(ResponseStatusException.class, () -> throttle.check("ali_valiyev"));
        assertDoesNotThrow(() -> throttle.check("madina_karimova"));
    }

    @Test
    void lockExpiresAfterFiveMinutes() {
        failTimes("ali_valiyev", LoginThrottle.MAX_FAILURES);
        clock.advanceMinutes(LoginThrottle.LOCK_MINUTES + 1);
        assertDoesNotThrow(() -> throttle.check("ali_valiyev"));
        // Qulfdan keyin hisob qaytadan boshlanadi: bitta xato yana qulflamaydi
        throttle.failed("ali_valiyev");
        assertDoesNotThrow(() -> throttle.check("ali_valiyev"));
    }

    @Test
    void successResetsCounter() {
        failTimes("ali_valiyev", LoginThrottle.MAX_FAILURES - 1);
        throttle.succeeded("ali_valiyev");
        failTimes("ali_valiyev", LoginThrottle.MAX_FAILURES - 1);
        assertDoesNotThrow(() -> throttle.check("ali_valiyev"));
    }

    private void failTimesFrom(String user, String ip, int n) {
        for (int i = 0; i < n; i++) {
            throttle.check(user, ip);
            throttle.failed(user, ip);
        }
    }

    @Test
    void ipLockDoesNotLockOutTheSameUserOnAnotherIp() {
        failTimesFrom("ali_valiyev", "203.0.113.7", LoginThrottle.MAX_FAILURES);
        assertThrows(ResponseStatusException.class, () -> throttle.check("ali_valiyev", "203.0.113.7"));
        // Bola o'z maktabidan (boshqa IP) bemalol kiradi — begona IP uni qulflay olmaydi
        assertDoesNotThrow(() -> throttle.check("ali_valiyev", "198.51.100.20"));
    }

    @Test
    void manyIpsTogetherLockTheAccount() {
        int perIp = LoginThrottle.MAX_FAILURES - 1;
        int ips = (LoginThrottle.MAX_GLOBAL_FAILURES + perIp - 1) / perIp;
        for (int i = 0; i < ips; i++) {
            for (int k = 0; k < perIp; k++) {
                throttle.failed("ali_valiyev", "203.0.113." + i);
            }
        }
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> throttle.check("ali_valiyev", "198.51.100.20"));
        assertEquals(429, ex.getStatusCode().value());
    }

    @Test
    void successFromIpResetsCounters() {
        failTimesFrom("ali_valiyev", "203.0.113.7", LoginThrottle.MAX_FAILURES - 1);
        throttle.succeeded("ali_valiyev", "203.0.113.7");
        failTimesFrom("ali_valiyev", "203.0.113.7", LoginThrottle.MAX_FAILURES - 1);
        assertDoesNotThrow(() -> throttle.check("ali_valiyev", "203.0.113.7"));
    }
}
