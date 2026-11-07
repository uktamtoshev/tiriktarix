package uz.tiriktarix.classroom;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * O'qituvchining bitta maqtovi (V346): bolaga yuborilgan stiker. {@code seenAt} — bola
 * «xat»ni ochgan payt, {@code thankedAt} — «Rahmat» bosgan payt. Bola faqat shu ikkitasini
 * o'zgartira oladi; matn va XP yozilgandan keyin o'zgarmaydi.
 */
@Entity
@Table(name = "teacher_awards")
public class TeacherAward {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long teacherUserId;

    private Long profileId;

    private Long classroomId;

    private String skillCode;

    private int xp;

    private String textUz;

    private OffsetDateTime createdAt;

    private OffsetDateTime seenAt;

    private OffsetDateTime thankedAt;

    protected TeacherAward() {
    }

    public TeacherAward(Long teacherUserId, Long profileId, Long classroomId, AwardSkill skill,
                        String textUz, OffsetDateTime createdAt) {
        this.teacherUserId = teacherUserId;
        this.profileId = profileId;
        this.classroomId = classroomId;
        this.skillCode = skill.name();
        this.xp = skill.xp();
        this.textUz = textUz;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getTeacherUserId() {
        return teacherUserId;
    }

    public Long getProfileId() {
        return profileId;
    }

    public Long getClassroomId() {
        return classroomId;
    }

    public String getSkillCode() {
        return skillCode;
    }

    public int getXp() {
        return xp;
    }

    public String getTextUz() {
        return textUz;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getSeenAt() {
        return seenAt;
    }

    public OffsetDateTime getThankedAt() {
        return thankedAt;
    }

    /** Birinchi ochilish vaqti saqlanadi: takroriy ochish uni o'zgartirmaydi. */
    public void markSeen(OffsetDateTime now) {
        if (seenAt == null) {
            seenAt = now;
        }
    }

    /** «Rahmat»: xatni ochmagan bola ham javob bera olmaydi, ochilgan deb hisoblanadi. */
    public void markThanked(OffsetDateTime now) {
        markSeen(now);
        if (thankedAt == null) {
            thankedAt = now;
        }
    }
}
