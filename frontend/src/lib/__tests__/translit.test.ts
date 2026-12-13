import { describe, expect, it } from "vitest";
import { protect, stripProtection, toCyrillic, toYangi, translit, YANGI_LETTERS } from "@/lib/translit";

describe("toCyrillic — lotindan kirillga", () => {
  it("rus o'zlashmalari: ц, ь, brend + qo'shimcha (saytdagi matnlardan)", () => {
    expect(toCyrillic("stsenariy")).toBe("сценарий");
    expect(toCyrillic("ssenariylar")).toBe("сценарийлар");
    expect(toCyrillic("kontseptsiyaning")).toBe("концепциянинг");
    expect(toCyrillic("O'qituvchi paneliga o'tish")).toBe("Ўқитувчи панелига ўтиш");
    expect(toCyrillic("panelda va panelni")).toBe("панельда ва панельни");
    expect(toCyrillic("Bu filtr bo'yicha")).toBe("Бу фильтр бўйича");
    expect(toCyrillic("kompyuterdan")).toBe("компьютердан");
    expect(toCyrillic("tsentr, tsar, tsivilizatsiya")).toBe("центр, царь, цивилизация");
    expect(toCyrillic("batalyon")).toBe("батальон");
    expect(toCyrillic("YouTube'da ko'ring")).toBe("YouTube'да кўринг");
    expect(toCyrillic("e-mail yig'ilmaydi")).toBe("e-mail йиғилмайди");
    // oddiy `ts` ichki holatda o'zgarmaydi: o'tsang, ketsa
    expect(toCyrillic("o'tsang, ketsa")).toBe("ўтсанг, кетса");
  });

  it("oʻ, gʻ, sh, ch va oddiy harflarni o'giradi", () => {
    expect(toCyrillic("O'zbekiston tarixi")).toBe("Ўзбекистон тарихи");
    expect(toCyrillic("to'g'ri javob")).toBe("тўғри жавоб");
    expect(toCyrillic("Shahrisabz va Chirchiq")).toBe("Шаҳрисабз ва Чирчиқ");
    expect(toCyrillic("Buxoro, Xiva, Samarqand")).toBe("Бухоро, Хива, Самарқанд");
  });

  it("apostrofning hamma ko'rinishini bir xil tushunadi", () => {
    for (const a of ["'", "‘", "’", "ʻ", "`"]) {
      expect(toCyrillic(`o${a}g${a}il`)).toBe("ўғил");
    }
  });

  it("so'z boshida va unlidan keyin e → э, boshqa joyda е", () => {
    expect(toCyrillic("Erkin el")).toBe("Эркин эл");
    expect(toCyrillic("poema")).toBe("поэма");
    expect(toCyrillic("men keldim")).toBe("мен келдим");
    expect(toCyrillic("e-pochta")).toBe("э-почта");
  });

  it("ye, yo, yu, ya birikmalarini bitta harfga aylantiradi", () => {
    expect(toCyrillic("yer")).toBe("ер");
    expect(toCyrillic("Yetti yulduz")).toBe("Етти юлдуз");
    expect(toCyrillic("hayot")).toBe("ҳаёт");
    expect(toCyrillic("tayyor")).toBe("тайёр");
    expect(toCyrillic("daryo")).toBe("дарё");
    expect(toCyrillic("Yaxshi")).toBe("Яхши");
    expect(toCyrillic("Mirziyoyev")).toBe("Мирзиёев");
    expect(toCyrillic("premyera")).toBe("премьера");
  });

  it("yoʻ — bu y + oʻ, ё emas", () => {
    expect(toCyrillic("yo'l")).toBe("йўл");
    expect(toCyrillic("Yo'q")).toBe("Йўқ");
  });

  it("y unlidan oldin kelmasa й bo'ladi", () => {
    expect(toCyrillic("Navoiy")).toBe("Навоий");
    expect(toCyrillic("yil")).toBe("йил");
    expect(toCyrillic("keyin")).toBe("кейин");
  });

  it("ts: o'zlashmada ц, fe'l qo'shimchasida тс", () => {
    expect(toCyrillic("konstitutsiya")).toBe("конституция");
    expect(toCyrillic("revolyutsiya")).toBe("революция");
    expect(toCyrillic("aytsin")).toBe("айтсин");
    expect(toCyrillic("ketsa")).toBe("кетса");
    expect(toCyrillic("funksiya")).toBe("функция");
  });

  it("tutuq belgisi ъ bo'ladi, s'h esa сҳ", () => {
    expect(toCyrillic("ma'no")).toBe("маъно");
    expect(toCyrillic("san’at")).toBe("санъат");
    expect(toCyrillic("qal'a")).toBe("қалъа");
    expect(toCyrillic("E'lon")).toBe("Эълон");
    expect(toCyrillic("Is'hoq")).toBe("Исҳоқ");
    expect(toCyrillic("she'r")).toBe("шеър");
  });

  it("istisnolar lug'ati: mo'jiza, oylar, fransiya", () => {
    expect(toCyrillic("mo'jiza")).toBe("мўъжиза");
    expect(toCyrillic("Mo'tabar")).toBe("Мўътабар");
    expect(toCyrillic("21-oktabr")).toBe("21-октябрь");
    expect(toCyrillic("oktabrda")).toBe("октябрда");
    expect(toCyrillic("Fransiya")).toBe("Франция");
    expect(toCyrillic("filmlar")).toBe("фильмлар");
  });

  it("so'z oxiridagi gʻ ni taniydi, lekin -ng dan keyingi qo'shtirnoqni emas", () => {
    expect(toCyrillic("baland tog'.")).toBe("баланд тоғ.");
    expect(toCyrillic("'Temurning' davri")).toBe("'Темурнинг' даври");
    expect(toCyrillic("'Boburnoma' asari")).toBe("'Бобурнома' асари");
  });

  it("bosh harf va TO'LIQ BOSH harflarni saqlaydi", () => {
    expect(toCyrillic("KIRISH")).toBe("КИРИШ");
    expect(toCyrillic("SHAHAR CHETI")).toBe("ШАҲАР ЧЕТИ");
    expect(toCyrillic("Yoqub")).toBe("Ёқуб");
    expect(toCyrillic("U buyuk sarkarda edi")).toBe("У буюк саркарда эди");
  });

  it("rim raqamlari, qisqartmalar va brendlarga tegmaydi", () => {
    expect(toCyrillic("XIV asr")).toBe("XIV аср");
    expect(toCyrillic("XV–XVI asrlar")).toBe("XV–XVI асрлар");
    expect(toCyrillic("+50 XP oldingiz")).toBe("+50 XP олдингиз");
    expect(toCyrillic("PWA ilovasi")).toBe("PWA иловаси");
    expect(toCyrillic("Telegram orqali")).toBe("Telegram орқали");
    expect(toCyrillic("Wi-Fi yo'q")).toBe("Wi-Fi йўқ");
  });

  it("havola, e-pochta, kod va loginlarga tegmaydi", () => {
    expect(toCyrillic("Sayt: https://tiriktarix.uz/sinf?kod=AB12")).toBe("Сайт: https://tiriktarix.uz/sinf?kod=AB12");
    expect(toCyrillic("tiriktarix.uz saytida")).toBe("tiriktarix.uz сайтида");
    expect(toCyrillic("Yozing: salom@tiriktarix.uz")).toBe("Ёзинг: salom@tiriktarix.uz");
    expect(toCyrillic("Sinf kodi: K7M2QX")).toBe("Синф коди: K7M2QX");
    expect(toCyrillic("test_oquvchi kirdi")).toBe("test_oquvchi кирди");
    expect(toCyrillic("@tirik_bot")).toBe("@tirik_bot");
  });

  it("yolg'iz harf: variant belgisi qoladi, ism bosh harfi o'giriladi", () => {
    expect(toCyrillic("C varianti")).toBe("C варианти");
    expect(toCyrillic("7-A sinf")).toBe("7-A синф");
    expect(toCyrillic("Z. M. Bobur")).toBe("З. М. Бобур");
  });

  it("himoyalangan bo'lakni o'girmaydi va belgilarni olib tashlaydi", () => {
    expect(toCyrillic(`Salom, ${protect("Shohruh")}!`)).toBe("Салом, Shohruh!");
    expect(toCyrillic(`${protect("7-B sinf")} reytingi`)).toBe("7-B sinf рейтинги");
  });

  it("kirillcha va bo'sh matnni o'zgartirmaydi", () => {
    expect(toCyrillic("Привет, мир")).toBe("Привет, мир");
    expect(toCyrillic("")).toBe("");
    expect(toCyrillic("1336–1405")).toBe("1336–1405");
  });

  it("qayta o'girish natijani buzmaydi", () => {
    const once = toCyrillic("Amir Temur 1336-yilda Shahrisabzda tug'ilgan.");
    expect(once).toBe("Амир Темур 1336-йилда Шаҳрисабзда туғилган.");
    expect(toCyrillic(once)).toBe(once);
  });
});

describe("toYangi — yangi lotin (O'RQ-1184)", () => {
  it("to'rtta harfni almashtiradi", () => {
    expect(toYangi("O'zbekiston")).toBe("Özbekiston");
    expect(toYangi("to‘g‘ri")).toBe("töğri");
    expect(toYangi("Shahar cheti")).toBe("Şahar çeti");
    expect(toYangi("CHORSHANBA")).toBe("ÇORŞANBA");
  });

  it("ng ikki harf bo'lib qoladi, tutuq belgisi — ʼ", () => {
    expect(toYangi("yangi tong")).toBe("yangi tong");
    expect(toYangi("ma'no")).toBe("maʼno");
    expect(toYangi("san’at")).toBe("sanʼat");
  });

  it("s'h dagi ajratuvchi belgi kerak bo'lmay qoladi", () => {
    expect(toYangi("Is'hoq")).toBe("Ishoq");
  });

  it("so'z oxiridagi gʻ", () => {
    expect(toYangi("tog' va bog'")).toBe("toğ va boğ");
  });

  it("rim raqami, qisqartma, havola va himoyalangan bo'lakka tegmaydi", () => {
    expect(toYangi("XIV asr, +50 XP")).toBe("XIV asr, +50 XP");
    expect(toYangi("Chrome brauzeri")).toBe("Chrome brauzeri");
    expect(toYangi("https://tiriktarix.uz/shahar")).toBe("https://tiriktarix.uz/shahar");
    expect(toYangi(`${protect("Shohruh")} keldi, shoshiling`)).toBe("Shohruh keldi, şoşiling");
  });

  it("harflar jadvali bitta joyda", () => {
    expect(YANGI_LETTERS).toMatchObject({ "oʻ": "ö", "gʻ": "ğ", sh: "ş", ch: "ç" });
  });
});

describe("translit", () => {
  it("latn — matn o'zgarmaydi, himoya belgilari olinadi", () => {
    expect(translit(`Salom, ${protect("Ali")}`, "latn")).toBe("Salom, Ali");
    expect(translit("o'zbek", "latn")).toBe("o'zbek");
  });

  it("yozuv bo'yicha tanlaydi", () => {
    expect(translit("o'zbek", "cyrl")).toBe("ўзбек");
    expect(translit("o'zbek", "yangi")).toBe("özbek");
    expect(stripProtection(protect("x"))).toBe("x");
  });
});
