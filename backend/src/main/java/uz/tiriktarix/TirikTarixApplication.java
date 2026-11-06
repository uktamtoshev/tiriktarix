package uz.tiriktarix;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
// Tungi bildirishnomalar va tozalash (B29)
@EnableScheduling
public class TirikTarixApplication {

    public static void main(String[] args) {
        SpringApplication.run(TirikTarixApplication.class, args);
    }
}
