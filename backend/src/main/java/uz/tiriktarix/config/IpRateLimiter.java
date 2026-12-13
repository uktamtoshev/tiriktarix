package uz.tiriktarix.config;

import jakarta.servlet.http.HttpServletRequest;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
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

    private static final Pattern IPV4 = Pattern.compile("\\d{1,3}(\\.\\d{1,3}){3}");
    private static final Pattern IPV6 = Pattern.compile("[0-9a-fA-F:.]*:[0-9a-fA-F:.]*");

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
     * Mijoz IP si. {@code X-Forwarded-For} ning OXIRGI qiymati (proksi qo'shgani) faqat so'rov
     * ishonchli proksidan — loopback yoki ichki tarmoq (Docker ko'prigi, nginx) manzilidan — kelganda
     * olinadi. Port tashqaridan to'g'ridan-to'g'ri ochiq bo'lsa, begona sarlavha har so'rovni yangi
     * «IP» ga aylantirib chegaralarni chetlab o'tardi — bunday holda ulanish manzili ishlatiladi.
     */
    public static String clientIp(HttpServletRequest request) {
        String remote = request.getRemoteAddr();
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank() && trustedProxy(remote)) {
            String[] parts = forwarded.split(",");
            String last = parts[parts.length - 1].trim();
            if (!last.isEmpty() && last.length() <= 64) {
                return last;
            }
        }
        return remote;
    }

    /** Ishonchli proksi: loopback, ichki (10/8, 172.16/12, 192.168/16, fc00::/7) yoki link-local manzil. */
    static boolean trustedProxy(String remoteAddr) {
        if (remoteAddr == null || remoteAddr.isBlank()) {
            return false;
        }
        String literal = remoteAddr.trim();
        if (IPV4.matcher(literal).matches()) {
            return trustedIpv4(literal.split("\\."));
        }
        // Faqat IPv6 literal: ':' li matnni getByName DNS ga yubormaydi (Java 17 — ofLiteral yo'q)
        if (!IPV6.matcher(literal).matches()) {
            return false;
        }
        try {
            InetAddress a = InetAddress.getByName(literal);
            if (a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress()) {
                return true;
            }
            // IPv6 unique local (fc00::/7) — isSiteLocalAddress uni qamramaydi
            byte[] b = a.getAddress();
            return b.length == 16 && (b[0] & 0xFE) == 0xFC;
        } catch (UnknownHostException | IllegalArgumentException e) {
            return false;
        }
    }

    private static boolean trustedIpv4(String[] parts) {
        int[] o = new int[4];
        for (int i = 0; i < 4; i++) {
            o[i] = Integer.parseInt(parts[i]);
            if (o[i] > 255) {
                return false;
            }
        }
        return o[0] == 127 || o[0] == 10 || (o[0] == 172 && o[1] >= 16 && o[1] <= 31)
                || (o[0] == 192 && o[1] == 168) || (o[0] == 169 && o[1] == 254);
    }
}
