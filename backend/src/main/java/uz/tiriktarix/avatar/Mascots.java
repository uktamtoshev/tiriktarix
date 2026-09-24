package uz.tiriktarix.avatar;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Maskot katalogi — bola ro'yxatdan o'tganda o'ziga tanlaydigan rasm
 * (ClassDojo dagi «monstr» kabi). Rasmlarning o'zi frontendda
 * (`public/mascots/{code}.svg`), bu yerda faqat QAYSI kodlar borligi.
 *
 * <p>MANBA VA LITSENZIYA. Rasmlar DiceBear (dicebear.com) ning CC0 1.0
 * (jamoat mulki) uslublaridan olingan: «critters», «clay», «sprouts»,
 * «moods», «voxel-bot». CC0 — ishlatish, o'zgartirish va tarqatish uchun
 * ruxsat ham, muallifni ko'rsatish ham talab qilinmaydi. CC BY uslublar
 * («fun-emoji», «adventurer») ATAYLAB olinmadi.
 *
 * <p>Kod shakli: {@code <oila>-<NN>}. Oila va nechtaligi shu yerda va
 * {@code lib/mascots.ts} da bir xil — yangi rasm qo'shilsa, ikkalasini ham
 * yangilash kerak, aks holda bola tanlay olmaydigan (yoki server rad etadigan)
 * kod paydo bo'ladi.
 */
public final class Mascots {

    /** Oila → shu oiladagi rasmlar soni (fayllar 01 dan boshlab raqamlangan). */
    static final Map<String, Integer> FAMILIES = Map.of(
            "critter", 20,
            "clay", 12,
            "sprout", 8,
            "mood", 6,
            "bot", 4);

    private static final Pattern CODE = Pattern.compile("^([a-z]+)-(\\d{2})$");

    private Mascots() {
    }

    /** Katalogdagi kodmi. {@code null} — «maskotsiz», bu ham joiz (eski profillar). */
    public static boolean isValid(String code) {
        if (code == null) return false;
        Matcher m = CODE.matcher(code);
        if (!m.matches()) return false;
        Integer count = FAMILIES.get(m.group(1));
        int n = Integer.parseInt(m.group(2));
        return count != null && n >= 1 && n <= count;
    }

    /** Jami rasmlar soni — testda katalog kutilgan hajmda ekanini tekshirish uchun. */
    static int total() {
        return FAMILIES.values().stream().mapToInt(Integer::intValue).sum();
    }
}
