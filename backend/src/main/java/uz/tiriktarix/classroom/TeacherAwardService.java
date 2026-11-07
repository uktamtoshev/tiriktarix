package uz.tiriktarix.classroom;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.auth.AuthService;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages.Message;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/**
 * O'qituvchi maqtovi (B30): sinf yoki bitta bolaga bir bosishda stiker va XP.
 *
 * <p>QOIDALAR.
 * <ul>
 *   <li>Faqat o'z sinfi ({@link ClassroomService#ownedClassroom}); begona sinf yoki
 *       begona sinfning o'quvchisi — 404.</li>
 *   <li>Kuniga bitta o'qituvchidan bitta stiker (Toshkent kuni): ikkinchisi tashlab
 *       ketiladi va javobda {@code skippedProfileIds} da qaytadi. Cheklov bazada emas,
 *       shu yerda — ifodali indeks IMMUTABLE emas.</li>
 *   <li>XP darhol qo'shiladi, lekin to'g'ridan-to'g'ri: {@code recordActivity} seriyani ham
 *       «bugun faol» deb hisoblardi, o'qituvchi esa bolaning seriyasini saqlab qola olmasin.
 *       Bu XP {@code quiz_results} ga tushmaydi, shuning uchun haftalik/oylik reytingda
 *       ko'rinmaydi (filmlar XP si kabi).</li>
 *   <li>Bola faqat ikkita narsani qila oladi: xatni ochish va «Rahmat» deyish.
 *       Javob matni yo'q — chat yo'q.</li>
 * </ul>
 */
@Service
public class TeacherAwardService {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** Qo'shimcha matn uzunligi (belgi); bazadagi CHECK bilan bir xil. */
    public static final int MAX_TEXT = 300;

    /** Sinf maqtovlari ro'yxati davri (kun): ko'pi bilan. */
    static final int MAX_DAYS = 90;
    static final int DEFAULT_DAYS = 7;

    /** {@code profileIds} null — butun sinfga; bo'sh ro'yxat — 400 (tasodifan hammaga ketmasin). */
    public record AwardRequest(List<Long> profileIds, String skillCode, String text) {
    }

    public record AwardResult(int awarded, int skipped, List<Long> skippedProfileIds) {
    }

    /** Bolaning ko'rinishi: o'qituvchining faqat ismi beriladi (kirish taxallusi emas). */
    public record AwardView(Long id, String skillCode, String emoji, String titleUz, String titleRu, int xp,
                            String text, OffsetDateTime createdAt, boolean seen, boolean thanked,
                            String teacherName) {
    }

    /** O'qituvchining ko'rinishi: qaysi bolaga ketgani va «Rahmat» aytilganmi. */
    public record ClassAwardView(Long id, Long profileId, String skillCode, String emoji, String titleUz,
                                 String titleRu, int xp, String text, OffsetDateTime createdAt,
                                 boolean seen, boolean thanked) {
    }

    private final ClassroomService classrooms;
    private final LearnerProfileRepository profiles;
    private final TeacherAwardRepository awards;
    private final AuthService auth;
    /** Qo'ng'iroqcha (B29); null bo'lsa (sinovlar) bildirishnoma yozilmaydi. */
    private final NotificationService notifications;
    private final Clock clock;

    @Autowired
    public TeacherAwardService(ClassroomService classrooms, LearnerProfileRepository profiles,
                               TeacherAwardRepository awards, AuthService auth,
                               NotificationService notifications) {
        this(classrooms, profiles, awards, auth, notifications, Clock.system(TASHKENT));
    }

    TeacherAwardService(ClassroomService classrooms, LearnerProfileRepository profiles,
                        TeacherAwardRepository awards, AuthService auth,
                        NotificationService notifications, Clock clock) {
        this.classrooms = classrooms;
        this.profiles = profiles;
        this.awards = awards;
        this.auth = auth;
        this.notifications = notifications;
        this.clock = clock;
    }

    // ============================== O'qituvchi ==============================

    @Transactional
    public AwardResult award(AuthPrincipal teacher, Long classroomId, AwardRequest r) {
        Classroom classroom = classrooms.ownedClassroom(teacher, classroomId);
        if (r == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maqtov turi ko'rsatilmagan");
        }
        // Kunlik cheklov tekshiruvi va yozuv atomar bo'lsin: ikki parallel so'rov ikki marta XP bermasin
        classrooms.lockForUpdate(classroom.getId());
        AwardSkill skill = AwardSkill.parse(r.skillCode());
        String text = cleanText(r.text());
        List<LearnerProfile> targets = targetsOf(classroom, r.profileIds());

        OffsetDateTime now = OffsetDateTime.now(clock);
        OffsetDateTime dayStart = now.atZoneSameInstant(TASHKENT).toLocalDate()
                .atStartOfDay(TASHKENT).toOffsetDateTime();

        int awarded = 0;
        List<Long> skipped = new ArrayList<>();
        for (LearnerProfile p : targets) {
            if (awards.existsByProfileIdAndTeacherUserIdAndCreatedAtAfter(p.getId(), teacher.userId(), dayStart)) {
                skipped.add(p.getId());
                continue;
            }
            awards.save(new TeacherAward(teacher.userId(), p.getId(), classroom.getId(), skill, text, now));
            p.addXp(skill.xp());
            profiles.save(p);
            notify(p, skill);
            awarded++;
        }
        return new AwardResult(awarded, skipped.size(), skipped);
    }

    /** Sinfning so'nggi maqtovlari ({@code days} 1..90, noto'g'ri qiymat — 7). */
    @Transactional(readOnly = true)
    public List<ClassAwardView> recentForClass(AuthPrincipal teacher, Long classroomId, int days) {
        Classroom classroom = classrooms.ownedClassroom(teacher, classroomId);
        int period = days < 1 || days > MAX_DAYS ? DEFAULT_DAYS : days;
        OffsetDateTime since = OffsetDateTime.now(clock).minusDays(period);
        return awards.findByClassroomIdAndCreatedAtAfterOrderByCreatedAtDesc(classroom.getId(), since).stream()
                .map(TeacherAwardService::classView)
                .toList();
    }

    // ================================ Bola ================================

    /** Ochilmagan xatlar soni — profil javobida (sarlavhadagi konvert). */
    @Transactional(readOnly = true)
    public long unseenCount(LearnerProfile p) {
        return p == null || p.getId() == null ? 0 : awards.countByProfileIdAndSeenAtIsNull(p.getId());
    }

    /** Hamma maqtovlar; ochilmaganlari birinchi, qolgani yangisidan eskisiga. Profil yo'q bo'lsa — bo'sh. */
    @Transactional(readOnly = true)
    public List<AwardView> forPupil(String clientId) {
        LearnerProfile p = profiles.findByClientId(clientId).orElse(null);
        if (p == null) {
            return List.of();
        }
        Map<Long, String> names = new HashMap<>();
        List<AwardView> views = new ArrayList<>();
        for (TeacherAward a : awards.findByProfileIdOrderByCreatedAtDesc(p.getId())) {
            views.add(view(a, nameOf(a.getTeacherUserId(), names)));
        }
        // Barqaror saralash: ochilmaganlar oldinga, ichida sana tartibi saqlanadi
        views.sort(Comparator.comparing(AwardView::seen));
        return views;
    }

    /** Xat ochildi. Takroriy ochish ochilgan vaqtni o'zgartirmaydi. */
    @Transactional
    public AwardView markSeen(String clientId, Long id) {
        TeacherAward a = ownAward(clientId, id);
        a.markSeen(OffsetDateTime.now(clock));
        awards.save(a);
        return view(a, auth.teacherFirstNameOf(a.getTeacherUserId()));
    }

    /** «Rahmat»: bir marta; takroriy bosish hech narsani o'zgartirmaydi. */
    @Transactional
    public AwardView thank(String clientId, Long id) {
        TeacherAward a = ownAward(clientId, id);
        a.markThanked(OffsetDateTime.now(clock));
        awards.save(a);
        return view(a, auth.teacherFirstNameOf(a.getTeacherUserId()));
    }

    // ============================== Yordamchilar ==============================

    private TeacherAward ownAward(String clientId, Long id) {
        LearnerProfile p = profiles.findByClientId(clientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
        return awards.findByIdAndProfileId(id, p.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maqtov topilmadi"));
    }

    /** Matn: bo'sh bo'lsa null, uzun bo'lsa 400. */
    static String cleanText(String raw) {
        String text = raw == null ? "" : raw.trim();
        if (text.length() > MAX_TEXT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matn " + MAX_TEXT + " belgidan oshmasin");
        }
        return text.isEmpty() ? null : text;
    }

    /**
     * Kimlarga: null — butun sinf, bo'sh ro'yxat — 400; aks holda faqat shu sinfdagilar, tartib
     * so'rovdagidek, takrorlar tashlanadi. Sinfda bo'lmagan bola — 404 (begona sinf bolasi
     * bor-yo'qligi oshkor bo'lmaydi).
     */
    private List<LearnerProfile> targetsOf(Classroom classroom, List<Long> ids) {
        List<LearnerProfile> pupils = profiles.findByClassroomIdOrderByXpDesc(classroom.getId());
        if (ids == null) {
            return pupils;
        }
        if (ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O'quvchilarni tanlang");
        }
        Map<Long, LearnerProfile> byId = new LinkedHashMap<>();
        pupils.forEach(p -> byId.put(p.getId(), p));
        Set<Long> unique = new LinkedHashSet<>(ids);
        List<LearnerProfile> out = new ArrayList<>();
        for (Long id : unique) {
            LearnerProfile p = id == null ? null : byId.get(id);
            if (p == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu sinfda bunday o'quvchi yo'q");
            }
            out.add(p);
        }
        return out;
    }

    /** Qo'ng'iroqchaga yozuv: havola xatlar bo'limiga olib boradi. */
    private void notify(LearnerProfile p, AwardSkill skill) {
        if (notifications == null) {
            return;
        }
        notifications.notifyPupil(p.getId(), Notification.PRAISE, Message.of(
                "Ustozdan xat: " + skill.titleUz() + " " + skill.emoji(),
                "Письмо от учителя: " + skill.titleRu() + " " + skill.emoji(),
                "/profil#maqtovlar"));
    }

    private String nameOf(Long teacherUserId, Map<Long, String> cache) {
        if (teacherUserId == null) {
            return null;
        }
        return cache.computeIfAbsent(teacherUserId, auth::teacherFirstNameOf);
    }

    static AwardView view(TeacherAward a, String teacherName) {
        AwardSkill s = AwardSkill.orNull(a.getSkillCode());
        return new AwardView(a.getId(), a.getSkillCode(), s == null ? "🌟" : s.emoji(),
                s == null ? a.getSkillCode() : s.titleUz(), s == null ? null : s.titleRu(),
                a.getXp(), a.getTextUz(), a.getCreatedAt(), a.getSeenAt() != null, a.getThankedAt() != null,
                teacherName);
    }

    static ClassAwardView classView(TeacherAward a) {
        AwardSkill s = AwardSkill.orNull(a.getSkillCode());
        return new ClassAwardView(a.getId(), a.getProfileId(), a.getSkillCode(), s == null ? "🌟" : s.emoji(),
                s == null ? a.getSkillCode() : s.titleUz(), s == null ? null : s.titleRu(),
                a.getXp(), a.getTextUz(), a.getCreatedAt(), a.getSeenAt() != null, a.getThankedAt() != null);
    }
}
