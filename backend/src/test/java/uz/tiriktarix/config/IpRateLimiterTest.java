package uz.tiriktarix.config;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

/** IP bo'yicha tezlik chegarasi: oyna ichida limitdan keyin 429, oyna tugagach yana ruxsat. */
class IpRateLimiterTest {

    private static final class MutableClock extends Clock {
        Instant now = Instant.parse("2026-11-08T10:00:00Z");

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MutableClock clock = new MutableClock();
    private final IpRateLimiter limiter = new IpRateLimiter(clock);

    @Test
    void blocksAfterLimitAndReleasesAfterWindow() {
        for (int i = 0; i < 3; i++) {
            limiter.hit("b", "1.1.1.1", 3, 60_000);
        }
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> limiter.hit("b", "1.1.1.1", 3, 60_000));
        assertEquals(429, ex.getStatusCode().value());

        clock.now = clock.now.plusSeconds(61);
        assertDoesNotThrow(() -> limiter.hit("b", "1.1.1.1", 3, 60_000));
    }

    @Test
    void bucketsAndAddressesAreIndependent() {
        limiter.hit("b", "1.1.1.1", 1, 60_000);
        assertDoesNotThrow(() -> limiter.hit("b", "2.2.2.2", 1, 60_000));
        assertDoesNotThrow(() -> limiter.hit("other", "1.1.1.1", 1, 60_000));
    }

    @Test
    void recordCountsWithoutBlockingTheCaller() {
        limiter.record("miss", "1.1.1.1", 60_000);
        limiter.record("miss", "1.1.1.1", 60_000);
        assertDoesNotThrow(() -> limiter.ensureBelow("miss", "1.1.1.1", 3, 60_000));
        limiter.record("miss", "1.1.1.1", 60_000);
        assertThrows(ResponseStatusException.class, () -> limiter.ensureBelow("miss", "1.1.1.1", 3, 60_000));
    }

    private static org.springframework.mock.web.MockHttpServletRequest req(String remote, String xff) {
        var r = new org.springframework.mock.web.MockHttpServletRequest();
        r.setRemoteAddr(remote);
        if (xff != null) r.addHeader("X-Forwarded-For", xff);
        return r;
    }

    @Test
    void forwardedForIsTrustedOnlyFromInternalProxy() {
        // nginx/Docker ko'prigi orqali — oxirgi qiymat (proksi qo'shgani)
        assertEquals("5.6.7.8", IpRateLimiter.clientIp(req("172.17.0.1", "1.2.3.4, 5.6.7.8")));
        assertEquals("5.6.7.8", IpRateLimiter.clientIp(req("127.0.0.1", "5.6.7.8")));
        assertEquals("5.6.7.8", IpRateLimiter.clientIp(req("::1", "5.6.7.8")));
        // To'g'ridan-to'g'ri tashqaridan: soxta sarlavha e'tiborga olinmaydi
        assertEquals("203.0.113.9", IpRateLimiter.clientIp(req("203.0.113.9", "9.9.9.9")));
        assertEquals("203.0.113.9", IpRateLimiter.clientIp(req("203.0.113.9", null)));
        assertEquals("not-an-ip", IpRateLimiter.clientIp(req("not-an-ip", "9.9.9.9")));
    }
}
