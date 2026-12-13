package uz.tiriktarix.parent;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.config.IpRateLimiter;
import uz.tiriktarix.parent.ParentLinkService.LinkState;
import uz.tiriktarix.parent.ParentLinkService.ParentCard;

/** Ota-ona kartasi yo'llari (B50): sarlavhalar, terib chiqishdan himoya, ixtiyoriy tana. */
class ParentLinkControllerTest {

    private static final String TOKEN = "T".repeat(43);

    private final ParentLinkService service = mock(ParentLinkService.class);
    private final IpRateLimiter limiter = new IpRateLimiter(
            Clock.fixed(Instant.parse("2026-12-10T05:00:00Z"), ZoneOffset.UTC));
    private final ParentLinkController controller = new ParentLinkController(service, limiter);

    private static MockHttpServletRequest request(String ip) {
        MockHttpServletRequest r = new MockHttpServletRequest();
        r.setRemoteAddr(ip);
        return r;
    }

    private static ParentCard card() {
        LocalDate today = LocalDate.of(2026, 12, 10);
        return new ParentCard("Bola", 3, "🛡️", "Ilg'or", "Продвинутый", 300, 45, 4, 9, today.minusDays(6), today,
                List.of(), 4, 3, 70, null, List.of(), null, null, today, null);
    }

    @Test
    void successfulCardHasNoStoreAndNoIndexHeaders() {
        ParentCard c = card();
        when(service.card(TOKEN, false)).thenReturn(c);
        ResponseEntity<ParentCard> res = controller.card(TOKEN, null, request("10.0.0.1"));
        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertSame(c, res.getBody());
        assertTrue(res.getHeaders().getCacheControl().contains("no-store"));
        assertEquals("noindex, nofollow", res.getHeaders().getFirst("X-Robots-Tag"));
        assertEquals("no-referrer", res.getHeaders().getFirst("Referrer-Policy"));
    }

    @Test
    void previewParamIsPassedToService() {
        when(service.card(TOKEN, true)).thenReturn(card());
        controller.card(TOKEN, "1", request("10.0.0.2"));
        verify(service).card(TOKEN, true);
        assertTrue(ParentLinkController.isPreview("true"));
        assertFalse(ParentLinkController.isPreview("0"));
        assertFalse(ParentLinkController.isPreview(null));
    }

    @Test
    void thirtyMissesThenTooManyRequestsWithoutCallingService() {
        when(service.card(anyString(), anyBoolean()))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Havola topilmadi"));
        for (int i = 0; i < ParentLinkController.MAX_MISSES; i++) {
            ResponseStatusException e = assertThrows(ResponseStatusException.class,
                    () -> controller.card(TOKEN, null, request("10.0.0.3")));
            assertEquals(404, e.getStatusCode().value());
        }
        ResponseStatusException blocked = assertThrows(ResponseStatusException.class,
                () -> controller.card(TOKEN, null, request("10.0.0.3")));
        assertEquals(429, blocked.getStatusCode().value());
        verify(service, times(ParentLinkController.MAX_MISSES)).card(anyString(), anyBoolean());

        // Boshqa IP ga ta'sir qilmaydi
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> controller.card(TOKEN, null, request("10.0.0.4"))).getStatusCode().value());
    }

    @Test
    void createWithoutRotateMeansFalse() {
        AuthPrincipal pupil = new AuthPrincipal(1L, "client-1", "USER");
        when(service.create(any(), anyBoolean())).thenReturn(LinkState.none());
        controller.create(pupil, new ParentLinkController.CreateRequest(null));
        controller.create(pupil, null);
        verify(service, times(2)).create(eq(pupil), eq(false));
        controller.create(pupil, new ParentLinkController.CreateRequest(true));
        verify(service).create(pupil, true);
    }
}
