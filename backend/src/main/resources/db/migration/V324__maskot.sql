-- Maskot: bola ro'yxatdan o'tganda o'ziga tanlaydigan rasm (ClassDojo
-- uslubidagi «monstr»). O'qituvchi sinf kartochkalarida bolani shu rasmdan
-- taniydi; qahramon (arxetip va jihozlar) o'z o'rnida qoladi — bu boshqa
-- narsa: qahramon o'ynaladi, maskot esa «mening belgim».
--
-- Katalog kodda (Mascots.java + lib/mascots.ts): rasmlar frontenddagi
-- fayllar, shuning uchun ro'yxat bazada emas. Rasmlar DiceBear ning CC0
-- uslublaridan (critters, clay, sprouts, moods, voxel-bot) — jamoat mulki.
--
-- Eski profillarda NULL: interfeys maskotsiz bolaga qahramonining boshini
-- ko'rsatadi, profilda esa «Maskot tanla» taklifi turadi.

ALTER TABLE learner_profiles ADD COLUMN mascot TEXT;
