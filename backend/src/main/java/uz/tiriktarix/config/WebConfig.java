package uz.tiriktarix.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AppProperties properties;

    public WebConfig(AppProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addCorsMappings(@NonNull CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(properties.cors().allowedOrigins().split(","))
                // PATCH ham kerak: avatar sozlamalari va panelning qisman
                // yangilanishlari shu usul bilan yuboriladi.
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                // Mijoz faqat shu ikki sarlavhani yuboradi (api.ts jsonHeaders): ro'yxat aniq
                // berilsa preflight javobi ham aniq va keshlanadi.
                .allowedHeaders("Content-Type", "Authorization")
                // Preflight bir soatga keshlanadi — kuchsiz tarmoqda har GET oldidan
                // OPTIONS yurmaydi (B44).
                .maxAge(3600);
    }
}
