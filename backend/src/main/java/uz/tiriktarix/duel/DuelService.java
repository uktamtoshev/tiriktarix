package uz.tiriktarix.duel;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.avatar.AvatarService.AvatarLook;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizService;
import uz.tiriktarix.quiz.QuizService.AnswerReview;
import uz.tiriktarix.quiz.QuizService.QuestionDto;

/**
 * Bellashuv — ikki o'yinchining bir daqiqalik bahsi.
 *
 * QOIDA (eng muhimi). Raqib SENING savollaringni ko'rmaydi, sen ham uniki:
 * har bir o'yinchining savollari serverda saqlanadi va tashqariga faqat
 * SO'ROVCHINING o'z joriy savoli chiqadi. Umumiy bo'lgan yagona narsa —
 * hisob va qolgan vaqt.
 *
 * IKKI YO'L BILAN O'YIN BOSHLANADI.
 *   1) «O'ynash» — navbat. Server reytingi yaqin raqibni o'zi topadi va
 *      ikkalasi xonaga tushgach o'yin avtomatik boshlanadi.
 *   2) Kod — do'st bilan o'ynash uchun: xona ochiladi, kod aytiladi, startni
 *      xona egasi beradi.
 *
 * REYTING. O'yin tugagach Elo formulasi bo'yicha hisoblanadi va profilga
 * yoziladi. Kuchli raqibni yengish ko'p ball beradi, kuchsizni yengish — kam.
 *
 * USTUNLIK (daraja + jihoz). Bu — savolga bo'lgan bilim tekshiruvi emas,
 * o'yinchining umumiy yutuqlari uchun mukofot: yuqori daraja (XP) va kiyilgan
 * NODIR jihozlar sohibi bitta boshlang'ich ball bilan boshlaydi hamda teng
 * hisobda (durang o'rniga) g'olib chiqadi. Bu HAR DOIM oz — bilim bilan
 * to'plangan hisobni yengib bo'lmaydi, faqat tengmani hal qiladi.
 *
 * NEGA XOTIRADA, BAZADA EMAS. Bellashuv umri — bir daqiqa. Bu kontent emas,
 * o'tkinchi holat. Bazaga NATIJA (reyting) va har bir javob (quiz_answers,
 * V335 — xatolar daftari uchun) tushadi; xona holati esa tushmaydi.
 *
 * XATOGA JAZO YO'Q. Noto'g'ri javobda ball qo'shilmaydi va keyingi savol
 * darhol keladi — bir daqiqalik o'yinda minus ball bolani cho'chitadi.
 */
@Service
public class DuelService {

    private static final Logger LOG = LoggerFactory.getLogger(DuelService.class);

    /** Bir raund — bir daqiqa. */
    public static final int ROUND_SECONDS = 60;

    /** Elo K-koeffitsiyenti: bitta o'yinda reyting qanchaga siljishi mumkin. */
    private static final int ELO_K = 24;

    /** Kuchli tomonga (yuqori daraja + nodir jihoz) beriladigan boshlang'ich ball. */
    private static final int ADVANTAGE_BONUS = 1;

    /**
     * Savolni O'QIMASDAN bosishga qarshi to'siq: javob savol chiqqanidan
     * kamida shuncha vaqt o'tgach kelishi kerak, aks holda ball berilmaydi
     * (savol baribir almashadi — xuddi noto'g'ri javobdagidek). Ikki soniyada
     * savolni o'qib ulgurish mumkin emas — bu tugmalarni tavakkal bosish.
     */
    private static final long MIN_ANSWER_MS = 2_000;

    /** Tashlab ketilgan xonalar shuncha vaqtdan keyin o'chiriladi. */
    private static final Duration LIFETIME = Duration.ofMinutes(30);

    /** Navbatda shuncha turgandan keyin yozuv eskirgan deb hisoblanadi. */
    private static final Duration QUEUE_LIFETIME = Duration.ofMinutes(3);

    /** Boshida faqat shu qadar farqli raqib mos keladi… */
    private static final int MATCH_BASE = 60;

    /** …har kutilgan soniya oynani shuncha kengaytiradi. */
    private static final int MATCH_GROWTH = 30;

    /** Shuncha soniyadan keyin oyna butunlay ochiladi — bola raqibsiz qolmasin. */
    private static final int MATCH_OPEN_AFTER = 45;

    private static final int MAX_CODE_ATTEMPTS = 50;

    public enum Phase { WAITING, RUNNING, FINISHED }

    public enum QueuePhase { SEARCHING, MATCHED }

    /**
     * Ilvirs (bot) darajalari. Har birida javob tezligi, aniqlik va «kuch»
     * (daraja/jihoz) bor — QIYIN darajadagi Ilvirs ustunlik bonusini ham oladi,
     * xuddi kuchli o'yinchi kabi.
     */
    public enum BotLevel {
        OSON(9_000, 0.45, 2, 0, "oddiy-yigit"),
        ORTA(7_000, 0.60, 5, 0, "jangchi"),
        QIYIN(5_000, 0.75, 10, 2, "sarkarda");

        private final int intervalMs;
        private final double accuracy;
        private final int rankLevel;
        private final int rareEquipped;
        private final String archetype;

        BotLevel(int intervalMs, double accuracy, int rankLevel, int rareEquipped, String archetype) {
            this.intervalMs = intervalMs;
            this.accuracy = accuracy;
            this.rankLevel = rankLevel;
            this.rareEquipped = rareEquipped;
            this.archetype = archetype;
        }
    }

    // ============================== Tashqi DTO'lar ==============================

    /**
     * Raqib haqida tashqariga chiqadigan YAGONA ma'lumot. Savoli bu yerda yo'q.
     *
     * @param rankLevel     XP dan hisoblangan daraja — ustunlik shundan keladi.
     * @param rareEquipped  kiyilgan NODIR (RARE) jihozlar soni.
     * @param gender        jangchi siluetini chizish uchun — "MALE"/"FEMALE"/null.
     * @param archetype     jangchi tipi (kiyim-boshi); null bo'lsa jinsga qarab standart tanlanadi.
     * @param equipped      slot → jihoz kodi (arenada ko'rinadigan jangchi ustida).
     */
    public record SideDto(String nickname, String scope, int score, int rating,
                          int rankLevel, int rareEquipped,
                          String gender, String archetype, Map<String, String> equipped) {
    }

    /** `question` — DOIM so'rovchining o'z savoli; `ratingDelta` — o'yin oxirida. */
    public record DuelStateDto(String code, Phase phase, int secondsLeft,
                               SideDto me, SideDto opponent,
                               QuestionDto question, boolean host, boolean ranked,
                               String outcome, Integer ratingDelta) {
    }

    /** Navbat holati: qidirilmoqda yoki raqib topildi. */
    public record QueueStateDto(QueuePhase phase, int rating, int waitedSeconds,
                                int toleranceNow, String code) {
    }

    // ============================== Ichki holat ==============================

    private static final class Side {
        private final String clientId;
        private final String nickname;
        private final String scope;
        private final int ratingAtStart;
        /** XP dan hisoblangan daraja va kiyilgan nodir jihozlar — ustunlik shulardan. */
        private final int rankLevel;
        private final int rareEquipped;
        /** Arenada jangchini chizish uchun — bir marta olinadi, o'yin davomida o'zgarmaydi. */
        private final AvatarLook look;
        /** O'yinchining SHAXSIY savollari — tashqariga to'liq chiqmaydi. */
        private final List<QuestionDto> pool;
        private int cursor;
        private int score;
        private Integer ratingDelta;
        /**
         * Joriy savol qachon berilgan (epoch ms). 0 — hali javob berilmagan,
         * ya'ni birinchi savol o'yin boshlanganidan beri turibdi.
         */
        private long questionIssuedAt;

        private Side(String clientId, String nickname, String scope, int rating,
                     int rankLevel, int rareEquipped, AvatarLook look, List<QuestionDto> pool) {
            this.clientId = clientId;
            this.nickname = nickname;
            this.scope = scope;
            this.ratingAtStart = rating;
            this.rankLevel = rankLevel;
            this.rareEquipped = rareEquipped;
            this.look = look;
            this.pool = pool;
        }

        /** Pul tugasa boshidan aylanadi — chaqqon o'yinchi savolsiz qolmasin. */
        private QuestionDto current() {
            return pool.get(cursor % pool.size());
        }

        /** Daraja + nodir jihozlar yig'indisi — kim kuchliroqligini shu bilan solishtiramiz. */
        private int power() {
            return rankLevel + rareEquipped;
        }

        private SideDto toDto() {
            return new SideDto(nickname, scope, score, ratingAtStart, rankLevel, rareEquipped,
                    look.gender(), look.archetype(), look.equipped());
        }
    }

    /**
     * Ilvirsning oldindan tuzilgan o'yin rejasi. Alohida taymer YO'Q — xuddi
     * reyting hisobidagi kabi: har poll kelganda o'tgan vaqtdan nechta javob
     * berilgani hisoblanadi. Reja o'yin boshida bir marta tuziladi, shuning
     * uchun natija poll'lar orasida deterministik.
     */
    private static final class BotPlan {
        private final int intervalMs;
        private final boolean[] correct;
        /** O'yin boshidagi hisob — ustunlik bonusi shu yerda saqlanib qoladi. */
        private final int baseScore;

        private BotPlan(int intervalMs, boolean[] correct, int baseScore) {
            this.intervalMs = intervalMs;
            this.correct = correct;
            this.baseScore = baseScore;
        }

        private int scoreAt(long elapsedMs) {
            long capped = Math.min(elapsedMs, ROUND_SECONDS * 1000L);
            int answered = (int) Math.min(capped / intervalMs, correct.length);
            int score = baseScore;
            for (int i = 0; i < answered; i++) {
                if (correct[i]) {
                    score++;
                }
            }
            return score;
        }
    }

    private static final class Duel {
        private final String code;
        private final Instant createdAt = Instant.now();
        private final Side host;
        /** Navbat orqali topilgan o'yin startni kutmaydi — ikkalasi kelishi bilan boshlanadi. */
        private final boolean ranked;
        private final Set<String> arrived = new HashSet<>();
        private Side guest;
        private Instant startedAt;
        private boolean rated;
        /** null — oddiy PvP; aks holda mehmon tomonda Ilvirs o'ynaydi. */
        private BotPlan botPlan;

        private Duel(String code, Side host, boolean ranked) {
            this.code = code;
            this.host = host;
            this.ranked = ranked;
        }

        private Side sideOf(String clientId) {
            if (host.clientId.equals(clientId)) {
                return host;
            }
            return guest != null && guest.clientId.equals(clientId) ? guest : null;
        }

        private Side otherThan(Side side) {
            return side == host ? guest : host;
        }

        private Phase phase() {
            if (startedAt == null) {
                return Phase.WAITING;
            }
            return secondsLeft() > 0 ? Phase.RUNNING : Phase.FINISHED;
        }

        private int secondsLeft() {
            if (startedAt == null) {
                return ROUND_SECONDS;
            }
            long gone = Duration.between(startedAt, Instant.now()).toSeconds();
            return (int) Math.max(0, ROUND_SECONDS - gone);
        }
    }

    /** Navbatda turgan o'yinchi. */
    private static final class Waiting {
        private final String clientId;
        private final String nickname;
        private final String scope;
        private final int rating;
        private final Instant since = Instant.now();

        private Waiting(String clientId, String nickname, String scope, int rating) {
            this.clientId = clientId;
            this.nickname = nickname;
            this.scope = scope;
            this.rating = rating;
        }

        private int waited() {
            return (int) Duration.between(since, Instant.now()).toSeconds();
        }

        /**
         * Kutish uzaygani sayin mos raqiblar doirasi kengayadi.
         *
         * NEGA CHEKSIZ BO'LIB KETADI. Maktabda ayni paytda navbatda ikki-uch
         * bola turishi mumkin va ularning reytingi juda farq qilishi mumkin.
         * Qat'iy yuqori chegara qo'yilsa, ular bir-birini umuman topmaydi va
         * navbatda abadiy turadi. Shuning uchun {@link #MATCH_OPEN_AFTER}
         * soniyadan keyin har qanday raqib qabul qilinadi: teng bo'lmagan
         * o'yin — raqibsiz qolishdan yaxshiroq.
         */
        private int tolerance() {
            int waited = waited();
            if (waited >= MATCH_OPEN_AFTER) {
                return Integer.MAX_VALUE;
            }
            return MATCH_BASE + MATCH_GROWTH * waited;
        }
    }

    private final Map<String, Duel> rooms = new ConcurrentHashMap<>();
    private final Map<String, Waiting> queue = new ConcurrentHashMap<>();
    /** Juftlik topilgach o'yinchi kodni shu yerdan oladi. */
    private final Map<String, String> matched = new ConcurrentHashMap<>();
    private final Object matchLock = new Object();

    private final SecureRandom random = new SecureRandom();
    private final QuizService quizService;
    private final ProfileService profileService;
    private final AvatarService avatarService;
    private final QuizAnswerRepository answers;

    public DuelService(QuizService quizService, ProfileService profileService,
                       AvatarService avatarService, QuizAnswerRepository answers) {
        this.quizService = quizService;
        this.profileService = profileService;
        this.avatarService = avatarService;
        this.answers = answers;
    }

    /** Ustunlik uchun: shu o'yinchining hozirgi daraja va kiyilgan nodir jihozlar soni. */
    private record Power(int rankLevel, int rareEquipped) {
    }

    private Power powerOf(String clientId) {
        return new Power(profileService.rankLevel(clientId), avatarService.rareEquippedCount(clientId));
    }

    // ============================== Navbat (reyting) ==============================

    /**
     * «O'ynash» — navbatga tushish. Har chaqiruvda juftlash urinib ko'riladi,
     * chunki kutish uzaygani sayin mos raqiblar doirasi kengayadi.
     */
    public QueueStateDto enqueue(String clientId, String nickname, String scope) {
        // Mavzuda savol yo'q bo'lsa — navbatga tushishdan oldin aytamiz
        quizService.duelPool(scope);
        int rating = profileService.duelRating(clientId);
        synchronized (matchLock) {
            sweepQueue();
            String ready = matched.get(clientId);
            if (ready != null) {
                return new QueueStateDto(QueuePhase.MATCHED, rating, 0, 0, ready);
            }
            queue.put(clientId, new Waiting(clientId, cleanNickname(nickname, "O'yinchi"), scope, rating));
            tryMatch(clientId);
            return queueState(clientId, rating);
        }
    }

    /** Navbat holati. Bu yerda ham juftlash urinib ko'riladi — oyna kengaygan bo'lishi mumkin. */
    public QueueStateDto queueState(String clientId) {
        synchronized (matchLock) {
            sweepQueue();
            String ready = matched.get(clientId);
            if (ready != null) {
                return new QueueStateDto(QueuePhase.MATCHED, ratingInQueue(clientId), 0, 0, ready);
            }
            Waiting me = queue.get(clientId);
            if (me == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Siz navbatda emassiz");
            }
            tryMatch(clientId);
            return queueState(clientId, me.rating);
        }
    }

    /** Navbatdan chiqish. */
    public void dequeue(String clientId) {
        synchronized (matchLock) {
            queue.remove(clientId);
            matched.remove(clientId);
        }
    }

    private QueueStateDto queueState(String clientId, int rating) {
        String ready = matched.get(clientId);
        if (ready != null) {
            return new QueueStateDto(QueuePhase.MATCHED, rating, 0, 0, ready);
        }
        Waiting me = queue.get(clientId);
        int waited = me == null ? 0 : me.waited();
        int tolerance = me == null ? MATCH_BASE : me.tolerance();
        return new QueueStateDto(QueuePhase.SEARCHING, rating, waited, tolerance, null);
    }

    private int ratingInQueue(String clientId) {
        Waiting me = queue.get(clientId);
        return me != null ? me.rating : profileService.duelRating(clientId);
    }

    /**
     * Reyting bo'yicha juftlash: eng yaqin raqib tanlanadi, ammo faqat
     * ikkalasining biri uchun ham oyna yetadigan bo'lsa. Uzoq kutgan o'yinchi
     * yangi kelganni «tortib olishi» mumkin — shuning uchun ikkala tolerantlik
     * ham tekshiriladi.
     */
    private void tryMatch(String clientId) {
        Waiting me = queue.get(clientId);
        if (me == null) {
            return;
        }
        Waiting best = null;
        int bestGap = Integer.MAX_VALUE;
        for (Waiting other : queue.values()) {
            if (other.clientId.equals(me.clientId)) {
                continue;
            }
            int gap = Math.abs(other.rating - me.rating);
            if (gap > Math.max(me.tolerance(), other.tolerance())) {
                continue;
            }
            if (gap < bestGap) {
                bestGap = gap;
                best = other;
            }
        }
        if (best == null) {
            return;
        }
        queue.remove(me.clientId);
        queue.remove(best.clientId);
        Duel duel = pair(me, best);
        matched.put(me.clientId, duel.code);
        matched.put(best.clientId, duel.code);
    }

    private Duel pair(Waiting a, Waiting b) {
        Power powerA = powerOf(a.clientId);
        Power powerB = powerOf(b.clientId);
        Side host = new Side(a.clientId, a.nickname, a.scope, a.rating,
                powerA.rankLevel(), powerA.rareEquipped(), avatarService.lookOf(a.clientId),
                quizService.duelPool(a.scope));
        Side guest = new Side(b.clientId, b.nickname, b.scope, b.rating,
                powerB.rankLevel(), powerB.rareEquipped(), avatarService.lookOf(b.clientId),
                quizService.duelPool(b.scope));
        applyAdvantage(host, guest);
        Duel duel = new Duel(nextFreeCode(), host, true);
        duel.guest = guest;
        rooms.put(duel.code, duel);
        return duel;
    }

    /**
     * Kuchli tomonga (yuqori daraja + nodir jihoz) boshlang'ich ball beriladi.
     * Faqat ikkalasi ham ma'lum bo'lganda chaqiriladi — teng kuchda hech kimga
     * bonus berilmaydi.
     */
    private static void applyAdvantage(Side host, Side guest) {
        int gap = host.power() - guest.power();
        if (gap > 0) {
            host.score += ADVANTAGE_BONUS;
        } else if (gap < 0) {
            guest.score += ADVANTAGE_BONUS;
        }
    }

    private void sweepQueue() {
        Instant deadline = Instant.now().minus(QUEUE_LIFETIME);
        queue.values().removeIf(w -> w.since.isBefore(deadline));
    }

    // ============================== Kod bilan o'yin ==============================

    /** Xona ochish. Qaytgan kodni o'yinchi raqibiga aytadi. */
    public DuelStateDto create(String clientId, String nickname, String scope) {
        sweepExpired();
        Power power = powerOf(clientId);
        Side host = new Side(clientId, cleanNickname(nickname, "Chaqiruvchi"), scope,
                profileService.duelRating(clientId), power.rankLevel(), power.rareEquipped(),
                avatarService.lookOf(clientId), quizService.duelPool(scope));
        Duel duel = new Duel(nextFreeCode(), host, false);
        rooms.put(duel.code, duel);
        return state(duel, host);
    }

    // ============================== Ilvirs bilan o'yin ==============================

    /** Ilvirs (bot) tomonining doimiy clientId si — profil yaratilmaydi, reyting yozilmaydi. */
    private static final String BOT_CLIENT_ID = "ilvirs-bot";

    /**
     * Ilvirs bilan mashq jangi. Xona ochilishi bilanoq boshlanadi: Ilvirs doim
     * tayyor, kod va kutish yo'q. Natija reytingga YOZILMAYDI — bu mashq,
     * mag'lubiyat bolani jazolamasligi kerak.
     */
    public DuelStateDto createBot(String clientId, String nickname, String scope, BotLevel level) {
        sweepExpired();
        Power power = powerOf(clientId);
        Side host = new Side(clientId, cleanNickname(nickname, "O'yinchi"), scope,
                profileService.duelRating(clientId), power.rankLevel(), power.rareEquipped(),
                avatarService.lookOf(clientId), quizService.duelPool(scope));
        Side bot = new Side(BOT_CLIENT_ID, "Ilvirs", scope, 1000,
                level.rankLevel, level.rareEquipped,
                new AvatarLook("MALE", level.archetype, Map.of(), null),
                quizService.duelPool(scope));
        applyAdvantage(host, bot);
        // Reja bir marta tuziladi — natija poll'lar orasida o'zgarib qolmaydi
        boolean[] correct = new boolean[ROUND_SECONDS * 1000 / level.intervalMs + 1];
        for (int i = 0; i < correct.length; i++) {
            correct[i] = random.nextDouble() < level.accuracy;
        }
        Duel duel = new Duel(nextFreeCode(), host, false);
        duel.guest = bot;
        duel.botPlan = new BotPlan(level.intervalMs, correct, bot.score);
        duel.startedAt = Instant.now();
        rooms.put(duel.code, duel);
        return state(duel, host);
    }

    /** Kod bo'yicha qo'shilish. Raqib O'Z mavzusini tanlaydi — u boshqa bo'lishi mumkin. */
    public DuelStateDto join(String code, String clientId, String nickname, String scope) {
        Duel duel = require(code);
        synchronized (duel) {
            Side existing = duel.sideOf(clientId);
            if (existing != null) {
                // Sahifa yangilangan bo'lsa — bu qayta kirish, yangi o'yinchi emas
                return state(duel, existing);
            }
            if (duel.guest != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu bellashuvda joy band");
            }
            if (duel.startedAt != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Bellashuv allaqachon boshlangan");
            }
            Power power = powerOf(clientId);
            duel.guest = new Side(clientId, cleanNickname(nickname, "Raqib"), scope,
                    profileService.duelRating(clientId), power.rankLevel(), power.rareEquipped(),
                    avatarService.lookOf(clientId), quizService.duelPool(scope));
            applyAdvantage(duel.host, duel.guest);
            return state(duel, duel.guest);
        }
    }

    /** Startni faqat xona egasi beradi va faqat raqib kelgach. */
    public DuelStateDto start(String code, String clientId) {
        Duel duel = require(code);
        synchronized (duel) {
            Side side = requireSide(duel, clientId);
            if (side != duel.host) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Startni xona egasi beradi");
            }
            if (duel.guest == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Raqib hali qo'shilmadi");
            }
            if (duel.startedAt == null) {
                duel.startedAt = Instant.now();
            }
            return state(duel, side);
        }
    }

    // ============================== O'yin ==============================

    /** Holatni so'rash — sekundiga bir marta chaqiriladi. */
    public DuelStateDto state(String code, String clientId) {
        Duel duel = require(code);
        synchronized (duel) {
            return state(duel, requireSide(duel, clientId));
        }
    }

    /**
     * Javob. Tekshiruv SERVERDA: mijoz «to'g'ri javob berdim» deb ayta olmaydi.
     * Noto'g'ri javobda ball qo'shilmaydi, ammo savol baribir almashadi.
     * 2 soniyadan tez kelgan javob ham hisoblanmaydi ({@link #MIN_ANSWER_MS}) —
     * savolni o'qimasdan tavakkal bosish ball keltirmasin.
     */
    public DuelStateDto answer(String code, String clientId, Long questionId, int chosenIndex) {
        Duel duel = require(code);
        synchronized (duel) {
            Side side = requireSide(duel, clientId);
            if (duel.phase() != Phase.RUNNING) {
                return state(duel, side);
            }
            // Faqat joriy savolga javob qabul qilinadi — eski savolni qayta
            // yuborib ball to'plash yo'lini yopadi
            if (!side.current().id().equals(questionId)) {
                return state(duel, side);
            }
            long now = System.currentTimeMillis();
            long issuedAt = side.questionIssuedAt != 0
                    ? side.questionIssuedAt
                    : duel.startedAt.toEpochMilli();
            boolean tooFast = now - issuedAt < MIN_ANSWER_MS;
            AnswerReview review = quizService.check(questionId, chosenIndex);
            // Javob yozuvi (V335): bellashuvda quiz_results yo'q — resultId null.
            // «Tez bosish» ballga ta'sir qiladi, yozuvga emas: xatolar daftariga
            // bola haqiqatda nima tanlagani kerak. Ilvirs answer() ni chaqirmaydi —
            // uning javoblari yozilmaydi. Yozuv ikkilamchi statistika: u ball va
            // kursorni o'zgartirishdan OLDIN, xato bo'lsa o'yinni buzmaydi.
            recordAnswer(clientId, side.scope, questionId, chosenIndex, review.correct());
            if (!tooFast && review.correct()) {
                side.score++;
            }
            side.cursor++;
            side.questionIssuedAt = now;
            return state(duel, side);
        }
    }

    /** quiz_answers ga yozish; xato bo'lsa faqat log — bellashuv davom etadi. */
    private void recordAnswer(String clientId, String scope, Long questionId, int chosenIndex,
                              boolean correct) {
        try {
            answers.save(new QuizAnswer(null, profileService.getOrCreate(clientId).getId(),
                    questionId, scope, QuizAnswer.SOURCE_DUEL, chosenIndex, correct, false));
        } catch (RuntimeException e) {
            LOG.warn("Bellashuv javobini yozib bo'lmadi (savol {}): {}", questionId, e.toString());
        }
    }

    /** O'yinchi chiqib ketdi — xonani bo'shatamiz. */
    public void leave(String code, String clientId) {
        Duel duel = rooms.get(code);
        if (duel == null) {
            return;
        }
        synchronized (duel) {
            if (duel.sideOf(clientId) != null) {
                rooms.remove(code);
            }
        }
        matched.remove(clientId);
    }

    // ============================== Yordamchilar ==============================

    private DuelStateDto state(Duel duel, Side side) {
        // Navbat orqali topilgan o'yin: ikkalasi ekranga kelishi bilan boshlanadi
        if (duel.ranked && duel.startedAt == null && duel.guest != null) {
            duel.arrived.add(side.clientId);
            if (duel.arrived.size() >= 2) {
                duel.startedAt = Instant.now();
            }
        }
        // Ilvirs javoblari: taymersiz, o'tgan vaqtdan qayta hisoblanadi
        if (duel.botPlan != null && duel.startedAt != null) {
            duel.guest.score = duel.botPlan.scoreAt(
                    Duration.between(duel.startedAt, Instant.now()).toMillis());
        }
        Phase phase = duel.phase();
        if (phase == Phase.FINISHED) {
            applyRating(duel);
        }
        Side other = duel.otherThan(side);
        // Savol faqat o'yin ketayotganda va faqat SHU o'yinchi uchun beriladi
        QuestionDto question = phase == Phase.RUNNING ? side.current() : null;
        return new DuelStateDto(duel.code, phase, duel.secondsLeft(),
                side.toDto(), other == null ? null : other.toDto(),
                question, side == duel.host, duel.ranked,
                outcome(phase, side, other), side.ratingDelta);
    }

    /**
     * Reytingni bir marta hisoblab, profillarga yozadi.
     *
     * Alohida taymer yo'q: birinchi bo'lib holatni so'ragan o'yinchi hisobni
     * ishga tushiradi. `rated` bayrog'i takror yozilishdan saqlaydi.
     */
    private void applyRating(Duel duel) {
        if (duel.rated || duel.guest == null) {
            return;
        }
        duel.rated = true;
        // Ilvirs bilan o'yin — mashq: reyting yozilmaydi, bot profili ham yaratilmaydi
        if (duel.botPlan != null) {
            return;
        }
        Side a = duel.host;
        Side b = duel.guest;
        double actualA = result(a, b);
        int deltaA = eloDelta(a.ratingAtStart, b.ratingAtStart, actualA);
        int deltaB = eloDelta(b.ratingAtStart, a.ratingAtStart, 1 - actualA);
        a.ratingDelta = deltaA;
        b.ratingDelta = deltaB;
        profileService.applyDuelResult(a.clientId, deltaA, outcomeCode(actualA));
        profileService.applyDuelResult(b.clientId, deltaB, outcomeCode(1 - actualA));
    }

    /** Elo: kutilgan natijadan qanchalik chetlashgan bo'lsa, shuncha ball. */
    // Paket ichida ochiq — reyting hisobi sinovdan o'tkaziladi (DuelRatingTest).
    static int eloDelta(int mine, int opponent, double actual) {
        double expected = 1.0 / (1.0 + Math.pow(10, (opponent - mine) / 400.0));
        return (int) Math.round(ELO_K * (actual - expected));
    }

    /** 1 — g'alaba, 0 — mag'lubiyat, -1 — durang (LearnerProfile shartiga mos). */
    private static int outcomeCode(double actual) {
        if (actual == 1) {
            return 1;
        }
        return actual == 0 ? 0 : -1;
    }

    /** Yakun so'rovchining nuqtai nazaridan. */
    private String outcome(Phase phase, Side side, Side other) {
        if (phase != Phase.FINISHED || other == null) {
            return null;
        }
        double actual = result(side, other);
        if (actual == 1) {
            return "WIN";
        }
        return actual == 0 ? "LOSS" : "DRAW";
    }

    /**
     * 1 — {@code side} g'olib, 0 — mag'lub, 0.5 — durang.
     *
     * TENG HISOBDA USTUNLIK HAL QILADI. Bilim bilan to'plangan hisobni hech
     * narsa yenga olmaydi (skor teng bo'lmasa — shu yerda tugaydi); faqat aniq
     * durang holatida yuqori daraja + nodir jihoz sohibi g'olib deb topiladi.
     */
    private static double result(Side side, Side other) {
        if (side.score != other.score) {
            return side.score > other.score ? 1 : 0;
        }
        int gap = side.power() - other.power();
        if (gap == 0) {
            return 0.5;
        }
        return gap > 0 ? 1 : 0;
    }

    private Duel require(String code) {
        Duel duel = rooms.get(code == null ? "" : code.trim());
        if (duel == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bunday kodli bellashuv topilmadi");
        }
        return duel;
    }

    private Side requireSide(Duel duel, String clientId) {
        Side side = duel.sideOf(clientId);
        if (side == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Siz bu bellashuv ishtirokchisi emassiz");
        }
        return side;
    }

    private String nextFreeCode() {
        for (int i = 0; i < MAX_CODE_ATTEMPTS; i++) {
            String code = String.format("%04d", random.nextInt(10_000));
            if (!rooms.containsKey(code)) {
                return code;
            }
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Hozir bo'sh kod topilmadi, birozdan keyin urinib ko'ring");
    }

    private static String cleanNickname(String raw, String fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        String trimmed = raw.trim();
        return trimmed.length() > 24 ? trimmed.substring(0, 24) : trimmed;
    }

    /** Tashlab ketilgan xonalarni tozalash — xotira cheksiz o'smasligi uchun. */
    private void sweepExpired() {
        Instant deadline = Instant.now().minus(LIFETIME);
        List<String> gone = new ArrayList<>();
        rooms.forEach((code, duel) -> {
            if (duel.createdAt.isBefore(deadline)) {
                gone.add(code);
            }
        });
        gone.forEach(rooms::remove);
    }
}
