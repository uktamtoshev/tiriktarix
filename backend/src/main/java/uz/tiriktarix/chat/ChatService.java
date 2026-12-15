package uz.tiriktarix.chat;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.ProfileService;

@Service
public class ChatService {

    /**
     * Ajdod javobi. {@code answerUz} — asl matn (ovoz ham shundan o'qiladi),
     * {@code answerRu} — til tanlagich «RU» uchun: kartochkaning ruscha fakti
     * yoki ruscha rad javobi; ruscha matn bo'lmasa null — interfeys
     * o'zbekchasini ko'rsatadi (V335). {@code xpEarned} — suhbat uchun XP (B19):
     * ajdodning kunning birinchi fakt javobida {@link #CHAT_XP}, qolganda 0.
     */
    public record ChatAnswer(String answerUz, String answerRu, String refusalType, String source,
                             int xpEarned, String answerEn) {
        public ChatAnswer(String answerUz, String answerRu, String refusalType, String source, int xpEarned) {
            this(answerUz, answerRu, refusalType, source, xpEarned, null);
        }
    }

    /** Inglizcha rad javoblari (inglizcha so'ralganda); ruscha kabi qat'iy, o'ylab topilmaydi. */
    static final String REFUSAL_NO_FACT_EN = "History is silent about this.";
    static final String REFUSAL_OFF_TOPIC_EN = "Please ask me about myself.";

    /**
     * Suhbat uchun XP: har ajdod bilan kuniga bir marta (Toshkent kuni). Bu
     * suhbatni XP fermasiga aylantirmaydi; haftalik reytingga tushmaydi
     * ({@code LeaderboardService} faqat quiz_results ni sanaydi).
     */
    public static final int CHAT_XP = 2;

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    private final HeroRepository heroRepository;
    private final ConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final HeroDialogueEngine dialogueEngine;
    private final ProfileService profileService;
    private final AppProperties properties;

    public ChatService(HeroRepository heroRepository,
                       ConversationRepository conversationRepository,
                       ChatMessageRepository messageRepository,
                       HeroDialogueEngine dialogueEngine,
                       ProfileService profileService,
                       AppProperties properties) {
        this.heroRepository = heroRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.dialogueEngine = dialogueEngine;
        this.profileService = profileService;
        this.properties = properties;
    }

    @Transactional
    public ChatAnswer ask(String heroSlug, String clientId, String question) {
        return ask(heroSlug, clientId, question, false);
    }

    /**
     * {@code english} — foydalanuvchi interfeysi inglizcha: LLM dvigateli {@code answerEn} ham
     * qaytaradi. Asl javob ({@code answerUz}) va saqlanadigan matn o'zgarmaydi.
     */
    @Transactional
    public ChatAnswer ask(String heroSlug, String clientId, String question, boolean english) {
        Hero hero = heroRepository.findBySlug(heroSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));

        Conversation conversation = conversationRepository
                .findFirstByClientIdAndHeroIdOrderByStartedAtDesc(clientId, hero.getId())
                .orElseGet(() -> conversationRepository.save(new Conversation(hero.getId(), clientId)));

        // Bugungi fakt javobi bormi — hozirgi xabarlarni saqlashdan OLDIN tekshiramiz
        OffsetDateTime dayStart = LocalDate.now(TASHKENT).atStartOfDay(TASHKENT).toOffsetDateTime();
        boolean factToday = hasFactReplySince(
                messageRepository.findByConversationIdOrderByCreatedAt(conversation.getId()), dayStart);

        messageRepository.save(new ChatMessage(conversation.getId(), ChatMessage.Role.USER,
                question, ChatMessage.RefusalType.NONE, null));

        HeroDialogueEngine.DialogueAnswer answer = english
                ? dialogueEngine.answer(hero, question, true)
                : dialogueEngine.answer(hero, question);

        messageRepository.save(new ChatMessage(conversation.getId(), ChatMessage.Role.HERO,
                answer.textUz(), answer.refusalType(),
                answer.usedFact() == null ? null : answer.usedFact().getId()));

        int xp = answer.refusalType() == ChatMessage.RefusalType.NONE && !factToday ? CHAT_XP : 0;
        profileService.recordActivity(clientId, xp);

        return new ChatAnswer(answer.textUz(), answerRu(answer), answer.refusalType().name(),
                answer.usedFact() == null ? null : answer.usedFact().getSource(), xp,
                english ? answerEn(answer) : null);
    }

    /** Berilgan paytdan beri ajdodning fakt javobi (rad emas) bo'lganmi. */
    static boolean hasFactReplySince(List<ChatMessage> messages, OffsetDateTime since) {
        return messages.stream().anyMatch(m ->
                m.getRole() == ChatMessage.Role.HERO
                        && m.getRefusalType() == ChatMessage.RefusalType.NONE
                        && m.getCreatedAt() != null
                        && !m.getCreatedAt().isBefore(since));
    }

    /** Inglizcha javob: rad javoblari qat'iy matn; fakt javobi — LLM tarjimasi (bo'lmasa null). */
    String answerEn(HeroDialogueEngine.DialogueAnswer answer) {
        return switch (answer.refusalType()) {
            case NO_FACT -> REFUSAL_NO_FACT_EN;
            case OFF_TOPIC -> REFUSAL_OFF_TOPIC_EN;
            // LLM tarjimasi bo'lmasa (retrieval rejimi) — kartochkaning inglizcha fakti
            case NONE -> answer.textEn() != null ? answer.textEn()
                    : answer.usedFact() == null || answer.usedFact().getFactEn() == null
                            || answer.usedFact().getFactEn().isBlank() ? null : answer.usedFact().getFactEn();
        };
    }

    /**
     * Ruscha javob. LLM dvigateli ham javobni kartochka asosida tuzadi, shuning
     * uchun ruschasi — o'sha kartochkaning {@code factRu} matni: tarjima
     * o'ylab topilmaydi, faqat metodist tasdiqlagan ruscha fakt beriladi.
     */
    String answerRu(HeroDialogueEngine.DialogueAnswer answer) {
        return switch (answer.refusalType()) {
            case NO_FACT -> properties.chat().refusalNoFactRu();
            case OFF_TOPIC -> properties.chat().refusalOffTopicRu();
            case NONE -> {
                FactCard fact = answer.usedFact();
                String ru = fact == null ? null : fact.getFactRu();
                yield ru == null || ru.isBlank() ? null : ru;
            }
        };
    }
}
