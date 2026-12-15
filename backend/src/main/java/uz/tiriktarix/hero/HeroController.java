package uz.tiriktarix.hero;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.common.Countries;

@RestController
@RequestMapping("/api/heroes")
public class HeroController {

    public record HeroDto(Long id, String slug, String nameUz, String titleUz,
                          Integer birthYear, Integer deathYear, Long eraId, String bioUz,
                          String greetingUz, String portraitEmoji,
                          String portraitUrl, String portraitKind,
                          String portraitCaptionUz, String portraitSource,
                          String summaryUz, String biographyUz, String biographySources,
                          boolean biographyVerified,
                          String portraitFullUrl, String accent,
                          String nameRu, String titleRu, String bioRu,
                          String portraitCaptionRu,
                          String fameTier, int fameScore,
                          // V348: ruscha tarjimai hol va qisqacha ma'lumot — faqat shu (to'liq) javobda
                          String biographyRu, String summaryRu,
                          // V404: inglizcha matn (NULL — interfeys o'zbekchani ko'rsatadi)
                          String nameEn, String titleEn, String bioEn, String greetingEn,
                          String portraitCaptionEn, String biographyEn, String summaryEn) {

        static HeroDto from(Hero h) {
            return new HeroDto(h.getId(), h.getSlug(), h.getNameUz(), h.getTitleUz(),
                    h.getBirthYear(), h.getDeathYear(), h.getEraId(), h.getBioUz(),
                    h.getGreetingUz(), h.getPortraitEmoji(),
                    h.getPortraitUrl(), h.getPortraitKind(),
                    h.getPortraitCaptionUz(), h.getPortraitSource(),
                    h.getSummaryUz(), h.getBiographyUz(), h.getBiographySources(),
                    h.isBiographyVerified(),
                    h.getPortraitFullUrl(), h.getAccent(),
                    h.getNameRu(), h.getTitleRu(), h.getBioRu(),
                    h.getPortraitCaptionRu(),
                    h.getFameTier(), h.getFameScore(),
                    h.getBiographyRu(), h.getSummaryRu(),
                    h.getNameEn(), h.getTitleEn(), h.getBioEn(), h.getGreetingEn(),
                    h.getPortraitCaptionEn(), h.getBiographyEn(), h.getSummaryEn());
        }
    }

    /**
     * Ro'yxat uchun yengil ko'rinish. To'liq {@link HeroDto} da tarjimai hol
     * va uning manbalari bor — 121 ajdodda bu 700 KB dan oshadi, ro'yxatni
     * esa bosh sahifa, zal, kutubxona va bellashuv har safar so'raydi.
     * Tarjimai hol faqat bitta ajdod sahifasida kerak, u
     * {@code /api/heroes/{slug}} orqali to'liq keladi. Ruscha nom, unvon va
     * qisqa tavsif esa yengil — ular ro'yxatda ham keladi: til tanlagich
     * «RU» da zal va kutubxona ajdod nomini ruscha ko'rsatadi (V335).
     */
    public record HeroListDto(Long id, String slug, String nameUz, String titleUz,
                              Integer birthYear, Integer deathYear, Long eraId, String bioUz,
                              String greetingUz, String portraitEmoji,
                              String portraitUrl, String portraitKind,
                              String portraitCaptionUz, String portraitSource,
                              String accent, String fameTier, int fameScore,
                              String nameRu, String titleRu, String bioRu,
                              String portraitCaptionRu,
                              String nameEn, String titleEn, String bioEn, String greetingEn,
                              String portraitCaptionEn) {

        static HeroListDto from(Hero h) {
            return new HeroListDto(h.getId(), h.getSlug(), h.getNameUz(), h.getTitleUz(),
                    h.getBirthYear(), h.getDeathYear(), h.getEraId(), h.getBioUz(),
                    h.getGreetingUz(), h.getPortraitEmoji(),
                    h.getPortraitUrl(), h.getPortraitKind(),
                    h.getPortraitCaptionUz(), h.getPortraitSource(),
                    h.getAccent(), h.getFameTier(), h.getFameScore(),
                    h.getNameRu(), h.getTitleRu(), h.getBioRu(),
                    h.getPortraitCaptionRu(),
                    h.getNameEn(), h.getTitleEn(), h.getBioEn(), h.getGreetingEn(),
                    h.getPortraitCaptionEn());
        }
    }

    private final HeroRepository heroRepository;

    public HeroController(HeroRepository heroRepository) {
        this.heroRepository = heroRepository;
    }

    /** Ajdodlar ro'yxati buyuklik tartibida. {@code country} berilmasa — o'zbek tarixi (V105). */
    @GetMapping
    public List<HeroListDto> list(@RequestParam(required = false) String country) {
        return heroRepository.findByCountryOrderByFame(Countries.normalize(country))
                .stream().map(HeroListDto::from).toList();
    }

    @GetMapping("/{slug}")
    public HeroDto get(@PathVariable String slug) {
        return heroRepository.findBySlug(slug)
                .map(HeroDto::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));
    }
}
