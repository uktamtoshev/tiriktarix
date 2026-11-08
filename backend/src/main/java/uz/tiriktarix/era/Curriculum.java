package uz.tiriktarix.era;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

/**
 * «Sinf → chorak → davrlar» ma'lumotnomasi (B64).
 *
 * <p>DIQQAT, METODIST TEKSHIRADI: jadval dasturdagi mavzular tartibiga yaqinlashtirilgan
 * (7-sinf — qadimdan Temuriylargacha, 8-sinf — xonliklar va jadidlar, 9-sinf — XX asr va
 * mustaqillik). Aniq tartib maktab rejasiga qarab o'zgarishi mumkin — shu sababli hamma narsa
 * bitta joyda, kodning o'zida. Davr kodlari {@code eras.code} bilan bir xil.
 */
public final class Curriculum {

    /** Bitta qator: sinf, chorak (1..4) va shu chorakdagi davr kodlari. */
    public record Row(int grade, int quarter, List<String> eras) {
    }

    private static final List<Row> ROWS = List.of(
            new Row(7, 1, List.of("qadimgi", "antik")),
            new Row(7, 2, List.of("arab")),
            new Row(7, 3, List.of("xorazmshohlar")),
            new Row(7, 4, List.of("temuriylar")),
            new Row(8, 1, List.of("xonliklar")),
            new Row(8, 2, List.of("xonliklar")),
            new Row(8, 3, List.of("jadidlar")),
            new Row(8, 4, List.of("jadidlar")),
            new Row(9, 1, List.of("jadidlar", "xx-asr")),
            new Row(9, 2, List.of("xx-asr")),
            new Row(9, 3, List.of("xx-asr")),
            new Row(9, 4, List.of("mustaqillik")));

    /** Sinf noma'lum bo'lganda boshlanadigan davr. */
    public static final String FALLBACK_ERA = "qadimgi";

    private Curriculum() {
    }

    /** Butun jadval (o'zgarmas). */
    public static List<Row> rows() {
        return ROWS;
    }

    /** Sinfdagi davr kodlari — takrorlarsiz, choraklar tartibida. */
    public static List<String> erasForGrade(int grade) {
        LinkedHashSet<String> codes = new LinkedHashSet<>();
        for (Row r : ROWS) {
            if (r.grade() == grade) codes.addAll(r.eras());
        }
        return List.copyOf(codes);
    }

    /** Sinfning birinchi davri (B34 ham foydalanadi); sinf 7–9 dan tashqarida bo'lsa — «qadimgi». */
    public static String firstEraForGrade(int grade) {
        List<String> eras = erasForGrade(grade);
        return eras.isEmpty() ? FALLBACK_ERA : eras.get(0);
    }

    /** Davr qaysi sinflarda o'tiladi — o'sish tartibida, takrorlarsiz. */
    public static List<Integer> gradesForEra(String eraCode) {
        List<Integer> grades = new ArrayList<>();
        for (Row r : ROWS) {
            if (r.eras().contains(eraCode) && !grades.contains(r.grade())) grades.add(r.grade());
        }
        return List.copyOf(grades);
    }
}
