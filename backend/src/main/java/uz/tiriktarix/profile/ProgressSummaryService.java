package uz.tiriktarix.profile;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Katalog kartalaridagi progress (davrlar, ajdodlar, filmlar) uchun bitta so'rovlik surat.
 *
 * Hech narsa saqlanmaydi: har safar quiz_results, conversations va
 * film_watches jadvallaridan qayta hisoblanadi. Shu bois davr/ajdod/film
 * sahifalari bazaga alohida-alohida emas, bitta endpoint orqali murojaat qiladi.
 */
@Service
public class ProgressSummaryService {

    /**
     * Davr bo'yicha eng yaxshi natija.
     *
     * @param best       eng yaxshi natijadagi to'g'ri javoblar soni
     * @param total      shu natijadagi savollar soni
     * @param difficulty eng yaxshi natija qaysi darajada olingan (EASY/MEDIUM/HARD)
     * @param attempts   davr bo'yicha urinishlar soni (barcha darajalar)
     */
    public record EraProgress(int best, int total, String difficulty, int attempts) {
    }

    /**
     * Ajdod bo'yicha progress.
     *
     * @param talked    ajdod bilan kamida bitta suhbat bo'lganmi
     * @param quizBest  mini-testdagi eng yaxshi natija; test bo'lmasa — null
     * @param quizTotal shu natijadagi savollar soni; test bo'lmasa — null
     */
    public record HeroProgress(boolean talked, Integer quizBest, Integer quizTotal, int attempts) {
    }

    /** @param films to'liq ko'rilgan (completedAt bor) filmlar id si */
    public record Summary(Map<String, EraProgress> eras, Map<String, HeroProgress> heroes,
                          List<Long> films) {
    }

    /** Profil hali yo'q (yoki hech narsa yechilmagan) — bo'sh surat. */
    public static Summary empty() {
        return new Summary(Map.of(), Map.of(), List.of());
    }

    private final QuizResultRepository resultRepository;
    private final ConversationRepository conversationRepository;
    private final HeroRepository heroRepository;
    private final FilmWatchRepository filmWatchRepository;

    public ProgressSummaryService(QuizResultRepository resultRepository,
                                  ConversationRepository conversationRepository,
                                  HeroRepository heroRepository,
                                  FilmWatchRepository filmWatchRepository) {
        this.resultRepository = resultRepository;
        this.conversationRepository = conversationRepository;
        this.heroRepository = heroRepository;
        this.filmWatchRepository = filmWatchRepository;
    }

    @Transactional(readOnly = true)
    public Summary summaryOf(LearnerProfile profile) {
        // Eng yaxshi natija: ball ulushi bo'yicha, teng bo'lsa — ko'proq to'g'ri javob
        Map<String, QuizResult> bestEra = new HashMap<>();
        Map<String, QuizResult> bestHero = new HashMap<>();
        Map<String, Integer> eraAttempts = new HashMap<>();
        Map<String, Integer> heroAttempts = new HashMap<>();

        for (QuizResult r : resultRepository.findByProfileIdOrderByCreatedAtDesc(profile.getId())) {
            String scope = r.getScope() == null ? "" : r.getScope();
            // topishmoq («riddle») va film testlari («film:{id}») bu yerda hisobga olinmaydi
            String eraCode = refOf(scope, "era:");
            if (eraCode != null) {
                bestEra.merge(eraCode, r, ProgressSummaryService::better);
                eraAttempts.merge(eraCode, 1, Integer::sum);
                continue;
            }
            String heroSlug = refOf(scope, "hero:");
            if (heroSlug != null) {
                bestHero.merge(heroSlug, r, ProgressSummaryService::better);
                heroAttempts.merge(heroSlug, 1, Integer::sum);
            }
        }

        Map<String, EraProgress> eras = new LinkedHashMap<>();
        bestEra.forEach((code, r) -> eras.put(code,
                new EraProgress(r.getScore(), r.getTotal(), difficultyOf(r.getScope()),
                        eraAttempts.get(code))));

        Set<String> talkedSlugs = talkedSlugs(profile.getClientId());

        // Suhbat ham, mini-test ham bor ajdodlar bir yozuvga yig'iladi
        Set<String> heroSlugs = new HashSet<>(bestHero.keySet());
        heroSlugs.addAll(talkedSlugs);
        Map<String, HeroProgress> heroes = new LinkedHashMap<>();
        for (String slug : heroSlugs) {
            QuizResult best = bestHero.get(slug);
            heroes.put(slug, new HeroProgress(talkedSlugs.contains(slug),
                    best == null ? null : best.getScore(),
                    best == null ? null : best.getTotal(),
                    heroAttempts.getOrDefault(slug, 0)));
        }

        List<Long> films = new ArrayList<>();
        for (FilmWatch w : filmWatchRepository.findByProfileId(profile.getId())) {
            if (w.getCompletedAt() != null) {
                films.add(w.getFilmId());
            }
        }

        return new Summary(eras, heroes, films);
    }

    /** Suhbat bo'lgan ajdodlarning slug lari. */
    private Set<String> talkedSlugs(String clientId) {
        Set<Long> heroIds = new HashSet<>();
        for (Conversation c : conversationRepository.findByClientId(clientId)) {
            if (c.getHeroId() != null) {
                heroIds.add(c.getHeroId());
            }
        }
        Set<String> slugs = new HashSet<>();
        if (heroIds.isEmpty()) {
            return slugs;
        }
        for (Hero h : heroRepository.findAllById(heroIds)) {
            slugs.add(h.getSlug());
        }
        return slugs;
    }

    /** Ikki natijadan yaxshisi: ulushi katta; teng bo'lsa — to'g'ri javoblari ko'p. */
    private static QuizResult better(QuizResult a, QuizResult b) {
        // score/total ni kasr bo'lmagan ko'paytirish bilan solishtiramiz (total=0 xavfsiz)
        long left = (long) a.getScore() * Math.max(b.getTotal(), 1);
        long right = (long) b.getScore() * Math.max(a.getTotal(), 1);
        if (left != right) {
            return left > right ? a : b;
        }
        return b.getScore() > a.getScore() ? b : a;
    }

    /** «era:temuriylar:medium» → «temuriylar». Mos kelmasa — null. */
    static String refOf(String scope, String prefix) {
        if (scope == null || !scope.startsWith(prefix)) {
            return null;
        }
        String rest = scope.substring(prefix.length());
        int colon = rest.indexOf(':');
        String ref = colon < 0 ? rest : rest.substring(0, colon);
        return ref.isBlank() ? null : ref;
    }

    /** «era:temuriylar:hard» → «HARD»; qiyinlik qo'shimchasi yo'q yoki noma'lum bo'lsa — «EASY». */
    static String difficultyOf(String scope) {
        if (scope == null) {
            return "EASY";
        }
        int last = scope.lastIndexOf(':');
        // Birinchi «:» dan keyingi uchinchi bo'lak: «tur:ref:qiyinlik»
        if (last <= scope.indexOf(':')) {
            return "EASY";
        }
        return switch (scope.substring(last + 1).toLowerCase()) {
            case "medium" -> "MEDIUM";
            case "hard" -> "HARD";
            default -> "EASY";
        };
    }
}
