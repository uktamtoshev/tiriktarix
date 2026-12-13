package uz.tiriktarix.parent;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.classroom.AwardSkill;
import uz.tiriktarix.classroom.TeacherAward;
import uz.tiriktarix.classroom.TeacherAwardRepository;
import uz.tiriktarix.common.Countries;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.pair.PairStreak;
import uz.tiriktarix.pair.PairStreakMath;
import uz.tiriktarix.pair.PairStreakRepository;
import uz.tiriktarix.profile.ActivityDay;
import uz.tiriktarix.profile.ActivityDayRepository;
import uz.tiriktarix.profile.AlbumService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.Levels;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * «Ota-onamga ko'rsat» (B50): o'quvchi doimiy havola yaratadi, ota-ona uni kirishsiz
 * ochib bolaning so'nggi 7 Toshkent kunini ko'radi.
 *
 * <p>QOIDALAR.
 * <ul>
 *   <li>Kartada faqat taxallus va yig'indilar: ism-familiya, maktab, sinf, o'qituvchi va
 *       juft sherigining ismi YO'Q ({@link ParentCard} komponentlari sinovda tekshiriladi).</li>
 *   <li>Bitta o'quvchida bitta faol havola (qisman UNIQUE indeks). «Yangi havola» eskisini
 *       bekor qiladi; Toshkent kunida ko'pi bilan {@link #MAX_NEW_PER_DAY} ta yangi.</li>
 *   <li>Ota-ona ochishi ko'rishlar sonini oshiradi; bolaning o'zi «Kartani ko'rish»
 *       ({@code preview}) bilan ochsa — oshmaydi.</li>
 *   <li>Karta hech narsa YOZMAYDI (ko'rishlar sonidan tashqari): juftlikni yopish va
 *       profil yaratish boshqa xizmatlarning ishi.</li>
 * </ul>
 */
@Service
public class ParentLinkService {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** Toshkent kunida yaratiladigan yangi havolalar chegarasi. */
    static final int MAX_NEW_PER_DAY = 10;
    /** Kartadagi maqtovlar soni: ko'pi bilan. */
    static final int MAX_PRAISES = 5;

    /** O'quvchining havolasi; yo'q bo'lsa — hamma maydon null/0. */
    public record LinkState(String token, OffsetDateTime createdAt, int viewCount, OffsetDateTime lastViewedAt) {

        public static LinkState none() {
            return new LinkState(null, null, 0, null);
        }

        public static LinkState of(ParentLink l) {
            return new LinkState(l.getToken(), l.getCreatedAt(), l.getViewCount(), l.getLastViewedAt());
        }
    }

    public record Day(LocalDate date, boolean active) {
    }

    public record BestEra(String code, String nameUz, String nameRu, int correct) {
    }

    public record Praise(String emoji, String titleUz, String titleRu, OffsetDateTime at) {
    }

    public record AlbumProgress(int opened, int total) {
    }

    /** Sinfdosh bilan umumiy olov (B89) — sherikning ismi va id si berilmaydi. */
    public record PairInfo(int streakDays, boolean bothToday) {
    }

    /** Ota-ona ko'radigan karta. Shaxsni aniqlaydigan maydon qo'shmang (ParentLinkServiceTest). */
    public record ParentCard(String displayName, int level, String rankEmoji, String rankUz, String rankRu,
                             int totalXp, int weekXp, int streakDays, int bestStreak,
                             LocalDate weekFrom, LocalDate weekTo, List<Day> days, int activeDays,
                             int quizzes, Integer accuracyPct, BestEra bestEra, List<Praise> praises,
                             AlbumProgress album, PairInfo pair, LocalDate lastActiveDate,
                             OffsetDateTime generatedAt) {
    }

    private final ParentLinkRepository links;
    private final LearnerProfileRepository profiles;
    private final ProfileService profileService;
    private final QuizResultRepository quizResults;
    private final TeacherAwardRepository awards;
    private final EraRepository eras;
    private final HeroRepository heroes;
    private final AlbumService albumService;
    private final PairStreakRepository pairs;
    private final ActivityDayRepository activityDays;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    @Autowired
    public ParentLinkService(ParentLinkRepository links, LearnerProfileRepository profiles,
                             ProfileService profileService, QuizResultRepository quizResults,
                             TeacherAwardRepository awards, EraRepository eras, HeroRepository heroes,
                             AlbumService albumService, PairStreakRepository pairs,
                             ActivityDayRepository activityDays) {
        this(links, profiles, profileService, quizResults, awards, eras, heroes, albumService, pairs,
                activityDays, Clock.system(TASHKENT));
    }

    ParentLinkService(ParentLinkRepository links, LearnerProfileRepository profiles,
                      ProfileService profileService, QuizResultRepository quizResults,
                      TeacherAwardRepository awards, EraRepository eras, HeroRepository heroes,
                      AlbumService albumService, PairStreakRepository pairs,
                      ActivityDayRepository activityDays, Clock clock) {
        this.links = links;
        this.profiles = profiles;
        this.profileService = profileService;
        this.quizResults = quizResults;
        this.awards = awards;
        this.eras = eras;
        this.heroes = heroes;
        this.albumService = albumService;
        this.pairs = pairs;
        this.activityDays = activityDays;
        this.clock = clock;
    }

    // ============================== O'quvchi ==============================

    @Transactional(readOnly = true)
    public LinkState mine(AuthPrincipal p) {
        LearnerProfile me = me(p);
        return links.findFirstByProfileIdAndRevokedAtIsNull(me.getId()).map(LinkState::of).orElse(LinkState.none());
    }

    /**
     * Havola yaratish. Faol havola bor va {@code rotate} emas — o'sha qaytadi (ikki marta
     * bosish havolalarni ko'paytirmaydi).
     *
     * <p>Metod ATAYLAB bitta tranzaksiyada emas (DailyQuestService.openChest kabi): ikki
     * parallel POST da ikkinchi {@code saveAndFlush} qisman UNIQUE indeksni buzadi —
     * umumiy tranzaksiya «rollback-only» bo'lib, qayta o'qilgan havola ham 500 bilan
     * yo'qolardi. Har repozitoriy chaqiruvi o'z qisqa tranzaksiyasida.
     */
    public LinkState create(AuthPrincipal p, boolean rotate) {
        LearnerProfile me = me(p);
        Optional<ParentLink> active = links.findFirstByProfileIdAndRevokedAtIsNull(me.getId());
        if (active.isPresent() && !rotate) {
            return LinkState.of(active.get());
        }
        OffsetDateTime now = now();
        // Chegara eskisini bekor qilishdan OLDIN: aks holda 429 da bola havolasiz qolardi
        if (links.countByProfileIdAndCreatedAtAfter(me.getId(), startOfToday()) >= MAX_NEW_PER_DAY) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bugun juda ko'p yangi havola — ertaga urinib ko'r");
        }
        if (active.isPresent()) {
            ParentLink old = active.get();
            old.revoke(now);
            links.saveAndFlush(old);
        }
        try {
            return LinkState.of(links.saveAndFlush(
                    new ParentLink(me.getId(), ParentCardMath.newToken(random), now)));
        } catch (DataIntegrityViolationException race) {
            // Parallel so'rov havolani allaqachon yaratdi — o'shasi qaytadi
            // Ichki SQL matni (jadval, cheklov nomi) mijozga chiqmasin — umumiy 409
            return links.findFirstByProfileIdAndRevokedAtIsNull(me.getId()).map(LinkState::of)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "Havolani yaratib bo'lmadi — qayta urinib ko'r"));
        }
    }

    /** Havolani o'chirish; faol havola bo'lmasa ham xato emas. */
    @Transactional
    public LinkState revoke(AuthPrincipal p) {
        LearnerProfile me = me(p);
        links.findFirstByProfileIdAndRevokedAtIsNull(me.getId()).ifPresent(l -> {
            l.revoke(now());
            links.saveAndFlush(l);
        });
        return LinkState.none();
    }

    // ============================== Ota-ona ==============================

    @Transactional
    public ParentCard card(String token, boolean preview) {
        if (!ParentCardMath.tokenShape(token)) {
            throw notFound();
        }
        ParentLink link = links.findByTokenAndRevokedAtIsNull(token).orElseThrow(this::notFound);
        LearnerProfile profile = profiles.findById(link.getProfileId()).orElseThrow(this::notFound);
        OffsetDateTime now = now();
        if (!preview) {
            links.markViewed(link.getId(), now);
        }

        Long id = profile.getId();
        LocalDate today = LocalDate.now(clock);
        LocalDate from = today.minusDays(6);
        OffsetDateTime since = from.atStartOfDay(TASHKENT).toOffsetDateTime();

        List<Boolean> week = profileService.weekDays(profile, today);
        List<Day> days = new ArrayList<>(7);
        int activeDays = 0;
        for (int i = 0; i < 7; i++) {
            boolean active = i < week.size() && Boolean.TRUE.equals(week.get(i));
            if (active) {
                activeDays++;
            }
            days.add(new Day(from.plusDays(i), active));
        }

        List<QuizResult> results = quizResults.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(id, since);
        // Halol nazorat va «Kim bu?» testlar/aniqlik/davrga kirmaydi; XP esa haqiqiy — hammasidan
        List<QuizResult> counted = ParentCardMath.forCard(results);
        List<TeacherAward> awardsInWeek = awards.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(id, since);

        Levels.LevelInfo level = Levels.of(profile.getXp());
        int streak = ParentCardMath.liveStreak(profile.getStreakDays(), profile.getLastActiveDate(),
                profile.getStreakShields(), today);

        return new ParentCard(displayName(profile), level.level(), level.rankEmoji(), level.rankUz(),
                level.rankRu(), profile.getXp(), ParentCardMath.weekXp(results, awardsInWeek), streak,
                Math.max(profile.getBestStreak(), streak), from, today, List.copyOf(days), activeDays,
                counted.size(), ParentCardMath.accuracyPct(counted), bestEraOf(counted),
                praisesOf(awardsInWeek), albumOf(profile), pairOf(profile, today),
                profile.getLastActiveDate(), now);
    }

    // ============================== Yordamchilar ==============================

    private LearnerProfile me(AuthPrincipal p) {
        if (p == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kirish kerak");
        }
        if (p.isTeacher()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "O'qituvchi hisobi uchun emas");
        }
        if (p.clientId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "O'quvchi profili yo'q");
        }
        return profiles.findByClientId(p.clientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
    }

    private BestEra bestEraOf(List<QuizResult> results) {
        Map<String, Optional<String>> cache = new HashMap<>();
        Function<String, String> heroEra = slug -> cache.computeIfAbsent(slug, s -> heroes.findBySlug(s)
                .map(Hero::getEraId)
                .flatMap(eras::findById)
                .map(Era::getCode)).orElse(null);
        ParentCardMath.EraScore best = ParentCardMath.bestEra(results, heroEra);
        if (best == null) {
            return null;
        }
        Optional<Era> era = eras.findByCode(best.code());
        if (era.isEmpty()) {
            return null;
        }
        String nameUz = era.get().getNameUz();
        String nameRu = era.get().getNameRu();
        return new BestEra(best.code(), nameUz, nameRu == null || nameRu.isBlank() ? nameUz : nameRu,
                best.correct());
    }

    private static List<Praise> praisesOf(List<TeacherAward> awardsInWeek) {
        List<Praise> out = new ArrayList<>();
        for (TeacherAward a : awardsInWeek) {
            if (out.size() >= MAX_PRAISES) {
                break;
            }
            AwardSkill skill = skillOf(a.getSkillCode());
            if (skill != null) {
                out.add(new Praise(skill.emoji(), skill.titleUz(), skill.titleRu(), a.getCreatedAt()));
            }
        }
        return List.copyOf(out);
    }

    /** Plitka kodi bo'yicha; ro'yxatdan chiqib ketgan kod — null ({@code parse} 400 otadi). */
    private static AwardSkill skillOf(String code) {
        if (code == null) {
            return null;
        }
        for (AwardSkill s : AwardSkill.values()) {
            if (s.name().equals(code.trim())) {
                return s;
            }
        }
        return null;
    }

    private AlbumProgress albumOf(LearnerProfile profile) {
        AlbumService.Album a = albumService.albumOf(profile.getId(), profile.getClientId(), Countries.UZ);
        if (a == null || a.total() <= 0) {
            return null;
        }
        return new AlbumProgress(a.opened(), a.total());
    }

    /**
     * Faol juftlik (B89): sherik bor va ikkalasi hali shu sinfda bo'lsa. Hech narsa yopilmaydi —
     * eskirgan juftlikni B89 o'z o'qishida yopadi.
     */
    private PairInfo pairOf(LearnerProfile me, LocalDate today) {
        for (PairStreak pair : pairs.findInvolving(me.getId(), PairStreak.ACTIVE)) {
            Long partnerId = pair.partnerOf(me.getId());
            if (partnerId == null) {
                continue;
            }
            Optional<LearnerProfile> partner = profiles.findById(partnerId);
            if (partner.isEmpty()
                    || !Objects.equals(me.getClassroomId(), pair.getClassroomId())
                    || !Objects.equals(partner.get().getClassroomId(), pair.getClassroomId())) {
                continue;
            }
            LocalDate acceptedOn = pair.getAcceptedOn();
            LocalDate floor = today.minusDays(PairStreakMath.LOOKBACK_DAYS);
            LocalDate fromDay = acceptedOn == null || acceptedOn.isBefore(floor) ? floor : acceptedOn;
            Set<LocalDate> mine = daysOf(me, fromDay);
            Set<LocalDate> theirs = daysOf(partner.get(), fromDay);
            int current = PairStreakMath.compute(mine, theirs, acceptedOn, today).current();
            return new PairInfo(current, mine.contains(today) && theirs.contains(today));
        }
        return null;
    }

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

    private static String displayName(LearnerProfile p) {
        String n = p.getDisplayName();
        return n == null || n.isBlank() ? null : n.trim();
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }

    private OffsetDateTime startOfToday() {
        return LocalDate.now(clock).atStartOfDay(TASHKENT).toOffsetDateTime();
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Havola topilmadi");
    }
}
