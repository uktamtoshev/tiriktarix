package uz.tiriktarix.notification;

/**
 * Bildirishnoma matnlari — o'zbekcha va ruscha, bir joyda. Server tilni bilmaydi
 * (tanlovni mijoz qiladi), shuning uchun har bir bildirishnoma ikkala tilda saqlanadi.
 * Sarlavhaning ruscha shakli yo'q bo'lsa (o'qituvchi o'z sarlavhasini yozgan) —
 * o'zbekcha sarlavha ikkala tilda ham ko'rinadi.
 */
public final class NotificationMessages {

    private NotificationMessages() {
    }

    /** Bitta bildirishnomaning matni va havolasi (tur va adresat — alohida). */
    public record Message(String titleUz, String titleRu, String bodyUz, String bodyRu, String link) {

        public static Message of(String titleUz, String titleRu, String link) {
            return new Message(titleUz, titleRu, null, null, link);
        }
    }

    /** O'qituvchiga: sinfga yangi o'quvchi qo'shildi. */
    public static Message newPupil(String name, Long classroomId) {
        String who = name == null || name.isBlank() ? null : name.trim();
        return Message.of(
                "Yangi o'quvchi: " + (who == null ? "ismsiz o'quvchi" : who),
                "Новый ученик: " + (who == null ? "без имени" : who),
                "/oqituvchi/sinf/" + classroomId);
    }

    /** O'quvchiga: o'qituvchi yangi topshiriq berdi. */
    public static Message assignmentNew(String titleUz, String titleRu) {
        return Message.of("Yangi topshiriq: " + titleUz, "Новое задание: " + orUz(titleRu, titleUz), "/vazifalar");
    }

    /**
     * O'quvchiga: muddat ertaga. Havola har bir topshiriq uchun alohida — takrorni
     * rad etish (tur + havola + vaqt) ikki topshiriqni bir-biriga adashtirmasin.
     */
    public static Message dueTomorrow(Long assignmentId, String titleUz, String titleRu) {
        return Message.of("Muddat ertaga: " + titleUz, "Срок завтра: " + orUz(titleRu, titleUz),
                "/vazifalar?topshiriq=" + assignmentId);
    }

    /** O'qituvchiga: muddat o'tdi, {@code n} nafar bajarmadi. Havola — sinfning «Topshiriqlar» yorlig'i. */
    public static Message overdue(Long classroomId, Long assignmentId, String titleUz, String titleRu, int n) {
        return Message.of(titleUz + ": " + n + " o'quvchi bajarmadi",
                orUz(titleRu, titleUz) + ": " + n + " " + ruNotDone(n),
                "/oqituvchi/sinf/" + classroomId + "?topshiriq=" + assignmentId + "#topshiriqlar");
    }

    /** O'quvchiga (B91): halol nazorat muddati tugadi — natija va to'g'ri javoblar ochildi. */
    public static Message answersRevealed(Long assignmentId, String titleUz, String titleRu) {
        return new Message("Javoblar ochildi: " + titleUz, "Ответы открыты: " + orUz(titleRu, titleUz),
                "Natijang va to'g'ri javoblar tayyor", "Твой результат и верные ответы готовы",
                "/vazifalar/savollar/" + assignmentId);
    }

    /** O'quvchiga: yangi yutuq. */
    public static Message achievement(String titleUz, String titleRu) {
        return Message.of("Yutuq: " + titleUz, "Достижение: " + orUz(titleRu, titleUz), "/profil");
    }

    /** O'quvchiga: dushanba kuni o'tgan hafta xulosasi. */
    public static Message weekSummary(int xp, int quizzes) {
        return Message.of("Hafta yakuni: +" + xp + " XP, " + quizzes + " test",
                "Итоги недели: +" + xp + " XP, " + quizzes + " " + ruTests(quizzes), "/profil");
    }

    /** Juft seriya (B89) kartasiga havola — /sinfim sahifasidagi langar. */
    static final String PAIR_LINK = "/sinfim#juft-seriya";

    /** O'quvchiga (B89): sinfdosh juft seriyaga taklif qildi. */
    public static Message pairInvite(String name) {
        return Message.of("Juft seriya taklifi: " + pairWhoUz(name),
                "Приглашение в общую серию: " + pairWhoRu(name), PAIR_LINK);
    }

    /** Taklif qiluvchiga (B89): sinfdosh taklifni qabul qildi. */
    public static Message pairAccepted(String name) {
        return Message.of(pairWhoUz(name) + " juft seriyaga qo'shildi 🔥",
                pairWhoRu(name) + " теперь в общей серии с тобой 🔥", PAIR_LINK);
    }

    /** Juftga (B89): «Turtki» — bugun hali shug'ullanmagan sherikka; {@code days} — joriy umumiy olov. */
    public static Message pairNudge(String name, int days) {
        String uz = pairWhoUz(name);
        String ru = pairWhoRu(name);
        return new Message("Jufting seni kutyapti 👋", "Твоя пара ждёт тебя 👋",
                days > 0 ? uz + ": bugun bitta mashq qil — umumiy olov " + days + " kun 🔥"
                        : uz + ": bugun birga boshlaymiz!",
                days > 0 ? ru + ": позанимайся сегодня — общий огонёк " + days + " " + ruDays(days) + " 🔥"
                        : ru + ": начнём сегодня вместе!",
                PAIR_LINK);
    }

    private static String pairWhoUz(String name) {
        return name == null || name.isBlank() ? "Sinfdosh" : name.trim();
    }

    private static String pairWhoRu(String name) {
        return name == null || name.isBlank() ? "Одноклассник" : name.trim();
    }

    /** «1 день, 2–4 дня, 5+ дней». */
    static String ruDays(int n) {
        int last = n % 10;
        int two = n % 100;
        if (last == 1 && two != 11) return "день";
        if (last >= 2 && last <= 4 && (two < 12 || two > 14)) return "дня";
        return "дней";
    }

    /** «1 не сделал, 2–4 не сделали, 5+ не сделали» — ruscha son moslashuvi. */
    static String ruNotDone(int n) {
        return n % 10 == 1 && n % 100 != 11 ? "не сделал" : "не сделали";
    }

    /** «1 тест, 2–4 теста, 5+ тестов». */
    static String ruTests(int n) {
        int last = n % 10;
        int two = n % 100;
        if (last == 1 && two != 11) return "тест";
        if (last >= 2 && last <= 4 && (two < 12 || two > 14)) return "теста";
        return "тестов";
    }

    private static String orUz(String ru, String uz) {
        return ru == null || ru.isBlank() ? uz : ru;
    }
}
