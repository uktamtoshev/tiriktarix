package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.NextStepsService.NextStep;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/** «Keyingi qadam» (B07): qoidalar, tartib, takrorlarni chiqarib tashlash va 3–5 chegarasi. */
class NextStepsServiceTest {

    private static final long PROFILE_ID = 7L;
    private static final String CLIENT_ID = "client-7";

    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final ConversationRepository conversations = mock(ConversationRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final FilmRepository films = mock(FilmRepository.class);
    private final FilmWatchRepository watches = mock(FilmWatchRepository.class);
    private final AssignmentService assignments = mock(AssignmentService.class);
    private final NextStepsService service =
            new NextStepsService(results, conversations, heroes, eras, films, watches, assignments);

    private final LearnerProfile profile = profile();

    private static LearnerProfile profile() {
        LearnerProfile p = new LearnerProfile(CLIENT_ID);
        ReflectionTestUtils.setField(p, "id", PROFILE_ID);
        return p;
    }

    private static Era era(long id, String code, int ordinal) {
        Era e = new Era();
        ReflectionTestUtils.setField(e, "id", id);
        ReflectionTestUtils.setField(e, "code", code);
        ReflectionTestUtils.setField(e, "nameUz", "Davr " + code);
        ReflectionTestUtils.setField(e, "ordinal", ordinal);
        return e;
    }

    private static Hero hero(long id, String slug, long eraId) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "id", id);
        ReflectionTestUtils.setField(h, "slug", slug);
        ReflectionTestUtils.setField(h, "nameUz", "Ajdod " + slug);
        ReflectionTestUtils.setField(h, "eraId", eraId);
        return h;
    }

    private static Film film(long id, long eraId, String status) {
        Film f = new Film();
        ReflectionTestUtils.setField(f, "id", id);
        ReflectionTestUtils.setField(f, "eraId", eraId);
        ReflectionTestUtils.setField(f, "titleUz", "Film " + id);
        ReflectionTestUtils.setField(f, "status", status);
        return f;
    }

    private static QuizResult result(String scope, int score, int total) {
        return new QuizResult(PROFILE_ID, scope, score, total, 0);
    }

    /** Davrlar: ilk (1), temuriylar (2); har davrda bittadan ajdod va film. */
    private void givenCatalog() {
        when(eras.findByCountryOrderByOrdinalAsc("UZ")).thenReturn(List.of(era(1, "ilk", 1), era(2, "temuriylar", 2)));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(hero(11, "a", 1), hero(12, "b", 2)));
        when(films.findByEraIdOrderByOrdinalAscIdAsc(1L)).thenReturn(List.of(film(21, 1, "PUBLISHED")));
        when(films.findByEraIdOrderByOrdinalAscIdAsc(2L)).thenReturn(List.of(film(22, 2, "PUBLISHED")));
    }

    /** Natijalar yangidan eskiga (repozitoriy tartibi). */
    private void givenResults(QuizResult... rs) {
        when(results.findByProfileIdOrderByCreatedAtDesc(PROFILE_ID)).thenReturn(List.of(rs));
    }

    private static List<String> kinds(List<NextStep> steps) {
        return steps.stream().map(NextStep::kind).toList();
    }

    private static boolean hasHref(List<NextStep> steps, String href) {
        return steps.stream().anyMatch(s -> href.equals(s.href()));
    }

    @Test
    void emptyHistoryGivesNextEraHeroTalkAndFilm() {
        givenCatalog();
        givenResults();

        List<NextStep> steps = service.forProfile(profile);

        assertEquals(List.of("NEXT_ERA", "HERO_TALK", "FILM"), kinds(steps));
        assertEquals("/davrlar/ilk", steps.get(0).href());
        assertEquals("Davr ilk", steps.get(0).titleUz());
        assertEquals("/qahramonlar/a", steps.get(1).href());
        assertEquals("/filmlar?film=21", steps.get(2).href());
    }

    @Test
    void weakTopicFromRecentResultsShowsAveragePercentAndLeads() {
        givenCatalog();
        givenResults(result("era:temuriylar:easy", 2, 10), result("era:temuriylar:medium", 3, 10));

        List<NextStep> steps = service.forProfile(profile);

        NextStep first = steps.get(0);
        assertEquals("WEAK_TOPIC", first.kind());
        assertEquals("/testlar?davr=temuriylar", first.href());
        assertEquals(2, first.priority());
        assertTrue(first.hintUz().contains("25 %"));
        assertTrue(first.hintRu().contains("25 %"));
    }

    @Test
    void singleAttemptIsWeakOnlyBelowFiftyPercent() {
        givenCatalog();
        givenResults(result("era:temuriylar:easy", 4, 10));
        assertEquals("WEAK_TOPIC", service.forProfile(profile).get(0).kind());

        givenResults(result("era:temuriylar:easy", 6, 10));
        assertFalse(kinds(service.forProfile(profile)).contains("WEAK_TOPIC"));
    }

    @Test
    void masterOnlyForBestBetweenSeventyAndEightyNine() {
        givenCatalog();
        for (int[] c : new int[][] {{7, 10, 1}, {8, 10, 1}, {9, 10, 0}, {6, 10, 0}, {10, 10, 0}}) {
            givenResults(result("era:temuriylar:hard", c[0], c[1]));
            List<NextStep> steps = service.forProfile(profile);
            assertEquals(c[2] == 1, kinds(steps).contains("MASTER"), c[0] + "/" + c[1]);
        }
        givenResults(result("era:temuriylar:hard", 8, 10));
        NextStep master = service.forProfile(profile).stream().filter(s -> s.kind().equals("MASTER")).findFirst()
                .orElseThrow();
        assertEquals("/testlar?davr=temuriylar", master.href());
        assertTrue(master.hintUz().contains("80 %"));
    }

    @Test
    void weakTopicIsNotDuplicatedAsMaster() {
        givenCatalog();
        // Eng yaxshi 80 %, lekin o'rtacha 40 % — zaif; «ustagacha» da takrorlanmaydi
        givenResults(result("era:temuriylar:easy", 8, 10), result("era:temuriylar:easy", 2, 10),
                result("era:temuriylar:easy", 2, 10));

        List<NextStep> steps = service.forProfile(profile);

        assertTrue(kinds(steps).contains("WEAK_TOPIC"));
        assertFalse(kinds(steps).contains("MASTER"));
    }

    @Test
    void talkedHeroAndWatchedFilmAreSkipped() {
        givenCatalog();
        givenResults();
        when(conversations.findByClientId(CLIENT_ID)).thenReturn(List.of(new Conversation(11L, CLIENT_ID)));
        FilmWatch watched = new FilmWatch(PROFILE_ID, 21L);
        watched.setCompletedAt(OffsetDateTime.now());
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of(watched));

        List<NextStep> steps = service.forProfile(profile);

        assertFalse(hasHref(steps, "/qahramonlar/a"));
        assertFalse(hasHref(steps, "/filmlar?film=21"));
        // 3 tadan kam bo'lgani uchun keyingi davr ajdodi va filmi bilan to'ldiriladi
        assertTrue(hasHref(steps, "/qahramonlar/b"));
        assertTrue(hasHref(steps, "/filmlar?film=22"));
    }

    @Test
    void unfinishedFilmWatchStillCounts() {
        givenCatalog();
        givenResults();
        when(watches.findByProfileId(PROFILE_ID)).thenReturn(List.of(new FilmWatch(PROFILE_ID, 21L)));

        assertTrue(hasHref(service.forProfile(profile), "/filmlar?film=21"));
    }

    @Test
    void riddleResultsAreIgnored() {
        givenCatalog();
        givenResults(result("riddle", 0, 1), result("riddle", 0, 1), result("riddle", 0, 1));

        List<NextStep> steps = service.forProfile(profile);

        assertFalse(kinds(steps).contains("WEAK_TOPIC"));
        assertFalse(kinds(steps).contains("MASTER"));
        // topishmoq davr sinovi emas: birinchi davr hali «sinovsiz»
        assertEquals("/davrlar/ilk", steps.get(0).href());
    }

    @Test
    void onlyLastTenResultsDecideWeakTopic() {
        givenCatalog();
        List<QuizResult> list = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            list.add(result("era:ilk:easy", 10, 10));
        }
        list.add(result("era:temuriylar:easy", 1, 10)); // 11-chi — eski, hisobga olinmaydi
        list.add(result("era:temuriylar:easy", 1, 10));
        when(results.findByProfileIdOrderByCreatedAtDesc(PROFILE_ID)).thenReturn(list);

        assertFalse(kinds(service.forProfile(profile)).contains("WEAK_TOPIC"));
    }

    @Test
    void currentEraFollowsLastEraResultAndNextEraSkipsAttempted() {
        givenCatalog();
        givenResults(result("era:ilk:easy", 9, 10));

        List<NextStep> steps = service.forProfile(profile);

        // ilk davr sinalgan: keyingi davr — temuriylar; ajdod/film esa joriy (ilk) davrdan
        assertEquals("/davrlar/temuriylar", steps.stream().filter(s -> s.kind().equals("NEXT_ERA")).findFirst()
                .orElseThrow().href());
        assertTrue(hasHref(steps, "/qahramonlar/a"));
        assertTrue(hasHref(steps, "/filmlar?film=21"));
    }

    @Test
    void draftFilmIsNotSuggested() {
        givenCatalog();
        when(films.findByEraIdOrderByOrdinalAscIdAsc(1L)).thenReturn(List.of(film(21, 1, "DRAFT")));
        givenResults();

        assertFalse(hasHref(service.forProfile(profile), "/filmlar?film=21"));
    }

    @Test
    void resultIsBetweenThreeAndFiveSortedByPriorityWithoutDuplicates() {
        givenCatalog();
        givenResults(result("era:temuriylar:easy", 2, 10), result("era:temuriylar:easy", 2, 10),
                result("hero:b:easy", 8, 10));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(hero(11, "a", 1), hero(12, "b", 2)));
        LearnerProfile pupil = profile();
        pupil.setClassroomId(5L);
        when(assignments.mine(any())).thenReturn(List.of(mine(1, OffsetDateTime.now().plusDays(2))));

        List<NextStep> steps = service.forProfile(pupil);

        assertTrue(steps.size() >= 3 && steps.size() <= 5, "size=" + steps.size());
        for (int i = 1; i < steps.size(); i++) {
            assertTrue(steps.get(i - 1).priority() <= steps.get(i).priority());
        }
        assertEquals(steps.size(), steps.stream().map(NextStep::href).distinct().count());
    }

    @Test
    void teacherAssignmentComesFirstWhenPresent() {
        givenCatalog();
        givenResults(result("era:temuriylar:easy", 2, 10), result("era:temuriylar:easy", 2, 10));
        LearnerProfile pupil = profile();
        pupil.setClassroomId(5L);
        OffsetDateTime later = OffsetDateTime.now().plusDays(5);
        OffsetDateTime sooner = OffsetDateTime.now().plusDays(1);
        when(assignments.mine(any())).thenReturn(List.of(mine(1, later), mine(2, sooner),
                new AssignmentService.MyAssignment(3L, Kind.QUIZ_ERA, "era:ilk", "Tayyor", null,
                        sooner.minusDays(1), null, 20, AssignmentService.Status.DONE_THRESHOLD, 90, null,
                        false, "/testlar?era=ilk")));

        List<NextStep> steps = service.forProfile(pupil);

        assertEquals("ASSIGNMENT", steps.get(0).kind());
        assertEquals(1, steps.get(0).priority());
        assertEquals("/vazifalar/2", steps.get(0).href()); // eng yaqin muddatli, bajarilmagani
        assertEquals("WEAK_TOPIC", steps.get(1).kind());
    }

    @Test
    void noAssignmentWithoutClassroom() {
        givenCatalog();
        givenResults();

        assertTrue(service.teacherAssignment(profile).isEmpty());
        assertFalse(kinds(service.forProfile(profile)).contains("ASSIGNMENT"));
    }

    @Test
    void assignmentFailureDoesNotBreakRecommendations() {
        givenCatalog();
        givenResults();
        LearnerProfile pupil = profile();
        pupil.setClassroomId(5L);
        when(assignments.mine(any())).thenThrow(new IllegalStateException("db"));

        assertEquals(Optional.empty(), service.teacherAssignment(pupil));
        assertEquals(3, service.forProfile(pupil).size());
    }

    @Test
    void unknownEraInResultsIsSkippedNotCrashing() {
        givenCatalog();
        givenResults(result("era:yoq:easy", 1, 10), result("film:abc", 1, 10));
        when(films.findById(anyLong())).thenReturn(Optional.empty());

        List<NextStep> steps = service.forProfile(profile);

        assertFalse(kinds(steps).contains("WEAK_TOPIC"));
        assertTrue(steps.size() >= 3);
    }

    private static AssignmentService.MyAssignment mine(long id, OffsetDateTime due) {
        return new AssignmentService.MyAssignment(id, Kind.QUESTIONS, "questions", "Topshiriq " + id, null,
                due, null, 20, AssignmentService.Status.NOT_STARTED, null, null, false, "/vazifalar/" + id);
    }
}
