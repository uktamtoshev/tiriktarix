package uz.tiriktarix.chat;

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
     * o'zbekchasini ko'rsatadi (V335).
     */
    public record ChatAnswer(String answerUz, String answerRu, String refusalType, String source) {
    }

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
        Hero hero = heroRepository.findBySlug(heroSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));

        Conversation conversation = conversationRepository
                .findFirstByClientIdAndHeroIdOrderByStartedAtDesc(clientId, hero.getId())
                .orElseGet(() -> conversationRepository.save(new Conversation(hero.getId(), clientId)));

        messageRepository.save(new ChatMessage(conversation.getId(), ChatMessage.Role.USER,
                question, ChatMessage.RefusalType.NONE, null));

        HeroDialogueEngine.DialogueAnswer answer = dialogueEngine.answer(hero, question);

        messageRepository.save(new ChatMessage(conversation.getId(), ChatMessage.Role.HERO,
                answer.textUz(), answer.refusalType(),
                answer.usedFact() == null ? null : answer.usedFact().getId()));

        profileService.recordActivity(clientId, 0);

        return new ChatAnswer(answer.textUz(), answerRu(answer), answer.refusalType().name(),
                answer.usedFact() == null ? null : answer.usedFact().getSource());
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
