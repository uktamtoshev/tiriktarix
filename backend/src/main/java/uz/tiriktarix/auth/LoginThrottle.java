package uz.tiriktarix.auth;

import java.time.Clock;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Kirishda parol terishdan himoya: bitta taxallus uchun {@value #MAX_FAILURES}
 * ta xatodan keyin {@value #LOCK_MINUTES} daqiqa kirish yopiladi (429).
 *
 * <p>Nega kerak: o'qituvchi bergan loginlar o'qiladigan (ali_valiyev) va parol
 * qisqa, shuning uchun cheklovsiz terish mumkin bo'lardi. Xotirada saqlanadi
 * (bitta server nusxasi): qayta ishga tushganda hisoblagich tozalanadi, bu qabul
 * qilinadi. Muvaffaqiyatli kirish hisoblagichni nolga qaytaradi. Kalit — faqat
 * taxallus (IP ishonchli emas: maktab bitta tashqi manzil orqali chiqadi).
 */
@Component
public class LoginThrottle {

    static final int MAX_FAILURES = 10;
    static final long LOCK_MINUTES = 5;
    /** Xotira to'lib ketmasin: shuncha kalitdan keyin eskirganlari tozalanadi. */
    private static final int CLEANUP_THRESHOLD = 5_000;

    private record Entry(int failures, long lockedUntilMs, long lastFailureMs) {
    }

    private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginThrottle() {
        this(Clock.systemUTC());
    }

    LoginThrottle(Clock clock) {
        this.clock = clock;
    }

    private static String key(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    /** Qulflangan bo'lsa 429 otadi; parol tekshirilishidan OLDIN chaqiriladi. */
    public void check(String username) {
        Entry e = entries.get(key(username));
        if (e != null && e.lockedUntilMs() > clock.millis()) {
            long minutes = Math.max(1, (e.lockedUntilMs() - clock.millis() + 59_999) / 60_000);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Juda ko'p urinish. " + minutes + " daqiqadan keyin qayta urinib ko'ring");
        }
    }

    /** Noto'g'ri parol: hisoblagich oshadi, limitga yetsa kirish yopiladi. */
    public void failed(String username) {
        long now = clock.millis();
        if (entries.size() > CLEANUP_THRESHOLD) {
            entries.entrySet().removeIf(en -> en.getValue().lockedUntilMs() < now
                    && now - en.getValue().lastFailureMs() > LOCK_MINUTES * 60_000);
        }
        entries.merge(key(username), new Entry(1, 0, now), (old, ignored) -> {
            // Eski qulf tugagan yoki juda eski xato — qaytadan sanaymiz
            boolean stale = old.lockedUntilMs() > 0 && old.lockedUntilMs() <= now
                    || now - old.lastFailureMs() > LOCK_MINUTES * 60_000 * 3;
            int failures = stale ? 1 : old.failures() + 1;
            long lockedUntil = failures >= MAX_FAILURES ? now + LOCK_MINUTES * 60_000 : 0;
            return new Entry(failures, lockedUntil, now);
        });
    }

    /** To'g'ri kirish — hisoblagich tozalanadi. */
    public void succeeded(String username) {
        entries.remove(key(username));
    }
}
