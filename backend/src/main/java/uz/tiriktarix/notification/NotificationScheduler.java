package uz.tiriktarix.notification;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.notification.NotificationMessages.Message;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/**
 * Tungi bildirishnomalar (B29). Barchasi Toshkent vaqti bilan.
 *
 * <ul>
 *   <li>20:00 — «Muddat ertaga» (o'quvchiga, topshiriqni bajarmaganlarga) va
 *       «muddat o'tdi, N kishi bajarmadi» (o'qituvchiga, so'nggi 24 soatda tugaganlar);
 *   <li>dushanba 09:00 — o'tgan hafta xulosasi (kamida bitta sinov yechganlarga);
 *   <li>03:30 — 90 kundan eski bildirishnomalarni o'chirish.
 * </ul>
 *
 * <p>Takror: har bir yozuv «tur + havola + oxirgi 24 soat» bo'yicha tekshiriladi, shuning
 * uchun qayta ishga tushirish yoki qo'lda ikkinchi marta chaqirish nusxa yaratmaydi.
 * Bitta nusxa (replika) uchun mo'ljallangan: ikki replikada parallel ishlasa, tekshiruv
 * poygasi mumkin va nusxa chiqishi mumkin (pilotda bitta replika).
 */
@Component
public class NotificationScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationScheduler.class);

    static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    /** Shuncha kundan eski bildirishnomalar o'chiriladi. */
    static final int RETENTION_DAYS = 90;

    private final AssignmentService assignments;
    private final NotificationService notifications;
    private final NotificationRepository repository;
    private final LearnerProfileRepository profiles;

    public NotificationScheduler(AssignmentService assignments, NotificationService notifications,
                                 NotificationRepository repository, LearnerProfileRepository profiles) {
        this.assignments = assignments;
        this.notifications = notifications;
        this.repository = repository;
        this.profiles = profiles;
    }

    @Scheduled(cron = "0 0 20 * * *", zone = "Asia/Tashkent")
    public void dueTomorrow() {
        guarded("muddat ertaga", () -> dueTomorrow(ZonedDateTime.now(TASHKENT)));
    }

    @Scheduled(cron = "0 0 9 * * MON", zone = "Asia/Tashkent")
    public void weekSummary() {
        guarded("hafta yakuni", () -> weekSummary(ZonedDateTime.now(TASHKENT)));
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "Asia/Tashkent")
    public void cleanup() {
        guarded("tozalash", () -> cleanup(OffsetDateTime.now()));
    }

    /** Planlovchi oqimi yiqilmasin: xato jurnalga yoziladi, keyingi kun yana ishlaydi. */
    private static void guarded(String what, Runnable job) {
        try {
            job.run();
        } catch (RuntimeException e) {
            log.error("Bildirishnoma ishi bajarilmadi ({}): {}", what, e.toString(), e);
        }
    }

    /**
     * Ertangi muddatli topshiriqlar → bajarmaganlarga; bugun-kecha tugaganlar → o'qituvchiga.
     * {@code now} tashqaridan beriladi — sinov soatga bog'lanib qolmasin.
     */
    void dueTomorrow(ZonedDateTime now) {
        OffsetDateTime since = now.minusDays(1).toOffsetDateTime();

        ZonedDateTime tomorrow = now.toLocalDate().plusDays(1).atStartOfDay(TASHKENT);
        for (AssignmentService.Pending a : assignments.pendingDueBetween(
                tomorrow.toOffsetDateTime(), tomorrow.plusDays(1).toOffsetDateTime())) {
            Message m = NotificationMessages.dueTomorrow(a.assignmentId(), a.titleUz(), a.titleRu());
            for (Long profileId : a.profileIds()) {
                notifications.notifyPupilOnce(profileId, Notification.DUE_TOMORROW, m, since);
            }
        }

        // O'qituvchiga: muddati so'nggi 24 soatda o'tgan topshiriq — kim bajarmadi
        for (AssignmentService.Pending a : assignments.pendingDueBetween(
                now.minusDays(1).toOffsetDateTime(), now.toOffsetDateTime())) {
            if (a.profileIds().isEmpty()) continue;
            notifications.notifyTeacherOnce(a.teacherUserId(), Notification.TEACHER_OVERDUE,
                    NotificationMessages.overdue(a.classroomId(), a.assignmentId(), a.titleUz(), a.titleRu(),
                            a.profileIds().size()), since);
        }
    }

    /**
     * O'tgan 7 kunda sinov yechgan hisobli o'quvchilarga xulosa. O'qituvchi/admin
     * profillari va mehmonlar (hisobsiz) o'tkazib yuboriladi — ular qo'ng'iroqchani ko'rmaydi.
     */
    void weekSummary(ZonedDateTime now) {
        OffsetDateTime weekAgo = now.minusDays(7).toOffsetDateTime();
        OffsetDateTime since = now.minusDays(1).toOffsetDateTime();
        Map<Long, int[]> totals = new HashMap<>();
        for (Object[] row : repository.weekTotalsSince(weekAgo)) {
            totals.put((Long) row[0], new int[] {((Number) row[1]).intValue(), ((Number) row[2]).intValue()});
        }
        if (totals.isEmpty()) return;
        Set<Long> staff = new HashSet<>(profiles.staffProfileIds());
        for (LearnerProfile p : profiles.findAllById(totals.keySet())) {
            if (p.getUserId() == null || staff.contains(p.getId())) continue;
            int[] t = totals.get(p.getId());
            // Bir xil havola: takrorni rad etish faqat tur bo'yicha (bir kunda bitta xulosa)
            notifications.notifyPupilOnce(p.getId(), Notification.WEEK_SUMMARY,
                    NotificationMessages.weekSummary(t[0], t[1]), since);
        }
    }

    void cleanup(OffsetDateTime now) {
        int removed = repository.deleteByCreatedAtBefore(now.minusDays(RETENTION_DAYS));
        if (removed > 0) {
            log.info("Eski bildirishnomalar o'chirildi: {}", removed);
        }
    }
}
