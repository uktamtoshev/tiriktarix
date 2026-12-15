package uz.tiriktarix.era;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.common.Countries;

@RestController
@RequestMapping("/api/eras")
public class EraController {

    public record EraDto(Long id, String code, String nameUz, Integer ordinal,
                         Integer yearFrom, Integer yearTo, String descriptionUz,
                         String biographyUz, String biographySources,
                         boolean biographyVerified,
                         String nameRu, String descriptionRu,
                         String nameEn, String descriptionEn, String biographyEn) {

        static EraDto from(Era e) {
            return new EraDto(e.getId(), e.getCode(), e.getNameUz(), e.getOrdinal(),
                    e.getYearFrom(), e.getYearTo(), e.getDescriptionUz(),
                    e.getBiographyUz(), e.getBiographySources(),
                    e.isBiographyVerified(),
                    e.getNameRu(), e.getDescriptionRu(),
                    e.getNameEn(), e.getDescriptionEn(), e.getBiographyEn());
        }
    }

    /** «Sinf → chorak → davrlar» qatori (B34/B64): bosh sahifa o'quvchi sinfi davrini birinchi qo'yadi. */
    public record CurriculumRowDto(int grade, int quarter, List<String> eras) {
    }

    private final EraRepository eraRepository;

    public EraController(EraRepository eraRepository) {
        this.eraRepository = eraRepository;
    }

    /**
     * Davrlar ro'yxati. {@code country} berilmasa — o'zbek tarixi (V105),
     * shuning uchun eski mijozlar uchun javob o'zgarmaydi.
     */
    @GetMapping
    public List<EraDto> list(@RequestParam(required = false) String country) {
        return eraRepository.findByCountryOrderByOrdinalAsc(Countries.normalize(country))
                .stream().map(EraDto::from).toList();
    }

    /** Sinf bo'yicha davrlar jadvali (ochiq, o'zgarmas): mijoz davrlarni sinfga qarab tartiblaydi. */
    @GetMapping("/curriculum")
    public List<CurriculumRowDto> curriculum() {
        return Curriculum.rows().stream()
                .map(r -> new CurriculumRowDto(r.grade(), r.quarter(), r.eras())).toList();
    }
}
