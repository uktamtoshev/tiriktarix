package uz.tiriktarix.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Bearer tokenni o'qib, SecurityContext ga AuthPrincipal ni qo'yadi.
 *
 * <p>O'qituvchi va admin tokenlari (rol USER emas) bazadagi joriy rol bilan solishtiriladi
 * ({@value #ROLE_TTL_MS} ms kesh): admin o'qituvchini pasaytirsa yoki hisobni o'chirsa, eski
 * token 30 kun davomida /api/teacher/** ga (bolalarning ismlari, parol tiklash) kirishda
 * qolmaydi. Hisob o'chirilgan — token e'tiborga olinmaydi; rol o'zgargan — bazadagi rol ishlaydi.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    static final long ROLE_TTL_MS = 30_000L;

    /** Bazadagi rol keshi: {@code role == null} — hisob yo'q; validAfterSec — tokenlar bekor qilingan vaqt. */
    private record CachedRole(String role, long atMs, Long validAfterSec) {
    }

    private final JwtService jwtService;
    /** null — eski sinovlar: rol tokendan olinadi. */
    private final UserRepository users;
    private final Clock clock;
    private final ConcurrentHashMap<Long, CachedRole> roles = new ConcurrentHashMap<>();

    public JwtAuthFilter(JwtService jwtService) {
        this(jwtService, null, Clock.systemUTC());
    }

    @Autowired
    public JwtAuthFilter(JwtService jwtService, UserRepository users) {
        this(jwtService, users, Clock.systemUTC());
    }

    JwtAuthFilter(JwtService jwtService, UserRepository users, Clock clock) {
        this.jwtService = jwtService;
        this.users = users;
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            JwtService.Parsed parsed = jwtService.parse(header.substring(7));
            String role = parsed == null ? null : effectiveRole(parsed);
            if (role != null) {
                var principal = new AuthPrincipal(parsed.userId(), parsed.clientId(), role);
                // Spring Security «ROLE_» prefiksini o'zi qo'shmaydi — hasRole("ADMIN")
                // aynan ROLE_ADMIN vakolatini qidiradi.
                var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role));
                var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        chain.doFilter(request, response);
    }

    /**
     * Amaldagi rol: yuqori rol — bazadagi joriy rol (keshlangan); hamma tokenlar uchun —
     * parol boshqa kishi tomonidan tiklangandan keyin berilmagan token rad etiladi.
     * {@code null} — hisob o'chirilgan yoki token bekor qilingan, e'tiborga olinmaydi.
     */
    String effectiveRole(JwtService.Parsed parsed) {
        String claimed = parsed.role();
        if (users == null || parsed.userId() == null) {
            return claimed;
        }
        long now = clock.millis();
        CachedRole cached = roles.get(parsed.userId());
        if (cached == null || now - cached.atMs() >= ROLE_TTL_MS) {
            Optional<User> user = users.findById(parsed.userId());
            cached = new CachedRole(user.map(User::getRole).orElse(null), now,
                    user.map(User::getTokensValidAfter).map(t -> t.toEpochSecond()).orElse(null));
            if (roles.size() > 10_000) {
                roles.clear();
            }
            roles.put(parsed.userId(), cached);
        }
        if (cached.validAfterSec() != null
                && (parsed.issuedAtSec() == null || parsed.issuedAtSec() < cached.validAfterSec())) {
            return null;
        }
        // Hisob o'chirilgan (bazada qator yo'q; User.getRole() hech qachon null emas) — har qanday
        // token rad etiladi: aks holda o'chirilgan bolaning tokeni 30 kun /api/me/** va sinfga
        // kiraverardi. Oddiy (USER) token o'z rolida qoladi; yuqori rol — bazadagi joriy rol.
        if (cached.role() == null) {
            return null;
        }
        return User.ROLE_USER.equals(claimed) ? claimed : cached.role();
    }
}
