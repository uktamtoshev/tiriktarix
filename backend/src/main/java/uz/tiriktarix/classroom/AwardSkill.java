package uz.tiriktarix.classroom;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * O'qituvchi maqtovi plitkalari (B30). Ro'yxat qat'iy: o'qituvchi erkin matn bilan
 * ball bermaydi, faqat oltita tayyor plitkadan birini tanlaydi. Nomlar frontenddagi
 * {@code AWARD_SKILLS} (lib/teacher.ts) bilan bir xil bo'lishi shart.
 *
 * <p>XP 5 yoki 10 — bazadagi CHECK (0..10) bilan mos.
 */
public enum AwardSkill {
    BARAKALLA("🌟", 10, "Barakalla!", "Молодец!"),
    FAOL("🙋", 5, "Faol ishtirok", "Активное участие"),
    DARSDA_SORAYMAN("📣", 5, "Darsda javobingni kutaman", "Жду твой ответ на уроке"),
    YANA_URIN("💪", 5, "Yana urinib ko'r", "Попробуй ещё"),
    TEZ_OSDI("🚀", 10, "Tez o'sding", "Быстро растёшь"),
    YORDAMCHI("🤝", 10, "Sinfdoshga yordam", "Помог однокласснику");

    private final String emoji;
    private final int xp;
    private final String titleUz;
    private final String titleRu;

    AwardSkill(String emoji, int xp, String titleUz, String titleRu) {
        this.emoji = emoji;
        this.xp = xp;
        this.titleUz = titleUz;
        this.titleRu = titleRu;
    }

    public String emoji() {
        return emoji;
    }

    public int xp() {
        return xp;
    }

    public String titleUz() {
        return titleUz;
    }

    public String titleRu() {
        return titleRu;
    }

    /** Kod bo'yicha plitka; noma'lum yoki bo'sh kod — 400. */
    public static AwardSkill parse(String code) {
        if (code != null) {
            for (AwardSkill s : values()) {
                if (s.name().equals(code.trim())) {
                    return s;
                }
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noma'lum maqtov turi");
    }

    /** Bazadagi kod bo'yicha; plitka ro'yxatidan chiqib ketgan eski kod bo'lsa — xato emas, null. */
    static AwardSkill orNull(String code) {
        try {
            return parse(code);
        } catch (ResponseStatusException e) {
            return null;
        }
    }
}
