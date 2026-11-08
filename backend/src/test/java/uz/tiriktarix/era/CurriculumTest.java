package uz.tiriktarix.era;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** B64: «sinf → chorak → davrlar» ma'lumotnomasi. */
class CurriculumTest {

    private static final List<String> UZ_ERAS = List.of("qadimgi", "antik", "arab", "xorazmshohlar", "temuriylar",
            "xonliklar", "jadidlar", "xx-asr", "mustaqillik");

    @Test
    void everyUzbekEraAppearsInSomeGrade() {
        Set<String> seen = new HashSet<>();
        Curriculum.rows().forEach(r -> seen.addAll(r.eras()));
        for (String era : UZ_ERAS) {
            assertTrue(seen.contains(era), era);
        }
    }

    @Test
    void erasForGradeHasNoDuplicatesAndKeepsQuarterOrder() {
        assertEquals(List.of("qadimgi", "antik", "arab", "xorazmshohlar", "temuriylar"), Curriculum.erasForGrade(7));
        assertEquals(List.of("xonliklar", "jadidlar"), Curriculum.erasForGrade(8));
        assertEquals(List.of("jadidlar", "xx-asr", "mustaqillik"), Curriculum.erasForGrade(9));
    }

    @Test
    void firstEraForGrade() {
        assertEquals("qadimgi", Curriculum.firstEraForGrade(7));
        assertEquals("jadidlar", Curriculum.firstEraForGrade(9));
        // Noma'lum sinf — boshlanish davri
        assertEquals("qadimgi", Curriculum.firstEraForGrade(3));
    }

    @Test
    void gradesForEra() {
        assertEquals(List.of(8, 9), Curriculum.gradesForEra("jadidlar"));
        assertEquals(List.of(7), Curriculum.gradesForEra("temuriylar"));
        assertEquals(List.of(), Curriculum.gradesForEra("yoq"));
    }
}
