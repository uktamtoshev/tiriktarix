package uz.tiriktarix.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** Yuqori rolli token bazadagi joriy rol bilan solishtiriladi: pasaytirish va o'chirish darhol ishlaydi. */
class JwtAuthFilterTest {

    private static final class MutableClock extends Clock {
        Instant now = Instant.parse("2026-12-10T10:00:00Z");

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

    private final UserRepository users = mock(UserRepository.class);
    private final MutableClock clock = new MutableClock();
    private final JwtAuthFilter filter = new JwtAuthFilter(mock(JwtService.class), users, clock);

    private static User user(String role) {
        return new User("ustoz", "hash", role);
    }

    @Test
    void pupilTokenWithoutRevocationPasses() {
        when(users.findById(1L)).thenReturn(Optional.of(user(User.ROLE_USER)));
        assertEquals(User.ROLE_USER, filter.effectiveRole(new JwtService.Parsed(1L, "c", User.ROLE_USER, 1L)));
    }

    @Test
    void tokenIssuedBeforePasswordResetIsRejectedNewOneAccepted() {
        User u = user(User.ROLE_USER);
        u.revokeTokens();
        long resetSec = u.getTokensValidAfter().toEpochSecond();
        when(users.findById(2L)).thenReturn(Optional.of(u));
        assertNull(filter.effectiveRole(new JwtService.Parsed(2L, "c", User.ROLE_USER, resetSec - 60)));
        assertNull(filter.effectiveRole(new JwtService.Parsed(2L, "c", User.ROLE_USER, null)),
                "iat yo'q token bekor qilingan hisobda rad etiladi");
        assertEquals(User.ROLE_USER,
                filter.effectiveRole(new JwtService.Parsed(2L, "c", User.ROLE_USER, resetSec + 1)));
    }

    @Test
    void demotedTeacherLosesRoleAfterCacheExpires() {
        when(users.findById(5L)).thenReturn(Optional.of(user(User.ROLE_TEACHER)));
        JwtService.Parsed token = new JwtService.Parsed(5L, "c", User.ROLE_TEACHER);
        assertEquals(User.ROLE_TEACHER, filter.effectiveRole(token));

        when(users.findById(5L)).thenReturn(Optional.of(user(User.ROLE_USER)));
        assertEquals(User.ROLE_TEACHER, filter.effectiveRole(token), "kesh ichida — so'rovsiz");
        clock.now = clock.now.plusMillis(JwtAuthFilter.ROLE_TTL_MS);
        assertEquals(User.ROLE_USER, filter.effectiveRole(token));
        verify(users, times(2)).findById(5L);
    }

    @Test
    void deletedAccountTokenIsIgnored() {
        when(users.findById(6L)).thenReturn(Optional.empty());
        assertNull(filter.effectiveRole(new JwtService.Parsed(6L, "c", User.ROLE_ADMIN)));
    }

    @Test
    void deletedAccountUserTokenIsIgnoredToo() {
        when(users.findById(7L)).thenReturn(Optional.empty());
        assertNull(filter.effectiveRole(new JwtService.Parsed(7L, "c", User.ROLE_USER)));
    }
}
