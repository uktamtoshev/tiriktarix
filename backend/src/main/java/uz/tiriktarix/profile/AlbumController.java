package uz.tiriktarix.profile;

import java.util.Optional;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.common.Countries;

/**
 * «Ajdodlar albomi» (B48). Himoya progress-summary bilan bir xil: hisobga bog'langan
 * profilni faqat egasi o'qiydi, mehmon profil clientId bo'yicha ochiq. GET profil
 * yaratmaydi: profil yo'q bo'lsa ham albom (barcha kartalar yopiq, suhbatlar hisobga
 * olinadi) qaytadi.
 */
@RestController
@RequestMapping("/api/profile")
public class AlbumController {

    private final ProfileService profileService;
    private final AlbumService albumService;

    public AlbumController(ProfileService profileService, AlbumService albumService) {
        this.profileService = profileService;
        this.albumService = albumService;
    }

    @GetMapping("/{clientId}/album")
    public AlbumService.Album album(@PathVariable String clientId,
                                    @RequestParam(required = false) String country,
                                    @AuthenticationPrincipal AuthPrincipal principal) {
        String c = Countries.normalize(country);
        Optional<LearnerProfile> found = profileService.find(clientId);
        if (found.isEmpty()) {
            return albumService.albumOf(null, clientId, c);
        }
        LearnerProfile profile = found.get();
        ProfileController.requireOwnerIfLinked(profile, clientId, principal);
        return albumService.albumOf(profile.getId(), clientId, c);
    }
}
