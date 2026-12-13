package uz.tiriktarix.profile;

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
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * «Ajdodlar albomi» (B48): har bir ajdod — bitta karta.
 *
 * <p>Karta ajdod bilan suhbatdan keyin (conversations da qator bor) yoki uning
 * {@link #QUIZ_TO_OPEN} ta TURLI savoliga to'g'ri javobdan keyin (quiz_answers,
 * har qanday manba) ochiladi. «Kim bu?» (B47) kun jumbog'ida topilgan ajdodning
 * kartasi ham ochiladi (quiz_results da «kimbu:{slug}», score &gt; 0). Hech narsa
 * saqlanmaydi — har safar qayta hisoblanadi.
 */
@Service
public class AlbumService {

    /** Karta ochilishi uchun kerakli turli to'g'ri javoblar soni. */
    public static final int QUIZ_TO_OPEN = 2;
    public static final String VIA_TALK = "TALK";
    public static final String VIA_QUIZ = "QUIZ";
    /** «Kim bu?» (B47) da topilgan ajdod. */
    public static final String VIA_KIMBU = "KIMBU";
    private static final String KIMBU_PREFIX = "kimbu:";

    /**
     * Bitta karta.
     *
     * @param via          qanday ochilgan: TALK, QUIZ, KIMBU yoki null (yopiq)
     * @param correct      to'g'ri javob berilgan turli savollar soni, {@link #QUIZ_TO_OPEN} dan oshmaydi
     * @param hasQuestions ajdodning savollar bankida savoli bormi (mini-test maslahati uchun)
     */
    public record Card(String slug, boolean opened, String via, int correct, boolean hasQuestions) {
    }

    /** @param cards kalit — slug; tartib shon-shuhrat bo'yicha (S→A→B→C) */
    public record Album(String country, int opened, int total, Map<String, Card> cards) {
    }

    private final HeroRepository heroRepository;
    private final ConversationRepository conversationRepository;
    private final QuizAnswerRepository quizAnswerRepository;
    private final QuizQuestionRepository quizQuestionRepository;
    private final QuizResultRepository quizResultRepository;

    public AlbumService(HeroRepository heroRepository,
                        ConversationRepository conversationRepository,
                        QuizAnswerRepository quizAnswerRepository,
                        QuizQuestionRepository quizQuestionRepository,
                        QuizResultRepository quizResultRepository) {
        this.heroRepository = heroRepository;
        this.conversationRepository = conversationRepository;
        this.quizAnswerRepository = quizAnswerRepository;
        this.quizQuestionRepository = quizQuestionRepository;
        this.quizResultRepository = quizResultRepository;
    }

    /**
     * Albom surati.
     *
     * @param profileId profil id si; profil hali yo'q bo'lsa — null (javoblar so'ralmaydi)
     * @param clientId  suhbatlar shu bo'yicha topiladi
     * @param country   allaqachon normallashtirilgan tarix kodi
     */
    @Transactional(readOnly = true)
    public Album albumOf(Long profileId, String clientId, String country) {
        List<Hero> heroes = heroRepository.findByCountryOrderByFame(country);

        Set<Long> talked = new HashSet<>();
        for (Conversation c : conversationRepository.findByClientId(clientId)) {
            if (c.getHeroId() != null) {
                talked.add(c.getHeroId());
            }
        }

        Map<Long, Integer> correct = new HashMap<>();
        if (profileId != null) {
            for (Object[] row : quizAnswerRepository.countCorrectQuestionsByHero(profileId)) {
                Long heroId = asLong(row[0]);
                if (heroId != null && row[1] instanceof Number n) {
                    correct.put(heroId, n.intValue());
                }
            }
        }

        // «Kim bu?» (B47): topilgan kun jumboqlari (score > 0) — slug bo'yicha
        Set<String> guessed = new HashSet<>();
        if (profileId != null) {
            for (QuizResult r : quizResultRepository.findByProfileIdAndScopeStartingWith(profileId, KIMBU_PREFIX)) {
                if (r.getScore() > 0 && r.getScope() != null && r.getScope().length() > KIMBU_PREFIX.length()) {
                    guessed.add(r.getScope().substring(KIMBU_PREFIX.length()));
                }
            }
        }

        Set<Long> withQuestions = new HashSet<>();
        for (Object[] row : quizQuestionRepository.countGroupedByHero()) {
            Long heroId = asLong(row[0]);
            if (heroId != null) {
                withQuestions.add(heroId);
            }
        }

        Map<String, Card> cards = new LinkedHashMap<>();
        int opened = 0;
        for (Hero h : heroes) {
            Long id = h.getId();
            Card card = cardOf(h, id != null && talked.contains(id),
                    id == null ? 0 : correct.getOrDefault(id, 0),
                    id != null && withQuestions.contains(id),
                    h.getSlug() != null && guessed.contains(h.getSlug()));
            cards.put(h.getSlug(), card);
            if (card.opened()) {
                opened++;
            }
        }
        return new Album(country, opened, heroes.size(), cards);
    }

    /**
     * Ochilish qoidasi — koddagi yagona joy. Ustunlik: suhbat → {@link #QUIZ_TO_OPEN} ta
     * turli savolga to'g'ri javob → «Kim bu?» da topilgan (B47).
     */
    static Card cardOf(Hero h, boolean talked, int correct, boolean hasQuestions, boolean guessed) {
        int shown = Math.max(0, Math.min(correct, QUIZ_TO_OPEN));
        if (talked) {
            return new Card(h.getSlug(), true, VIA_TALK, shown, hasQuestions);
        }
        if (correct >= QUIZ_TO_OPEN) {
            return new Card(h.getSlug(), true, VIA_QUIZ, shown, hasQuestions);
        }
        if (guessed) {
            return new Card(h.getSlug(), true, VIA_KIMBU, shown, hasQuestions);
        }
        return new Card(h.getSlug(), false, null, shown, hasQuestions);
    }

    private static Long asLong(Object value) {
        return value instanceof Number n ? n.longValue() : null;
    }
}
