package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.classroom.LessonKitService.LessonKit;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.event.HistoricalEvent;
import uz.tiriktarix.event.HistoricalEventRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.map.MapFeature;
import uz.tiriktarix.map.MapFeatureRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;

/** B64 «Bugungi dars»: muvozanatli tanlash, determinizm, ajdod tanlovi, voqealar, o'yinlar, 404. */
class LessonKitServiceTest {

    private static final long ERA_ID = 4L;

    private final EraRepository eras = mock(EraRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final FactCardRepository cards = mock(FactCardRepository.class);
    private final FilmRepository films = mock(FilmRepository.class);
    private final HistoricalEventRepository events = mock(HistoricalEventRepository.class);
    private final MapFeatureRepository mapFeatures = mock(MapFeatureRepository.class);
    private final LessonKitService service =
            new LessonKitService(eras, heroes, questions, cards, films, events, mapFeatures);

    private static QuizQuestion question(long id, Long heroId) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        ReflectionTestUtils.setField(q, "heroId", heroId);
        ReflectionTestUtils.setField(q, "eraId", ERA_ID);
        ReflectionTestUtils.setField(q, "questionUz", "Savol " + id);
        ReflectionTestUtils.setField(q, "options", List.of("a", "b", "c", "d"));
        ReflectionTestUtils.setField(q, "correctIndex", 1);
        ReflectionTestUtils.setField(q, "explanationUz", "Izoh " + id);
        return q;
    }

    private static Hero hero(long id, String slug, String title) {
        Hero h = new Hero();
        ReflectionTestUtils.setField(h, "id", id);
        h.setSlug(slug);
        h.setNameUz("Ism " + slug);
        ReflectionTestUtils.setField(h, "titleUz", title);
        ReflectionTestUtils.setField(h, "eraId", ERA_ID);
        return h;
    }

    private static HistoricalEvent event(long id, int year) {
        HistoricalEvent e = new HistoricalEvent();
        ReflectionTestUtils.setField(e, "id", id);
        ReflectionTestUtils.setField(e, "titleUz", "Voqea " + id);
        ReflectionTestUtils.setField(e, "yearFrom", year);
        return e;
    }

    private static MapFeature city(long id) {
        MapFeature f = new MapFeature();
        ReflectionTestUtils.setField(f, "id", id);
        f.setKind("CITY");
        f.setNameUz("Shahar " + id);
        return f;
    }

    private Era era() {
        Era e = new Era();
        ReflectionTestUtils.setField(e, "id", ERA_ID);
        e.setCode("temuriylar");
        e.setNameUz("Temuriylar davri");
        e.setNameRu("Эпоха Темуридов");
        e.setYearFrom(1370);
        e.setYearTo(1506);
        ReflectionTestUtils.setField(e, "country", "UZ");
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(e));
        return e;
    }

    /** Uch ajdod × 10 savoldan; savollar davr bo'yicha ham, ajdod bo'yicha ham qaytadi (takror — dedupe). */
    private List<Hero> threeHeroes() {
        List<Hero> hs = List.of(hero(1, "amir-temur", "Sohibqiron"), hero(2, "ulugbek", "Olim"),
                hero(3, "navoiy", "Shoir"));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(hs);
        List<QuizQuestion> all = new ArrayList<>();
        for (int h = 1; h <= 3; h++) {
            List<QuizQuestion> own = new ArrayList<>();
            for (int i = 0; i < 10; i++) own.add(question(h * 100L + i, (long) h));
            all.addAll(own);
            when(questions.findByHeroId((long) h)).thenReturn(own);
        }
        when(questions.findByEraId(ERA_ID)).thenReturn(all);
        return hs;
    }

    @Test
    void balancedFromThreeHeroesGivesFourThreeThree() {
        List<QuizQuestion> pool = new ArrayList<>();
        for (int h = 1; h <= 3; h++) {
            for (int i = 0; i < 10; i++) pool.add(question(h * 100L + i, (long) h));
        }
        List<QuizQuestion> picked = LessonKitService.balanced(pool, 10, 20_000L);
        assertEquals(10, picked.size());
        Map<Long, Long> perHero = picked.stream()
                .collect(Collectors.groupingBy(QuizQuestion::getHeroId, Collectors.counting()));
        List<Long> counts = perHero.values().stream().sorted().toList();
        assertEquals(List.of(3L, 3L, 4L), counts);
    }

    @Test
    void sameSeedGivesSameSetAndOtherSeedDiffers() {
        List<QuizQuestion> pool = IntStream.range(0, 30).mapToObj(i -> question(i + 1L, (long) (i % 3 + 1))).toList();
        List<Long> a = ids(LessonKitService.balanced(pool, 10, 7L));
        List<Long> b = ids(LessonKitService.balanced(pool, 10, 7L));
        List<Long> c = ids(LessonKitService.balanced(pool, 10, 8L));
        assertEquals(a, b);
        assertNotEquals(a, c);
    }

    @Test
    void smallPoolReturnsEverythingWithoutFailing() {
        List<QuizQuestion> pool = List.of(question(1, null), question(2, null));
        assertEquals(2, LessonKitService.balanced(pool, 10, 1L).size());
        assertTrue(LessonKitService.balanced(List.of(), 10, 1L).isEmpty());
    }

    @Test
    void kitHasTenQuestionsAndKeepsCorrectIndex() {
        era();
        threeHeroes();
        LessonKit kit = service.kit("temuriylar", null, 5L);
        assertEquals(10, kit.questions().size());
        assertEquals(1, kit.questions().get(0).correctIndex());
        assertEquals(10, kit.questions().stream().map(LessonKitService.KitQuestion::id).distinct().count());
        assertEquals(3, kit.heroes().size());
        assertEquals(List.of(7), kit.grades());
        assertNull(kit.film());
        assertTrue(kit.filmQuestions().isEmpty());
    }

    @Test
    void chosenHeroQuestionsComeFirstAndHeroIsFirst() {
        era();
        threeHeroes();
        LessonKit kit = service.kit("temuriylar", "navoiy", 5L);
        assertEquals("navoiy", kit.heroes().get(0).slug());
        assertEquals(10, kit.questions().size());
        for (int i = 0; i < 5; i++) {
            assertEquals("navoiy", kit.questions().get(i).heroSlug(), "savol " + i);
        }
    }

    @Test
    void chatPromptsComeFromVerifiedCardsWithQuestion() {
        era();
        threeHeroes();
        FactCard withQuestion = new FactCard();
        ReflectionTestUtils.setField(withQuestion, "id", 9L);
        withQuestion.setQuestionUz("Samarqand haqida so'rang");
        FactCard blank = new FactCard();
        ReflectionTestUtils.setField(blank, "id", 10L);
        blank.setQuestionUz(" ");
        when(cards.findByHeroIdAndVerifiedTrue(1L)).thenReturn(List.of(blank, withQuestion));
        LessonKit kit = service.kit("temuriylar", null, 5L);
        assertEquals(1, kit.chatPrompts().size());
        assertEquals("amir-temur", kit.chatPrompts().get(0).heroSlug());
        assertEquals("Samarqand haqida so'rang", kit.chatPrompts().get(0).questionUz());
    }

    @Test
    void eventsAreFiveWithDistinctYears() {
        era();
        threeHeroes();
        List<HistoricalEvent> list = new ArrayList<>();
        for (int i = 0; i < 12; i++) list.add(event(i + 1L, 1370 + i * 5));
        list.add(event(99L, 1370)); // takror yil
        when(events.findByEraIdOrderByYearFrom(ERA_ID)).thenReturn(list);
        LessonKit kit = service.kit("temuriylar", null, 5L);
        assertEquals(5, kit.events().size());
        assertEquals(5, kit.events().stream().map(LessonKitService.KitEvent::yearFrom).distinct().count());
        assertEquals(1370, kit.events().get(0).yearFrom());
        assertTrue(kit.games().contains("tartibla"));
    }

    @Test
    void mapGameOnlyWithFiveCities() {
        era();
        threeHeroes();
        when(mapFeatures.findForEra(anyLong(), anyString(), anyInt(), anyInt()))
                .thenReturn(List.of(city(1), city(2), city(3), city(4)));
        LessonKit few = service.kit("temuriylar", null, 5L);
        assertFalse(few.games().contains("xaritada"));
        assertTrue(few.games().contains("tezkor"));
        assertTrue(few.games().contains("qaysi-davr"));

        when(mapFeatures.findForEra(anyLong(), anyString(), anyInt(), anyInt()))
                .thenReturn(List.of(city(1), city(2), city(3), city(4), city(5)));
        assertTrue(service.kit("temuriylar", null, 5L).games().contains("xaritada"));
    }

    @Test
    void pairsGameNeedsFourDifferentTitles() {
        era();
        threeHeroes();
        assertFalse(service.kit("temuriylar", null, 5L).games().contains("juftlash"));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(hero(1, "a", "A"), hero(2, "b", "B"),
                hero(3, "c", "C"), hero(4, "d", "D")));
        assertTrue(service.kit("temuriylar", null, 5L).games().contains("juftlash"));
    }

    /** B86: «Qachon?» — voqea yillari + tug'ilish yillari, kamida 5 ta har xil. */
    @Test
    void qachonGameNeedsFiveDistinctDatedYears() {
        era();
        Hero a = hero(1, "amir-temur", "Sohibqiron");
        a.setBirthYear(1336);
        Hero b = hero(2, "ulugbek", "Olim");
        b.setBirthYear(1394);
        Hero c = hero(3, "navoiy", "Shoir");
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(a, b, c));
        when(events.findByEraIdOrderByYearFrom(ERA_ID)).thenReturn(List.of(
                event(1, 1370), event(2, 1405), event(3, 1409)));
        assertTrue(service.kit("temuriylar", null, 5L).games().contains("qachon"));

        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(a, c));
        when(events.findByEraIdOrderByYearFrom(ERA_ID)).thenReturn(List.of(event(1, 1370), event(2, 1405)));
        assertFalse(service.kit("temuriylar", null, 5L).games().contains("qachon"));
    }

    @Test
    void publishedFilmGivesThreeQuestionsWithKey() {
        era();
        threeHeroes();
        Film film = new Film();
        ReflectionTestUtils.setField(film, "id", 77L);
        film.setTitleUz("Film");
        film.setEraId(ERA_ID);
        when(films.findByEraIdAndStatusOrderByIdAsc(ERA_ID, "PUBLISHED")).thenReturn(List.of(film));
        LessonKit kit = service.kit("temuriylar", null, 5L);
        assertEquals(77L, kit.film().id());
        assertEquals(3, kit.filmQuestions().size());
        assertEquals(1, kit.filmQuestions().get(0).correctIndex());
    }

    @Test
    void unknownEraIs404() {
        when(eras.findByCode("yoq")).thenReturn(Optional.empty());
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.kit("yoq", null, 1L));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
    }

    /** B90: o'yin-topshiriq mastyori uchun o'yinlar ro'yxati — to'plamdagi {@code games} bilan bir xil. */
    @Test
    void gamesForMatchesKitGames() {
        era();
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(hero(1, "a", "A"), hero(2, "b", "B"),
                hero(3, "c", "C"), hero(4, "d", "D")));
        when(mapFeatures.findForEra(anyLong(), anyString(), anyInt(), anyInt()))
                .thenReturn(List.of(city(1), city(2), city(3), city(4), city(5)));
        List<String> games = service.gamesFor(" temuriylar ");
        assertEquals(service.kit("temuriylar", null, 5L).games(), games);
        assertTrue(games.contains("juftlash"));
        assertTrue(games.contains("xaritada"));

        when(eras.findByCode("yoq")).thenReturn(Optional.empty());
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.gamesFor("yoq"));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
    }

    @Test
    void searchMatchesCyrillicAndLatinCaseInsensitively() {
        Era e = era();
        Hero h = hero(5, "mirzo-ulugbek", "Olim");
        ReflectionTestUtils.setField(h, "nameUz", "Mirzo Ulug'bek");
        ReflectionTestUtils.setField(h, "nameRu", "Мирзо Улугбек");
        when(eras.findAll()).thenReturn(List.of(e));
        when(heroes.findByCountryOrderByFame("UZ")).thenReturn(List.of(hero(1, "amir-temur", "S"), h));
        List<LessonKitService.KitHeroHit> ru = service.search("УЛУГ");
        assertEquals(1, ru.size());
        assertEquals("mirzo-ulugbek", ru.get(0).slug());
        assertEquals("temuriylar", ru.get(0).eraCode());
        assertEquals(1, service.search("ulugbek").size());
        assertTrue(service.search("u").isEmpty());
    }

    private static List<Long> ids(List<QuizQuestion> qs) {
        return qs.stream().map(QuizQuestion::getId).toList();
    }
}
