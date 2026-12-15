package uz.tiriktarix.chat;

import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.hero.Hero;

/**
 * Qahramon javobini tanlash strategiyasi.
 *
 * Hozirgi bosqichda — kalit so'zlar bo'yicha qidiruv (retrieval).
 * Keyingi bosqichda shu interfeys orqali LLM (RAG) ulanadi: kontekstga faqat
 * tasdiqlangan kartochkalar beriladi, rad etish qoidalari o'zgarmaydi.
 */
public interface HeroDialogueEngine {

    /**
     * {@code textEn} — inglizcha javob (faqat inglizcha so'ralganda va LLM dvigatelida; aks holda
     * null — interfeys o'zbekchasini ko'rsatadi). Bu metodist tasdiqlamagan, kartochka asosidagi
     * tarjima, shuning uchun {@code textUz} asl manba bo'lib qoladi.
     */
    record DialogueAnswer(String textUz, ChatMessage.RefusalType refusalType, FactCard usedFact, String textEn) {
        public DialogueAnswer(String textUz, ChatMessage.RefusalType refusalType, FactCard usedFact) {
            this(textUz, refusalType, usedFact, null);
        }
    }

    DialogueAnswer answer(Hero hero, String question);

    /** Inglizcha javob ham kerakmi; ingliz tilini bilmaydigan dvigatellar uchun oddiy javob. */
    default DialogueAnswer answer(Hero hero, String question, boolean english) {
        return answer(hero, question);
    }
}
