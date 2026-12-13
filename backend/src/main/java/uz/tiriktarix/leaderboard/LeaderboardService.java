package uz.tiriktarix.leaderboard;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.avatar.AvatarService.AvatarLook;
import uz.tiriktarix.classroom.Classroom;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.Levels;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Reyting jadvali — ochiq (admin panelidagi ro'yxatdan farqli).
 *
 * XP HISOBIGA TEGILMAYDI. Bu yerda faqat o'qish bor: mavjud
 * `learner_profiles.xp` va `quiz_results.xp_earned` qiymatlari saraladi.
 *
 * DAVR KESIMI. «Butun davr» — profildagi jami XP. «Oy» va «hafta» — shu
 * oraliqda yig'ilgan XP, chunki profilda tarix saqlanmaydi va yagona manba
 * `quiz_results`. Shu bois haftalik jadvalda faqat sinovlardan olingan XP
 * ko'rinadi; boshqa yo'l bilan berilgan XP unda hisobga olinmaydi.
 */
@Service
public class LeaderboardService {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** Sahifa hajmi cheklanadi — mijoz katta son so'rab serverni bo'g'masin. */
    private static final int MAX_SIZE = 100;

    public enum Period { ALL, MONTH, WEEK }

    /**
     * Jadvaldagi bir qator. `xp` — tanlangan davr uchun qiymat. `rankRu` — ruscha unvon (V334).
     * `avatar` — faqat sinf sahifasida (podium va «men» qatori) to'ldiriladi, umumiy jadvalda {@code null}.
     */
    public record RowDto(int rank, String clientId, String displayName, String rankEmoji,
                         String rankUz, String rankRu, int level, int xp, int streakDays, boolean me,
                         AvatarLook avatar) {
    }

    /**
     * «Sinfim» reytingi (B25).
     *
     * @param rows   butun sinf (0 XP lilar ham), tanlangan davr bo'yicha tartiblangan
     * @param podium haftalik uchlik — {@code period} dan qat'i nazar, faqat XP olganlar
     * @param me     joriy o'quvchi — 0 XP bo'lsa ham bor
     */
    public record ClassPageDto(Period period, Long classroomId, String classroomName, int classSize,
                               int classRank, List<RowDto> rows, List<RowDto> podium, RowDto me) {
    }

    /** Podiumda nechta o'rin bor. */
    private static final int PODIUM_SIZE = 3;

    /**
     * @param me joriy o'yinchi qatori — u sahifaga tushmasa ham qaytariladi,
     *           shunda mijoz uni pastda mahkamlab ko'rsata oladi. XP yig'magan
     *           bo'lsa — {@code null}.
     */
    public record PageDto(Period period, List<RowDto> rows, int page, int size,
                          long total, boolean hasMore, RowDto me) {
    }

    private final LearnerProfileRepository profileRepository;
    private final QuizResultRepository quizResultRepository;
    private final AvatarService avatars;
    private final ClassroomRepository classrooms;

    public LeaderboardService(LearnerProfileRepository profileRepository,
                              QuizResultRepository quizResultRepository,
                              AvatarService avatars,
                              ClassroomRepository classrooms) {
        this.profileRepository = profileRepository;
        this.quizResultRepository = quizResultRepository;
        this.avatars = avatars;
        this.classrooms = classrooms;
    }

    @Transactional(readOnly = true)
    public PageDto page(Period period, int page, int size, String clientId) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(MAX_SIZE, Math.max(1, size));
        return period == Period.ALL
                ? allTime(safePage, safeSize, clientId)
                : withinPeriod(period, safePage, safeSize, clientId);
    }

    // ============================== Butun davr ==============================

    private PageDto allTime(int page, int size, String clientId) {
        Page<LearnerProfile> found = profileRepository.ranking(PageRequest.of(page, size));
        List<RowDto> rows = new ArrayList<>();
        int offset = page * size;
        for (int i = 0; i < found.getContent().size(); i++) {
            LearnerProfile p = found.getContent().get(i);
            rows.add(row(offset + i + 1, p, p.getXp(), clientId));
        }
        return new PageDto(Period.ALL, rows, page, size, found.getTotalElements(),
                found.hasNext(), meRowAllTime(clientId, rows));
    }

    /** Joriy o'yinchi qatori: sahifada bo'lsa qaytadan hisoblanmaydi. */
    private RowDto meRowAllTime(String clientId, List<RowDto> rows) {
        if (clientId == null || clientId.isBlank()) {
            return null;
        }
        if (rows.stream().anyMatch(RowDto::me)) {
            return null;
        }
        Optional<LearnerProfile> mine = profileRepository.findByClientId(clientId);
        // O'qituvchi hisoblari (V347) ochiq reytingda qatnashmaydi — «men» qatori ham yo'q
        if (mine.isEmpty() || mine.get().getXp() <= 0 || mine.get().isExcludedFromRanking()) {
            return null;
        }
        LearnerProfile p = mine.get();
        int rank = (int) profileRepository.aheadOf(p.getXp(), p.getId()) + 1;
        return row(rank, p, p.getXp(), clientId);
    }

    // ============================== Hafta / oy ==============================

    /**
     * Davr kesimi butun ro'yxatni yig'ib, so'ng bo'lakka ajratadi.
     *
     * NEGA SHUNDAY. Bu yerda saralash `quiz_results` agregatidan chiqadi va uni
     * profillar jadvali bilan bitta sahifalanadigan so'rovga birlashtirib
     * bo'lmaydi. Maktab miqyosidagi ma'lumot hajmida bu arzon; hajm o'sganda
     * bu yerni materiallashtirilgan ko'rinishga (yoki keshga) ko'chirish kerak.
     */
    private PageDto withinPeriod(Period period, int page, int size, String clientId) {
        // profileId → davr ichida yig'ilgan XP, kamayish tartibida (o'qituvchi/admin profillarisiz)
        Map<Long, Integer> gained = periodXp(period);
        Set<Long> staff = new HashSet<>(profileRepository.staffProfileIds());
        gained.keySet().removeAll(staff);
        if (gained.isEmpty()) {
            return new PageDto(period, List.of(), page, size, 0, false, null);
        }

        List<Long> ordered = new ArrayList<>(gained.keySet());
        Map<Long, LearnerProfile> profiles = new LinkedHashMap<>();
        profileRepository.findAllById(ordered).forEach(p -> profiles.put(p.getId(), p));

        // Reytingdan chiqarilgan profillar (o'qituvchi arizachilari, V347) jadvalga kirmaydi;
        // o'rin ular o'tkazib yuborilgach hisoblanadi — raqamlarda «teshik» qolmasin.
        List<RowDto> all = new ArrayList<>();
        for (Long id : ordered) {
            LearnerProfile p = profiles.get(id);
            if (p != null && !p.isExcludedFromRanking()) {
                all.add(row(all.size() + 1, p, gained.get(p.getId()), clientId));
            }
        }

        int from = Math.min(page * size, all.size());
        int to = Math.min(from + size, all.size());
        List<RowDto> slice = all.subList(from, to);
        RowDto me = slice.stream().anyMatch(RowDto::me)
                ? null
                : all.stream().filter(RowDto::me).findFirst().orElse(null);
        return new PageDto(period, List.copyOf(slice), page, size, all.size(), to < all.size(), me);
    }

    // ============================== Sinfim (B25) ==============================

    /**
     * O'quvchining sinfi bo'yicha reyting. Profil yo'q yoki sinfda emas —
     * {@code null} (mijoz kodni kiritish formasini ko'rsatadi).
     *
     * Haqiqiy ismlar chiqmaydi: faqat taxallus (`displayName`), xuddi umumiy
     * jadvaldagidek. Avatar faqat podium va «men» qatori uchun olinadi — har
     * bir sinfdoshga alohida so'rov ketmasin.
     */
    @Transactional(readOnly = true)
    public ClassPageDto classPage(Period period, String clientId) {
        if (clientId == null || clientId.isBlank()) {
            return null;
        }
        LearnerProfile mine = profileRepository.findByClientId(clientId).orElse(null);
        if (mine == null || mine.getClassroomId() == null) {
            return null;
        }
        Long classroomId = mine.getClassroomId();

        Set<Long> staff = new HashSet<>(profileRepository.staffProfileIds());
        List<LearnerProfile> classmates = profileRepository.findByClassroomIdOrderByXpDesc(classroomId)
                .stream()
                .filter(p -> !staff.contains(p.getId()) || p.getId().equals(mine.getId()))
                .toList();

        Map<Long, Integer> week = periodXp(Period.WEEK);
        Map<Long, Integer> chosen = period == Period.WEEK ? week : period == Period.MONTH ? periodXp(Period.MONTH) : null;

        List<Scored> ordered = order(classmates, chosen);
        List<RowDto> rows = new ArrayList<>();
        RowDto me = null;
        int classRank = 0;
        for (int i = 0; i < ordered.size(); i++) {
            Scored s = ordered.get(i);
            boolean isMe = s.profile().getId().equals(mine.getId());
            RowDto r = classRow(i + 1, s, clientId, isMe ? avatars.lookOf(clientId) : null);
            rows.add(r);
            if (isMe) {
                me = r;
                classRank = i + 1;
            }
        }

        // Podium har doim haftalik: «Bu hafta kim yaxshi» — davr tanlovidan mustaqil
        List<RowDto> podium = new ArrayList<>();
        for (Scored s : order(classmates, week)) {
            if (podium.size() >= PODIUM_SIZE || s.xp() <= 0) {
                break;
            }
            podium.add(classRow(podium.size() + 1, s, clientId, avatars.lookOf(s.profile().getClientId())));
        }

        String name = classrooms.findById(classroomId).map(Classroom::getNameUz).orElse("");
        return new ClassPageDto(period, classroomId, name, classmates.size(), classRank,
                List.copyOf(rows), List.copyOf(podium), me);
    }

    private record Scored(LearnerProfile profile, int xp) {
    }

    /** Davr XP si kamayish tartibida, teng bo'lsa jami XP, so'ng id. `xpByProfile == null` — jami XP. */
    private static List<Scored> order(List<LearnerProfile> pupils, Map<Long, Integer> xpByProfile) {
        return pupils.stream()
                .map(p -> new Scored(p, xpByProfile == null ? p.getXp() : xpByProfile.getOrDefault(p.getId(), 0)))
                .sorted(Comparator.comparingInt(Scored::xp).reversed()
                        .thenComparing(Comparator.comparingInt((Scored s) -> s.profile().getXp()).reversed())
                        .thenComparing(s -> s.profile().getId()))
                .toList();
    }

    /**
     * Sinf qatori: sinfdoshning clientId si yashiriladi (u boshqa endpointlarda «kalit»
     * bo'lgani uchun) — faqat so'rovchining o'z qatorida qoladi.
     */
    private RowDto classRow(int rank, Scored s, String clientId, AvatarLook avatar) {
        RowDto full = row(rank, s.profile(), s.xp(), clientId, avatar);
        if (full.me()) {
            return full;
        }
        return new RowDto(full.rank(), "", full.displayName(), full.rankEmoji(), full.rankUz(),
                full.rankRu(), full.level(), full.xp(), full.streakDays(), false, full.avatar());
    }

    // ============================== Yordamchilar ==============================

    /** profileId → oxirgi 7 (hafta) yoki 30 (oy) kunda sinovlardan yig'ilgan XP, kamayish tartibida. */
    private Map<Long, Integer> periodXp(Period period) {
        OffsetDateTime since = OffsetDateTime.now(TASHKENT).minusDays(period == Period.WEEK ? 7 : 30);
        Map<Long, Integer> gained = new LinkedHashMap<>();
        for (Object[] pair : quizResultRepository.xpEarnedSince(since)) {
            gained.put((Long) pair[0], ((Number) pair[1]).intValue());
        }
        return gained;
    }

    private RowDto row(int rank, LearnerProfile p, int xp, String clientId) {
        return row(rank, p, xp, clientId, null);
    }

    /**
     * Jadval qatori. Begonaning clientId si hech qachon berilmaydi (umumiy reytingda ham): u
     * profil, sinov va kartalar endpointlarida «kalit» — faqat so'rovchining o'z qatorida qoladi.
     */
    private RowDto row(int rank, LearnerProfile p, int xp, String clientId, AvatarLook avatar) {
        Levels.LevelInfo info = Levels.of(p.getXp());
        boolean me = p.getClientId().equals(clientId);
        return new RowDto(rank, me ? p.getClientId() : "", nameOf(p), info.rankEmoji(), info.rankUz(),
                info.rankRu(), info.level(), xp, p.liveStreak(LocalDate.now(TASHKENT)),
                me, avatar);
    }

    /**
     * Ko'rsatiladigan ism. Ro'yxatdan o'tmagan bola uchun ism yo'q — o'shanda
     * clientId dan barqaror qisqa yorliq yasaladi, shunda u o'zini jadvalda
     * taniy oladi va ayni paytda hech qanday shaxsiy ma'lumot ochilmaydi.
     */
    private static String nameOf(LearnerProfile p) {
        String name = p.getDisplayName();
        if (name != null && !name.isBlank()) {
            return name.trim();
        }
        String id = p.getClientId() == null ? "" : p.getClientId().replaceAll("[^0-9a-fA-F]", "");
        String tail = id.length() >= 4 ? id.substring(id.length() - 4) : String.valueOf(p.getId());
        return "Mehmon-" + tail.toUpperCase();
    }
}
