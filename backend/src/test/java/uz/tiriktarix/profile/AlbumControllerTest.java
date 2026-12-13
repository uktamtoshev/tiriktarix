package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;

/** Albom endpointi: GET profil yaratmaydi, bog'langan profilni faqat egasi o'qiydi. */
class AlbumControllerTest {

    private final ProfileService profiles = mock(ProfileService.class);
    private final AlbumService albums = mock(AlbumService.class);
    private final AlbumController controller = new AlbumController(profiles, albums);

    private static LearnerProfile profile(String clientId, Long userId, long id) {
        LearnerProfile p = new LearnerProfile(clientId);
        ReflectionTestUtils.setField(p, "id", id);
        if (userId != null) {
            p.attachTo(userId);
        }
        return p;
    }

    private static AlbumService.Album emptyAlbum(String country) {
        return new AlbumService.Album(country, 0, 0, Map.of());
    }

    @Test
    void unknownClientIdGivesClosedAlbumAndCreatesNothing() {
        when(profiles.find("yoq")).thenReturn(Optional.empty());
        AlbumService.Album expected = emptyAlbum("UZ");
        when(albums.albumOf(null, "yoq", "UZ")).thenReturn(expected);

        assertSame(expected, controller.album("yoq", null, null));
        verify(profiles, never()).getOrCreate(anyString());
    }

    @Test
    void guestProfileIsReadableWithoutPrincipal() {
        LearnerProfile guest = profile("g-1", null, 5L);
        when(profiles.find("g-1")).thenReturn(Optional.of(guest));
        AlbumService.Album expected = emptyAlbum("UZ");
        when(albums.albumOf(5L, "g-1", "UZ")).thenReturn(expected);

        assertSame(expected, controller.album("g-1", null, null));
    }

    @Test
    void linkedProfileOfSomeoneElseIsForbidden() {
        LearnerProfile linked = profile("u-1", 42L, 6L);
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));

        ResponseStatusException anon = assertThrows(ResponseStatusException.class,
                () -> controller.album("u-1", null, null));
        assertEquals(403, anon.getStatusCode().value());

        AuthPrincipal stranger = new AuthPrincipal(43L, "u-2", "USER");
        ResponseStatusException other = assertThrows(ResponseStatusException.class,
                () -> controller.album("u-1", null, stranger));
        assertEquals(403, other.getStatusCode().value());
        verify(albums, never()).albumOf(any(), anyString(), anyString());
    }

    @Test
    void ownerReadsOwnLinkedProfile() {
        LearnerProfile linked = profile("u-1", 42L, 6L);
        when(profiles.find("u-1")).thenReturn(Optional.of(linked));
        AlbumService.Album expected = emptyAlbum("UZ");
        when(albums.albumOf(6L, "u-1", "UZ")).thenReturn(expected);

        assertSame(expected, controller.album("u-1", null, new AuthPrincipal(42L, "u-1", "USER")));
    }

    @Test
    void countryIsNormalized() {
        when(profiles.find("g-2")).thenReturn(Optional.empty());
        AlbumService.Album ru = emptyAlbum("RU");
        AlbumService.Album uz = emptyAlbum("UZ");
        when(albums.albumOf(null, "g-2", "RU")).thenReturn(ru);
        when(albums.albumOf(null, "g-2", "UZ")).thenReturn(uz);

        assertSame(ru, controller.album("g-2", "ru", null));
        assertSame(uz, controller.album("g-2", null, null));
        assertSame(uz, controller.album("g-2", "xx", null));
    }
}
