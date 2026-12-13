package uz.tiriktarix.pair;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.profile.ActivityDay;
import uz.tiriktarix.profile.ActivityDayRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.Levels;

/**
 * «Juft seriya» (B89): sinfdosh bilan umumiy seriya.
 *
 * <p>QOIDALAR.
 * <ul>
 *   <li>Juftlik faqat bitta sinf ichida; nomzodlar — shu sinfning ro'yxatdan o'tgan, hali
 *       juftsiz o'quvchilari (begonalarni qidirish yo'q). O'qituvchi/admin qatnashmaydi.</li>
 *   <li>Bolada bir vaqtda bitta faol juftlik va bitta chiquvchi taklif. Bu sinf qatorini
 *       qulflash ({@link ClassroomRepository#lockById}) bilan kafolatlanadi — juftlik faqat
 *       sinf ichida bo'lgani uchun bitta qulf yetarli.</li>
 *   <li>Umumiy olov saqlanmaydi: har o'qishda {@code learner_activity_days} dan hisoblanadi
 *       ({@link PairStreakMath}). Shaxsiy qalqon (B05) yopgan kun ham u yerda bor — demak
 *       bolaning qalqoni umumiy seriyani ham saqlaydi.</li>
 *   <li>Bosim yo'q: rad etish xabarsiz va 7 kunlik kutish bilan; «Turtki» kuniga bir marta va
 *       faqat sherik bugun hali shug'ullanmagan bo'lsa; uzish ham xabarsiz.</li>
 *   <li>Biri sinfdan chiqsa yoki o'qituvchi o'chirsa — juftlik keyingi o'qishda yopiladi.</li>
 *   <li>Haqiqiy ism-familiya berilmaydi — faqat taxallus (sinf reytingidagi kabi).</li>
 * </ul>
 */
@Service
public class PairStreakService {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** Rad etilgandan keyin shu adresatni qayta taklif qilish uchun kutish (kun). */
    static final int DECLINE_COOLDOWN_DAYS = 7;
    /** Kiruvchi takliflar ro'yxati: ko'pi bilan. */
    static final int MAX_INCOMING = 10;
    /** Nomzodlar ro'yxati: ko'pi bilan. */
    static final int MAX_CANDIDATES = 60;

    public static final String NO_CLASS = "NO_CLASS";
    public static final String NONE = "NONE";
    public static final String ACTIVE = "ACTIVE";

    public record Partner(Long profileId, String displayName, String rankEmoji) {
    }

    public record Invite(Long id, Long profileId, String displayName, String rankEmoji, OffsetDateTime createdAt) {
    }

    public record Candidate(Long profileId, String displayName, String rankEmoji) {
    }

    /**
     * Kartaning to'liq holati. {@code status}: NO_CLASS — sinfda emas, NONE — juft yo'q
     * (takliflar/nomzodlar), ACTIVE — juftlik bor (olov va «Turtki»).
     */
    public record PairState(String status, Long pairId, Partner partner, int streakDays, int bestDays,
                            boolean atRisk, boolean meToday, boolean partnerToday, boolean canNudge,
                            boolean nudgedToday, LocalDate since, List<Boolean> week, Invite outgoing,
                            List<Invite> incoming, List<Candidate> candidates) {

        public static PairState noClass() {
            return new PairState(NO_CLASS, null, null, 0, 0, false, false, false, false, false, null,
                    List.of(), null, List.of(), List.of());
        }
    }

    /** Faol juftlik va (tekshirilgan) sherik profili. */
    private record Active(PairStreak pair, LearnerProfile partner) {
    }

    private final PairStreakRepository pairs;
    private final LearnerProfileRepository profiles;
    private final ActivityDayRepository activityDays;
    private final ClassroomRepository classrooms;
    private final NotificationService notifications;
    private final Clock clock;

    @Autowired
    public PairStreakService(PairStreakRepository pairs, LearnerProfileRepository profiles,
                             ActivityDayRepository activityDays, ClassroomRepository classrooms,
                             NotificationService notifications) {
        this(pairs, profiles, activityDays, classrooms, notifications, Clock.system(TASHKENT));
    }

    PairStreakService(PairStreakRepository pairs, LearnerProfileRepository profiles,
                      ActivityDayRepository activityDays, ClassroomRepository classrooms,
                      NotificationService notifications, Clock clock) {
        this.pairs = pairs;
        this.profiles = profiles;
        this.activityDays = activityDays;
        this.classrooms = classrooms;
        this.notifications = notifications;
        this.clock = clock;
    }

    // ============================== Ochiq amallar ==============================

    @Transactional
    public PairState state(AuthPrincipal principal) {
        return stateOf(me(principal));
    }

    @Transactional
    public PairState invite(AuthPrincipal principal, Long targetProfileId) {
        LearnerProfile me = me(principal);
        Long classroomId = me.getClassroomId();
        if (classroomId == null) {
            throw error(HttpStatus.BAD_REQUEST, "Avval sinfga qo'shil");
        }
        classrooms.lockById(classroomId);
        if (Objects.equals(targetProfileId, me.getId())) {
            throw error(HttpStatus.BAD_REQUEST, "O'zingni taklif qilib bo'lmaydi");
        }
        LearnerProfile target = targetProfileId == null ? null : profiles.findById(targetProfileId).orElse(null);
        if (target == null || !classroomId.equals(target.getClassroomId()) || target.getUserId() == null
                || isStaff(target.getId())) {
            throw error(HttpStatus.NOT_FOUND, "Bu sinfda bunday o'quvchi yo'q");
        }
        if (activePair(me) != null) {
            throw error(HttpStatus.CONFLICT, "Sening jufting bor — avval uni uz");
        }
        if (activePair(target) != null) {
            throw error(HttpStatus.CONFLICT, "Bu sinfdoshning jufti bor");
        }
        // Uchrashuvchi taklif: sinfdosh meni allaqachon chaqirgan — darhol juftlik
        Optional<PairStreak> counter = pairs.findFirstByInviterProfileIdAndInviteeProfileIdAndStatus(
                target.getId(), me.getId(), PairStreak.PENDING);
        if (counter.isPresent()) {
            acceptRow(counter.get(), me, target);
            return stateOf(me);
        }
        if (outgoingOf(me) != null) {
            throw error(HttpStatus.CONFLICT, "Avvalgi taklifni bekor qil");
        }
        OffsetDateTime now = now();
        if (pairs.existsByInviterProfileIdAndInviteeProfileIdAndStatusAndRespondedAtAfter(
                me.getId(), target.getId(), PairStreak.DECLINED, now.minusDays(DECLINE_COOLDOWN_DAYS))) {
            throw error(HttpStatus.TOO_MANY_REQUESTS, "Bu sinfdosh yaqinda rad etdi — keyinroq urinib ko'r");
        }
        // «Taklif → bekor → taklif» aylanmasi sinfdoshni qo'ng'iroqcha bilan bezovta qilmasin:
        // shu kishiga oxirgi sutkada bekor qilingan taklif bo'lsa — taklif turadi, xabar ketmaydi
        boolean recentlyCancelled = pairs.existsByInviterProfileIdAndInviteeProfileIdAndStatusAndRespondedAtAfter(
                me.getId(), target.getId(), PairStreak.CANCELLED, now.minusDays(1));
        pairs.save(new PairStreak(classroomId, me.getId(), target.getId()));
        if (!recentlyCancelled) {
            notifications.notifyPupil(target.getId(), Notification.PAIR_INVITE,
                    NotificationMessages.pairInvite(name(me)));
        }
        return stateOf(me);
    }

    /** 409 «Taklif eskirgan» da bekor qilish saqlanib qolsin — xato tranzaksiyani qaytarmaydi. */
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public PairState accept(AuthPrincipal principal, Long pairId) {
        LearnerProfile me = me(principal);
        if (me.getClassroomId() != null) {
            classrooms.lockById(me.getClassroomId());
        }
        PairStreak pair = pendingRow(pairId);
        if (!Objects.equals(pair.getInviteeProfileId(), me.getId())) {
            throw error(HttpStatus.NOT_FOUND, "Taklif topilmadi");
        }
        LearnerProfile inviter = profiles.findById(pair.getInviterProfileId()).orElse(null);
        if (inviter == null || !Objects.equals(pair.getClassroomId(), me.getClassroomId())
                || !Objects.equals(pair.getClassroomId(), inviter.getClassroomId())) {
            pair.cancel(now());
            pairs.save(pair);
            throw error(HttpStatus.CONFLICT, "Taklif eskirgan");
        }
        if (activePair(me) != null) {
            throw error(HttpStatus.CONFLICT, "Sening jufting bor — avval uni uz");
        }
        if (activePair(inviter) != null) {
            throw error(HttpStatus.CONFLICT, "Bu sinfdoshning jufti bor");
        }
        acceptRow(pair, me, inviter);
        return stateOf(me);
    }

    @Transactional
    public PairState decline(AuthPrincipal principal, Long pairId) {
        LearnerProfile me = me(principal);
        lockClass(me);
        PairStreak pair = pendingRow(pairId);
        if (!Objects.equals(pair.getInviteeProfileId(), me.getId())) {
            throw error(HttpStatus.NOT_FOUND, "Taklif topilmadi");
        }
        // Yumshoq: taklif qiluvchiga xabar ketmaydi
        pair.decline(now());
        pairs.save(pair);
        return stateOf(me);
    }

    @Transactional
    public PairState cancel(AuthPrincipal principal, Long pairId) {
        LearnerProfile me = me(principal);
        lockClass(me);
        PairStreak pair = pendingRow(pairId);
        if (!Objects.equals(pair.getInviterProfileId(), me.getId())) {
            throw error(HttpStatus.NOT_FOUND, "Taklif topilmadi");
        }
        pair.cancel(now());
        pairs.save(pair);
        return stateOf(me);
    }

    @Transactional
    public PairState nudge(AuthPrincipal principal) {
        LearnerProfile me = me(principal);
        lockClass(me);
        Active active = activePair(me);
        if (active == null) {
            throw error(HttpStatus.NOT_FOUND, "Jufting yo'q");
        }
        LocalDate today = today();
        if (activeToday(active.partner())) {
            throw error(HttpStatus.CONFLICT, "Do'sting bugun allaqachon shug'ullandi");
        }
        PairStreak pair = active.pair();
        if (today.equals(pair.nudgedOnBy(me.getId()))) {
            throw error(HttpStatus.TOO_MANY_REQUESTS, "Bugun turtki yuborilgan — ertaga yana");
        }
        int current = streakOf(me, active).current();
        pair.markNudged(me.getId(), today);
        pairs.save(pair);
        notifications.notifyPupil(active.partner().getId(), Notification.PAIR_NUDGE,
                NotificationMessages.pairNudge(name(me), current));
        return stateOf(me);
    }

    @Transactional
    public PairState end(AuthPrincipal principal) {
        LearnerProfile me = me(principal);
        lockClass(me);
        Active active = activePair(me);
        if (active == null) {
            throw error(HttpStatus.NOT_FOUND, "Jufting yo'q");
        }
        // Sherikka «seni tashlab ketishdi» xabari ataylab yuborilmaydi
        active.pair().end(me.getId(), now());
        pairs.save(active.pair());
        return stateOf(me);
    }

    /**
     * Sinf qatorini qulflash (accept bilan bir xil): bekor qilish/rad etish/turtki/uzish parallel
     * qabul qilish bilan aralashib ketmasin — oxirgi yozuv g'olib bo'lib, bekor qilingan taklif
     * «tirilmasin» va turtki ikki marta ketmasin.
     */
    private void lockClass(LearnerProfile me) {
        if (me.getClassroomId() != null) {
            classrooms.lockById(me.getClassroomId());
        }
    }

    // ============================== Holat ==============================

    private PairState stateOf(LearnerProfile me) {
        // Sinfdan chiqqan bolaning eski juftliklari ham shu yerda yopiladi
        Active active = activePair(me);
        if (me.getClassroomId() == null) {
            outgoingOf(me);
            incomingOf(me);
            return PairState.noClass();
        }
        if (active != null) {
            LocalDate today = today();
            PairStreak pair = active.pair();
            LearnerProfile partner = active.partner();
            PairStreakMath.Result r = streakOf(me, active);
            boolean meToday = activeToday(me);
            boolean partnerToday = activeToday(partner);
            boolean nudgedToday = today.equals(pair.nudgedOnBy(me.getId()));
            return new PairState(ACTIVE, pair.getId(),
                    new Partner(partner.getId(), name(partner), rankEmoji(partner)),
                    r.current(), r.best(), r.atRisk(), meToday, partnerToday,
                    !partnerToday && !nudgedToday, nudgedToday, pair.getAcceptedOn(), r.week(),
                    null, List.of(), List.of());
        }
        Invite outgoing = outgoingOf(me);
        List<Invite> incoming = incomingOf(me);
        List<Candidate> candidates = outgoing == null ? candidatesOf(me) : List.of();
        return new PairState(NONE, null, null, 0, 0, false, false, false, false, false, null,
                List.of(), outgoing, incoming, candidates);
    }

    private PairStreakMath.Result streakOf(LearnerProfile me, Active active) {
        LocalDate today = today();
        LocalDate since = active.pair().getAcceptedOn();
        LocalDate floor = today.minusDays(PairStreakMath.LOOKBACK_DAYS);
        LocalDate from = since == null || since.isBefore(floor) ? floor : since;
        return PairStreakMath.compute(daysOf(me, from), daysOf(active.partner(), from), since, today);
    }

    private List<Candidate> candidatesOf(LearnerProfile me) {
        Long classroomId = me.getClassroomId();
        Set<Long> staff = new HashSet<>(profiles.staffProfileIds());
        Set<Long> busy = new HashSet<>();
        for (PairStreak p : pairs.findByClassroomIdAndStatus(classroomId, PairStreak.ACTIVE)) {
            busy.add(p.getInviterProfileId());
            busy.add(p.getInviteeProfileId());
        }
        Comparator<Candidate> byName = Comparator.comparing(Candidate::displayName,
                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER));
        return profiles.findByClassroomIdOrderByXpDesc(classroomId).stream()
                .filter(p -> !p.getId().equals(me.getId()))
                .filter(p -> p.getUserId() != null)
                .filter(p -> !staff.contains(p.getId()))
                .filter(p -> !busy.contains(p.getId()))
                .map(p -> new Candidate(p.getId(), name(p), rankEmoji(p)))
                .sorted(byName.thenComparing(Candidate::profileId))
                .limit(MAX_CANDIDATES)
                .toList();
    }

    // ============================== Yordamchilar ==============================

    private LearnerProfile me(AuthPrincipal principal) {
        if (principal == null) {
            throw error(HttpStatus.UNAUTHORIZED, "Avval hisobingga kir");
        }
        if (principal.isTeacher()) {
            throw error(HttpStatus.FORBIDDEN, "O'qituvchi hisobi juft seriyada qatnashmaydi");
        }
        return profiles.findByClientId(principal.clientId())
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Profil topilmadi"));
    }

    /**
     * Faol juftlik (sherik bilan). Biri sinfdan chiqqan yoki o'chirilgan bo'lsa — qator shu
     * yerda yopiladi (ko'rganda yopish) va keyingisi tekshiriladi.
     */
    private Active activePair(LearnerProfile me) {
        Active found = null;
        for (PairStreak pair : pairs.findInvolving(me.getId(), PairStreak.ACTIVE)) {
            LearnerProfile partner = profiles.findById(pair.partnerOf(me.getId())).orElse(null);
            boolean valid = partner != null
                    && Objects.equals(me.getClassroomId(), pair.getClassroomId())
                    && Objects.equals(partner.getClassroomId(), pair.getClassroomId());
            if (!valid) {
                pair.end(null, now());
                pairs.save(pair);
            } else if (found == null) {
                found = new Active(pair, partner);
            }
        }
        return found;
    }

    /** Chiquvchi taklif; adresat sinfdan ketgan bo'lsa — taklif bekor qilinadi. */
    private Invite outgoingOf(LearnerProfile me) {
        PairStreak row = pairs.findFirstByInviterProfileIdAndStatus(me.getId(), PairStreak.PENDING).orElse(null);
        if (row == null) return null;
        LearnerProfile other = validOther(me, row, row.getInviteeProfileId());
        return other == null ? null : inviteOf(row, other);
    }

    /** Kiruvchi takliflar (eng yangisi birinchi, ko'pi bilan 10). */
    private List<Invite> incomingOf(LearnerProfile me) {
        List<Invite> out = new ArrayList<>();
        for (PairStreak row : pairs.findByInviteeProfileIdAndStatusOrderByCreatedAtDesc(me.getId(), PairStreak.PENDING)) {
            LearnerProfile other = validOther(me, row, row.getInviterProfileId());
            if (other != null && out.size() < MAX_INCOMING) {
                out.add(inviteOf(row, other));
            }
        }
        return List.copyOf(out);
    }

    /** Taklifning ikkinchi tomoni; kimdir sinfdan chiqqan bo'lsa — taklif bekor va null. */
    private LearnerProfile validOther(LearnerProfile me, PairStreak row, Long otherId) {
        LearnerProfile other = profiles.findById(otherId).orElse(null);
        boolean valid = other != null
                && Objects.equals(me.getClassroomId(), row.getClassroomId())
                && Objects.equals(other.getClassroomId(), row.getClassroomId());
        if (!valid) {
            row.cancel(now());
            pairs.save(row);
            return null;
        }
        return other;
    }

    private static Invite inviteOf(PairStreak row, LearnerProfile other) {
        return new Invite(row.getId(), other.getId(), name(other), rankEmoji(other), row.getCreatedAt());
    }

    /** Taklifni qabul qilish: juftlik faol, ikkalasining boshqa takliflari bekor, taklif qiluvchiga xabar. */
    private void acceptRow(PairStreak pair, LearnerProfile acceptor, LearnerProfile inviter) {
        OffsetDateTime now = now();
        pair.accept(today(), now);
        pairs.save(pair);
        // Bir sessiyada bir qator — bitta obyekt: takrorni obyekt bo'yicha tashlaymiz
        Set<PairStreak> done = new HashSet<>();
        done.add(pair);
        for (Long id : List.of(acceptor.getId(), inviter.getId())) {
            for (PairStreak other : pairs.findInvolving(id, PairStreak.PENDING)) {
                boolean same = pair.getId() != null && pair.getId().equals(other.getId());
                if (same || !done.add(other)) continue;
                other.cancel(now);
                pairs.save(other);
            }
        }
        notifications.notifyPupil(inviter.getId(), Notification.PAIR_ACCEPTED,
                NotificationMessages.pairAccepted(name(acceptor)));
    }

    private PairStreak pendingRow(Long pairId) {
        return (pairId == null ? Optional.<PairStreak>empty() : pairs.findById(pairId))
                .filter(p -> PairStreak.PENDING.equals(p.getStatus()))
                .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Taklif topilmadi"));
    }

    private boolean isStaff(Long profileId) {
        return profiles.staffProfileIds().contains(profileId);
    }

    private boolean activeToday(LearnerProfile p) {
        LocalDate today = today();
        return today.equals(p.getLastActiveDate()) || activityDays.existsByProfileIdAndDay(p.getId(), today);
    }

    /** {@code from} dan (shu kun ham) bugungacha faol kunlar; bugun {@code lastActiveDate} dan ham olinadi. */
    private Set<LocalDate> daysOf(LearnerProfile p, LocalDate from) {
        Set<LocalDate> days = new HashSet<>();
        for (ActivityDay d : activityDays.findByProfileIdAndDayAfterOrderByDay(p.getId(), from.minusDays(1))) {
            days.add(d.getDay());
        }
        if (p.getLastActiveDate() != null) {
            days.add(p.getLastActiveDate());
        }
        return days;
    }

    /** Taxallus (bo'sh bo'lsa null — mijoz «Sinfdosh» deb yozadi). Haqiqiy ism berilmaydi. */
    private static String name(LearnerProfile p) {
        String n = p.getDisplayName();
        return n == null || n.isBlank() ? null : n.trim();
    }

    private static String rankEmoji(LearnerProfile p) {
        return Levels.of(p.getXp()).rankEmoji();
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }

    private static ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
