package uz.tiriktarix.config;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Ochiq (kirishsiz) so'rovlar uchun oddiy IP bo'yicha tezlik chegarasi: qat'iy oyna,
 * xotirada (bitta server nusxasi — {@code LoginThrottle} kabi). Maktab bitta tashqi IP orqali
 * chiqadi, shu sabab chegaralar saxiy: maqsad — ommaviy suiiste'molni (minglab raund yoki
 * mehmon qatori) to'xtatish, sinfdagi 30 bolani emas.
 */
@Component
public class IpRateLimiter {

    /** Xotira to'lib ketmasin: shuncha kalitdan keyin eskirgan oynalar tozalanadi. */
    private static final int CLEANUP_THRESHOLD = 10_000;

    private record Window(long startMs, int count) {
    }

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    public IpRateLimiter() {
        this(Clock.systemUTC());
    }

    public IpRateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Hisoblagichni oshiradi; oynada {@code max} dan oshsa 429 otadi. */
    public void hit(String bucket, String ip, int max, long windowMs) {
        ensureBelow(bucket, ip, max, windowMs);
        record(bucket, ip, windowMs);
    }

    /** Hisoblagichni oshirmasdan: oynada allaqachon {@code max} ta bo'lsa 429 otadi. */
    public void ensureBelow(String bucket, String ip, int max, long windowMs) {
        Window w = windows.get(bucket + "|" + ip);
        if (w != null && clock.millis() - w.startMs() < windowMs && w.count() >= max) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Juda ko'p so'rov. Birozdan so'ng qayta urinib ko'ring");
        }
    }

    /** Bitta hodisani qayd etadi (masalan, topilmagan kod). */
    public void record(String bucket, String ip, long windowMs) {
        long now = clock.millis();
        if (windows.size() > CLEANUP_THRESHOLD) {
            windows.entrySet().removeIf(e -> now - e.getValue().startMs() >= windowMs);
        }
        windows.merge(bucket + "|" + ip, new Window(now, 1),
                (old, ignored) -> now - old.startMs() >= windowMs ? new Window(now, 1)
                        : new Window(old.startMs(), old.count() + 1));
    }

    /**
     * Mijoz IP si. Teskari proksi ortida {@code X-Forwarded-For} ning OXIRGI qiymati (proksi
     * qo'shgani — soxtalashtirib bo'lmaydi), aks holda ulanish manzili.
     */
    public static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            String[] parts = forwarded.split(",");
            String last = parts[parts.length - 1].trim();
            if (!last.isEmpty() && last.length() <= 64) {
                return last;
            }
        }
        return request.getRemoteAddr();
    }
}
