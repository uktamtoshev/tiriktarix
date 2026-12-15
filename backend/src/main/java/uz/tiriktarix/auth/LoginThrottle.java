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
 * qilinadi. Muvaffaqiyatli kirish hisoblagichni nolga qaytaradi.
 *
 * <p>Ikki qatlam: (1) taxallus + IP — {@value #MAX_FAILURES} ta xato shu IP dan
 * kirishni yopadi; (2) faqat taxallus — {@value #MAX_GLOBAL_FAILURES} ta xato
 * (istalgan IP lardan) hisobni butunlay yopadi. Birinchisi begona odam bitta
 * IP dan bolaning hisobini qulflab qo'yishiga yo'l qo'ymaydi (maktab ichidagi
 * bolalar boshqa IP da bo'lsa, ularga ta'sir qilmaydi), ikkinchisi taqsimlangan
 * (ko'p IP li) terishni to'xtatadi.
 */
@Component
public class LoginThrottle {

    static final int MAX_FAILURES = 10;
    static final long LOCK_MINUTES = 5;
    /** Bitta taxallus uchun barcha IP lar bo'yicha jami xato chegarasi. */
    static final int MAX_GLOBAL_FAILURES = 50;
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

    private static String ipKey(String username, String ip) {
        return key(username) + "|ip|" + (ip == null ? "" : ip);
    }

    /** Qulflangan bo'lsa 429 otadi; parol tekshirilishidan OLDIN chaqiriladi. IP siz variant. */
    public void check(String username) {
        check(username, null);
    }

    /** Qulflangan bo'lsa 429 otadi: taxallus+IP yoki taxallusning umumiy qulfi. */
    public void check(String username, String ip) {
        long now = clock.millis();
        Entry global = entries.get(key(username));
        Entry local = ip == null ? null : entries.get(ipKey(username, ip));
        long until = Math.max(global != null ? global.lockedUntilMs() : 0,
                local != null ? local.lockedUntilMs() : 0);
        if (until > now) {
            long minutes = Math.max(1, (until - now + 59_999) / 60_000);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Juda ko'p urinish. " + minutes + " daqiqadan keyin qayta urinib ko'ring");
        }
    }

    /** Noto'g'ri parol (IP siz): hisoblagich oshadi, limitga yetsa kirish yopiladi. */
    public void failed(String username) {
        failed(username, null);
    }

    /** Noto'g'ri parol: taxallus+IP va taxallusning umumiy hisoblagichlari oshadi. */
    public void failed(String username, String ip) {
        long now = clock.millis();
        if (entries.size() > CLEANUP_THRESHOLD) {
            entries.entrySet().removeIf(en -> en.getValue().lockedUntilMs() < now
                    && now - en.getValue().lastFailureMs() > LOCK_MINUTES * 60_000 * 3);
        }
        if (ip == null) {
            bump(key(username), MAX_FAILURES, now);
        } else {
            bump(ipKey(username, ip), MAX_FAILURES, now);
            bump(key(username), MAX_GLOBAL_FAILURES, now);
        }
    }

    private void bump(String k, int max, long now) {
        entries.merge(k, new Entry(1, 0, now), (old, ignored) -> {
            // Eski qulf tugagan yoki juda eski xato — qaytadan sanaymiz
            boolean stale = old.lockedUntilMs() > 0 && old.lockedUntilMs() <= now
                    || now - old.lastFailureMs() > LOCK_MINUTES * 60_000 * 3;
            int failures = stale ? 1 : old.failures() + 1;
            long lockedUntil = failures >= max ? now + LOCK_MINUTES * 60_000 : 0;
            return new Entry(failures, lockedUntil, now);
        });
    }

    /** To'g'ri kirish — hisoblagich tozalanadi (IP siz). */
    public void succeeded(String username) {
        succeeded(username, null);
    }

    /** To'g'ri kirish (parol to'g'ri) — shu IP va umumiy hisoblagichlar tozalanadi. */
    public void succeeded(String username, String ip) {
        if (ip != null) {
            entries.remove(ipKey(username, ip));
        }
        entries.remove(key(username));
    }
}
