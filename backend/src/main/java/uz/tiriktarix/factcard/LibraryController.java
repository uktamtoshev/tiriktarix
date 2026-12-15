package uz.tiriktarix.factcard;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.common.Countries;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.hero.HeroRepository;

/** M5. Kutubxona — barcha tasdiqlangan fakt kartochkalari va manbalar. */
@RestController
@RequestMapping("/api/library")
public class LibraryController {

    /**
     * Kutubxona kartochkasi.
     *
     * <p>{@code detailUz} («Batafsil» matni) OG'IR: 1522 kartochkada 0,6 MB.
     * Butun mamlakat ro'yxatida u yuborilmaydi — bola bosganda alohida
     * so'rov bilan keladi ({@link #factCard(Long)}). Qahramon yoki davr
     * bo'yicha kichik to'plamda esa darhol kiritiladi: u yerda 10–20
     * kartochka, alohida so'rovga arzimaydi.
     *
     * <p>{@code hasDetail} — matn bor-yo'qligini ro'yxatning o'zi aytadi,
     * shunda tugma bo'sh joyga chizilmaydi.
     *
     * <p>Ruscha maydonlar (V108) til tanlagich «RU» uchun qaytdi (V335):
     * interfeys ularni bo'sh bo'lsa o'zbekcha asl bilan almashtiradi.
     * {@code detailRu} ham {@code detailUz} kabi og'ir — bir xil qoida bilan
     * faqat kichik to'plamda yoki bitta kartochka so'rovida keladi.
     */
    public record FactCardDto(Long id, Long heroId, Long eraId, String topicUz,
                              String questionUz, String factUz, String detailUz,
                              boolean hasDetail, String source,
                              String topicRu, String questionRu, String factRu,
                              String detailRu,
                              String topicEn, String questionEn, String factEn,
                              String detailEn) {

        static FactCardDto from(FactCard c, boolean includeDetail) {
            boolean hasDetail = c.getDetailUz() != null && !c.getDetailUz().isBlank();
            return new FactCardDto(c.getId(), c.getHeroId(), c.getEraId(),
                    c.getTopicUz(), c.getQuestionUz(), c.getFactUz(),
                    includeDetail ? c.getDetailUz() : null,
                    hasDetail, c.getSource(),
                    c.getTopicRu(), c.getQuestionRu(), c.getFactRu(),
                    includeDetail ? c.getDetailRu() : null,
                    c.getTopicEn(), c.getQuestionEn(), c.getFactEn(),
                    includeDetail ? c.getDetailEn() : null);
        }
    }

    private final FactCardRepository factCardRepository;
    private final HeroRepository heroRepository;
    private final EraRepository eraRepository;

    public LibraryController(FactCardRepository factCardRepository,
                             HeroRepository heroRepository,
                             EraRepository eraRepository) {
        this.factCardRepository = factCardRepository;
        this.heroRepository = heroRepository;
        this.eraRepository = eraRepository;
    }

    @GetMapping("/factcards")
    public List<FactCardDto> factCards(@RequestParam(required = false) String heroSlug,
                                       @RequestParam(required = false) String eraCode,
                                       @RequestParam(required = false) String country) {
        List<FactCard> cards;
        if (heroSlug != null) {
            var hero = heroRepository.findBySlug(heroSlug)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));
            cards = factCardRepository.findByHeroIdAndVerifiedTrue(hero.getId());
        } else if (eraCode != null) {
            var era = eraRepository.findByCode(eraCode)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"));
            cards = factCardRepository.findByEraIdAndVerifiedTrue(era.getId());
        } else {
            cards = factCardRepository.findByCountryAndVerifiedTrue(Countries.normalize(country));
        }
        return cards.stream().map(c -> FactCardDto.from(c, heroSlug != null || eraCode != null)).toList();
    }

    /** Bitta kartochka to'liq — «Batafsil» bosilganda so'raladi. */
    @GetMapping("/factcards/{id}")
    public FactCardDto factCard(@PathVariable Long id) {
        return factCardRepository.findById(id)
                .filter(FactCard::isVerified)
                .map(c -> FactCardDto.from(c, true))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kartochka topilmadi"));
    }
}
