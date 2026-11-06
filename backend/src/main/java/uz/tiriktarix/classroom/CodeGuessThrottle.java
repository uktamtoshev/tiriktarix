package uz.tiriktarix.classroom;

import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Sinf kodini taxmin qilishdan himoya: bitta hisob {@value #WINDOW_MINUTES} daqiqada
 * {@value #MAX_MISSES} tadan ko'p «topilmadi» (404) olsa, keyingi so'rovlar 429 bilan
 * to'xtatiladi. {@code /preview} va {@code /join} bir hisoblagichni bo'lishadi.
 *
 * <p>Chegara ataylab keng: bola kod yozganda har bir belgi (6 dan boshlab) alohida
 * preview so'rovi bo'ladi, shuning uchun bir necha xato urinish ham o'nlab 404 beradi.
 * Xotirada saqlanadi (bitta server nusxasi) — {@link uz.tiriktarix.auth.LoginThrottle}
 * kabi, qayta ishga tushganda tozalanadi.
 */
@Component
public class CodeGuessThrottle {

    static final int MAX_MISSES = 40;
    static final long WINDOW_MINUTES = 5;
    /** Xotira to'lib ketmasin: shuncha kalitdan keyin eskirganlari tozalanadi. */
    private static final int CLEANUP_THRESHOLD = 5_000;

    private record Window(long startMs, int misses) {
    }

    private final ConcurrentHashMap<Long, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    public CodeGuessThrottle() {
        this(Clock.systemUTC());
    }

    CodeGuessThrottle(Clock clock) {
        this.clock = clock;
    }

    /** Limit tugagan bo'lsa 429 otadi; kod qidirilishidan OLDIN chaqiriladi. */
    public void check(Long userId) {
        Window w = windows.get(userId);
        if (w != null && live(w) && w.misses() >= MAX_MISSES) {
            long minutes = Math.max(1, (w.startMs() + WINDOW_MINUTES * 60_000 - clock.millis() + 59_999) / 60_000);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Juda ko'p noto'g'ri kod. " + minutes + " daqiqadan keyin qayta urinib ko'ring");
        }
    }

    /** Kod topilmadi (404): hisoblagich oshadi. */
    public void miss(Long userId) {
        long now = clock.millis();
        if (windows.size() > CLEANUP_THRESHOLD) {
            windows.entrySet().removeIf(e -> !live(e.getValue()));
        }
        windows.merge(userId, new Window(now, 1),
                (old, ignored) -> live(old) ? new Window(old.startMs(), old.misses() + 1) : new Window(now, 1));
    }

    private boolean live(Window w) {
        return clock.millis() - w.startMs() < WINDOW_MINUTES * 60_000;
    }
}
