package uz.tiriktarix.notification;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.notification.NotificationMessages.Message;
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Sayt ichidagi bildirishnomalar (B29): yozish, lenta, o'qilmaganlar soni.
 * Push, e-mail va SMS yo'q — faqat sarlavhadagi qo'ng'iroqcha.
 *
 * <p>ADRESAT. Kirgan o'quvchi — profili bo'yicha ({@code clientId}); o'qituvchi va
 * administrator — hisob id si bo'yicha. Profili yo'q hisob (masalan, admin) uchun
 * lenta bo'sh, xato emas.
 *
 * <p>KESH. O'qilmaganlar soni har 2 daqiqada, har bir ochiq varaqdan so'raladi,
 * shuning uchun u {@value #UNREAD_TTL_MS} ms xotirada saqlanadi. Yozuv va «o'qildi»
 * keshni darrov bekor qiladi — son eskirib qolmaydi.
 *
 * <p>XATO XAVFSIZLIGI. Bildirishnoma — yordamchi narsa: yutuq hisobidagi kutilmagan
 * xato ({@link #notifyNewAchievements}) sinov natijasini buzmasligi uchun ushlanadi.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    /** O'qilmaganlar sonining xotirada turish muddati (ms). */
    public static final long UNREAD_TTL_MS = 60_000;
    /** Lentadagi qatorlar chegarasi. */
    public static final int MAX_FEED = 30;
    /** Kesh shuncha kalitdan oshsa tozalanadi (xotira cheksiz o'smasin). */
    static final int MAX_CACHE_KEYS = 20_000;

    /** Lentadagi qator. {@code read} — o'qilgan. */
    public record Item(Long id, String kind, String titleUz, String titleRu, String bodyUz, String bodyRu,
                       String link, OffsetDateTime createdAt, boolean read) {

        static Item of(Notification n) {
            return new Item(n.getId(), n.getKind(), n.getTitleUz(), n.getTitleRu(), n.getBodyUz(), n.getBodyRu(),
                    n.getLink(), n.getCreatedAt(), n.isRead());
        }
    }

    public record Feed(long unread, List<Item> items) {
        static final Feed EMPTY = new Feed(0, List.of());
    }

    public record UnreadCount(long unread) {
    }

    /** Adresat: aynan bittasi to'ldirilgan. */
    private record Target(Long profileId, Long teacherUserId) {

        String key() {
            return profileId != null ? "p:" + profileId : "t:" + teacherUserId;
        }
    }

    private final NotificationRepository repository;
    private final LearnerProfileRepository profiles;
    private final AchievementService achievements;
    private final QuizResultRepository quizResults;
    private final ConversationRepository conversations;
    private final LongSupplier clock;
    /** kalit → {son, olingan vaqt (ms)}. */
    private final ConcurrentHashMap<String, long[]> unreadCache = new ConcurrentHashMap<>();

    @Autowired
    public NotificationService(NotificationRepository repository, LearnerProfileRepository profiles,
                               AchievementService achievements, QuizResultRepository quizResults,
                               ConversationRepository conversations) {
        this(repository, profiles, achievements, quizResults, conversations, System::currentTimeMillis);
    }

    /** Soatni tashqaridan berish — sinov 60 soniya kutib o'tirmasin. */
    NotificationService(NotificationRepository repository, LearnerProfileRepository profiles,
                        AchievementService achievements, QuizResultRepository quizResults,
                        ConversationRepository conversations, LongSupplier clock) {
        this.repository = repository;
        this.profiles = profiles;
        this.achievements = achievements;
        this.quizResults = quizResults;
        this.conversations = conversations;
        this.clock = clock;
    }

    // ============================== Yozish ==============================

    public void notifyPupil(Long profileId, String kind, Message m) {
        if (profileId == null || m == null) return;
        repository.save(Notification.forPupil(profileId, kind, m.titleUz(), m.titleRu(), m.bodyUz(), m.bodyRu(), m.link()));
        unreadCache.remove("p:" + profileId);
    }

    /** Har bir profilga bittadan; takrorlangan va bo'sh id lar tashlab ketiladi. */
    public void notifyPupils(Collection<Long> profileIds, String kind, Message m) {
        if (profileIds == null || m == null) return;
        Set<Long> unique = profileIds.stream().filter(java.util.Objects::nonNull)
                .collect(Collectors.toCollection(java.util.LinkedHashSet::new));
        for (Long id : unique) {
            notifyPupil(id, kind, m);
        }
    }

    /**
     * Tungi vazifalar uchun: shu tur va havola bilan {@code since} dan beri bildirishnoma
     * bor bo'lsa — yozmaydi (qayta ishga tushish yoki ikki marta ishlash takror bermasin).
     *
     * @return yozilgan bo'lsa true
     */
    public boolean notifyPupilOnce(Long profileId, String kind, Message m, OffsetDateTime since) {
        if (profileId == null || m == null) return false;
        if (repository.existsByProfileIdAndKindAndLinkAndCreatedAtAfter(profileId, kind, m.link(), since)) {
            return false;
        }
        notifyPupil(profileId, kind, m);
        return true;
    }

    public void notifyTeacher(Long userId, String kind, Message m) {
        if (userId == null || m == null) return;
        repository.save(Notification.forTeacher(userId, kind, m.titleUz(), m.titleRu(), m.bodyUz(), m.bodyRu(), m.link()));
        unreadCache.remove("t:" + userId);
    }

    public boolean notifyTeacherOnce(Long userId, String kind, Message m, OffsetDateTime since) {
        if (userId == null || m == null) return false;
        if (repository.existsByTeacherUserIdAndKindAndLinkAndCreatedAtAfter(userId, kind, m.link(), since)) {
            return false;
        }
        notifyTeacher(userId, kind, m);
        return true;
    }

    // ============================== O'qish ==============================

    /** O'qilmaganlar soni; {@value #UNREAD_TTL_MS} ms gacha eski qiymat beriladi. */
    public UnreadCount unread(AuthPrincipal principal) {
        Optional<Target> target = resolve(principal);
        if (target.isEmpty()) return new UnreadCount(0);
        return new UnreadCount(unreadOf(target.get()));
    }

    /** Lenta: yangisi birinchi, ko'pi bilan {@value #MAX_FEED} ta. Son — yangi (keshsiz) o'qiladi. */
    public Feed feed(AuthPrincipal principal, int limit) {
        Optional<Target> found = resolve(principal);
        if (found.isEmpty()) return Feed.EMPTY;
        Target t = found.get();
        PageRequest page = PageRequest.of(0, Math.max(1, Math.min(limit, MAX_FEED)));
        List<Notification> rows = t.profileId() != null
                ? repository.findByProfileIdOrderByCreatedAtDescIdDesc(t.profileId(), page)
                : repository.findByTeacherUserIdOrderByCreatedAtDescIdDesc(t.teacherUserId(), page);
        long unread = countUnread(t);
        unreadCache.put(t.key(), new long[] {unread, clock.getAsLong()});
        return new Feed(unread, rows.stream().map(Item::of).toList());
    }

    /**
     * «O'qildi». {@code ids == null} — hammasi; bo'sh ro'yxat — hech narsa. Begona id
     * jim o'tkazib yuboriladi (so'rov faqat adresatning o'z qatorlarini yangilaydi).
     * Metod ataylab tranzaksiyasiz: kesh yangilanish tasdiqlangandan KEYIN bekor qilinadi.
     */
    public void seen(AuthPrincipal principal, List<Long> ids) {
        Optional<Target> found = resolve(principal);
        if (found.isEmpty()) return;
        Target t = found.get();
        OffsetDateTime now = OffsetDateTime.now();
        if (ids == null) {
            if (t.profileId() != null) repository.markAllReadForProfile(t.profileId(), now);
            else repository.markAllReadForTeacher(t.teacherUserId(), now);
        } else if (!ids.isEmpty()) {
            // Lenta ko'pi bilan 30 ta xabar ko'rsatadi: IN (...) ro'yxati cheksiz o'smasin
            List<Long> clean = ids.stream().filter(java.util.Objects::nonNull).distinct().limit(100).toList();
            if (!clean.isEmpty()) {
                if (t.profileId() != null) repository.markReadForProfile(t.profileId(), clean, now);
                else repository.markReadForTeacher(t.teacherUserId(), clean, now);
            }
        }
        unreadCache.remove(t.key());
    }

    private long unreadOf(Target t) {
        long now = clock.getAsLong();
        long[] cached = unreadCache.get(t.key());
        if (cached != null && now - cached[1] < UNREAD_TTL_MS) {
            return cached[0];
        }
        long fresh = countUnread(t);
        if (unreadCache.size() >= MAX_CACHE_KEYS) {
            unreadCache.clear();
        }
        unreadCache.put(t.key(), new long[] {fresh, now});
        return fresh;
    }

    private long countUnread(Target t) {
        return t.profileId() != null
                ? repository.countByProfileIdAndReadAtIsNull(t.profileId())
                : repository.countByTeacherUserIdAndReadAtIsNull(t.teacherUserId());
    }

    /** USER → profil; TEACHER/ADMIN → hisob id si. Profil topilmasa — bo'sh. */
    private Optional<Target> resolve(AuthPrincipal principal) {
        if (principal == null) return Optional.empty();
        if (principal.isTeacher()) {
            return principal.userId() == null ? Optional.empty() : Optional.of(new Target(null, principal.userId()));
        }
        if (principal.clientId() == null) return Optional.empty();
        return profiles.findByClientId(principal.clientId()).map(p -> new Target(p.getId(), null));
    }

    // ============================== Yutuqlar ==============================

    /**
     * Profilning hozir olingan yutuq kodlari. Sinovdan OLDIN chaqiriladi, keyin
     * {@link #notifyNewAchievements} bilan solishtiriladi. Hisoblab bo'lmasa — {@code null}
     * (bo'sh to'plam emas: aks holda hamma yutuq «yangi» ko'rinardi) va solishtirish o'tkaziladi.
     */
    public Set<String> earnedAchievements(LearnerProfile p) {
        try {
            return allAchievements(p).stream()
                    .filter(AchievementService.Achievement::earned)
                    .map(AchievementService.Achievement::code)
                    .collect(Collectors.toCollection(HashSet::new));
        } catch (RuntimeException e) {
            log.warn("Yutuqlarni hisoblab bo'lmadi (profil {}): {}", p.getId(), e.toString());
            return null;
        }
    }

    /**
     * Sinovdan keyin yangi olingan yutuqlar uchun bildirishnoma. {@code before == null} yoki
     * hisobsiz (mehmon) profil — o'tkaziladi: mehmon qo'ng'iroqchani ko'rmaydi.
     */
    public void notifyNewAchievements(LearnerProfile p, Set<String> before) {
        if (before == null || p.getUserId() == null) return;
        try {
            for (var a : allAchievements(p)) {
                if (a.earned() && !before.contains(a.code())) {
                    notifyPupil(p.getId(), Notification.ACHIEVEMENT,
                            NotificationMessages.achievement(a.titleUz(), a.titleRu()));
                }
            }
        } catch (RuntimeException e) {
            log.warn("Yutuq bildirishnomasini yozib bo'lmadi (profil {}): {}", p.getId(), e.toString());
        }
    }

    private List<AchievementService.Achievement> allAchievements(LearnerProfile p) {
        var results = quizResults.findByProfileIdOrderByCreatedAtDesc(p.getId());
        var talks = conversations.findByClientId(p.getClientId());
        return achievements.compute(achievements.inputsFor(p, results, talks));
    }
}
