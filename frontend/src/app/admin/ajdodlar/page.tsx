"use client";

import CrudPage, { CrudConfig } from "@/components/admin/CrudPage";
import { useEraHeroRefs } from "@/components/admin/useRefs";
import { Spinner, VerifiedPill } from "@/components/admin/ui";
import { formatYear } from "@/lib/admin";
import { useT } from "@/lib/lang";

/** Ruscha tarjimai hol maydonlari yorlig'i (V348) — sayt tiliga qarab. */
const RU_FIELDS = {
  uz: {
    name: "Ism (ru)",
    title: "Unvon (ru)",
    shortBio: "Qisqa tarjimai hol (ru)",
    caption: "Rasm izohi (ru)",
    bio: "Tarjimai hol (ru)",
    summary: "Qisqacha ma'lumot (ru, JSON)",
  },
  ru: {
    name: "Имя (ru)",
    title: "Титул (ru)",
    shortBio: "Краткая биография (ru)",
    caption: "Подпись к изображению (ru)",
    bio: "Биография (ru)",
    summary: "Краткая справка (ru, JSON)",
  },
  en: {
    name: "Name (ru)",
    title: "Title (ru)",
    shortBio: "Short biography (ru)",
    caption: "Image caption (ru)",
    bio: "Biography (ru)",
    summary: "Short summary (ru, JSON)",
  },
};

/** Ajdodlar — qahramonlar katalogi va ularning tarjimai hollari. */
export default function AdminHeroesPage() {
  const { eraOptions, eraName, ready } = useEraHeroRefs();
  const ruFields = useT(RU_FIELDS);

  if (!ready) return <Spinner />;

  const config: CrudConfig = {
    endpoint: "/api/admin/heroes",
    addLabel: "Предок",
    labelOf: (row) => String(row.nameUz ?? row.id),
    searchIn: (row) => `${row.slug} ${row.nameUz} ${row.titleUz ?? ""}`,
    fields: [
      { name: "slug", label: "Slug", required: true, hint: "amir-temur" },
      { name: "nameUz", label: "Имя", required: true },
      { name: "titleUz", label: "Титул", inTable: false },
      // Ruscha maydonlar formada bo'lmasa, har saqlashda server ularni tozalab yuborardi
      { name: "nameRu", label: ruFields.name, inTable: false, hint: "Пусто — показывается узбекский вариант" },
      { name: "titleRu", label: ruFields.title, inTable: false },
      {
        name: "eraId",
        label: "Эпоха",
        type: "select",
        options: eraOptions,
        render: (row) => eraName(row.eraId),
      },
      {
        name: "birthYear",
        label: "Год рождения",
        type: "number",
        inTable: false,
        hint: "До н.э. — отрицательным числом",
      },
      {
        name: "deathYear",
        label: "Год смерти",
        type: "number",
        required: true,
        hint: "Нужен для правила диалога «не знает событий после своей смерти»",
        render: (row) =>
          `${formatYear(row.birthYear as number | null)} – ${formatYear(row.deathYear as number | null)}`,
      },
      {
        name: "fameTier",
        label: "Уровень величия",
        type: "select",
        options: [
          { value: "S", label: "S — национальный символ" },
          { value: "A", label: "A — крупная фигура школьной программы" },
          { value: "B", label: "B — известен знатокам" },
          { value: "C", label: "C — остальные" },
        ],
        hint: "Определяет порядок в «Зале предков»: S выходит первым",
        render: (row) => `${String(row.fameTier ?? "C")} · ${String(row.fameScore ?? 0)}`,
      },
      {
        name: "fameScore",
        label: "Очки величия (0–100)",
        type: "number",
        inTable: false,
        hint: "Точный порядок внутри уровня — больше очков, выше в списке",
      },
      {
        name: "voiceGender",
        label: "Голос",
        type: "select",
        options: [
          { value: "MALE", label: "Мужской" },
          { value: "FEMALE", label: "Женский" },
        ],
        inTable: false,
        hint: "Женские предки говорят голосом TTS_MAIN, мужские — TTS_MALE. Пока мужской голос не подключён, мужчины молчат.",
      },
      { name: "portraitEmoji", label: "Эмодзи", inTable: false },
      { name: "greetingUz", label: "Приветствие", type: "textarea", rows: 2, inTable: false },
      { name: "bioUz", label: "Краткая биография", type: "textarea", rows: 3, inTable: false },
      { name: "bioRu", label: ruFields.shortBio, type: "textarea", rows: 3, inTable: false },
      {
        name: "onTopicKeywords",
        label: "Ключевые слова темы",
        type: "list",
        inTable: false,
        hint: "По одному слову в строке — чтобы определить, по теме ли вопрос",
      },
      {
        name: "portraitUrl",
        label: "Портрет (медальон)",
        type: "image",
        inTable: false,
        hint: "Загрузите файл или впишите адрес. JPEG, PNG или WebP, до 8 МБ.",
      },
      {
        name: "portraitFullUrl",
        label: "Портрет в полный рост",
        type: "image",
        inTable: false,
        hint: "Показывается в беседе. Пусто — возьмётся портрет медальона.",
      },
      {
        name: "portraitKind",
        label: "Тип изображения",
        type: "select",
        inTable: false,
        options: [
          { value: "PHOTO", label: "PHOTO — фотография" },
          { value: "MINIATURE", label: "MINIATURE — миниатюра эпохи" },
          { value: "ARTWORK", label: "ARTWORK — представление художника" },
        ],
        hint: "У средневекового предка не может быть «фотографии» — интерфейс говорит об этом прямо",
      },
      { name: "portraitCaptionUz", label: "Подпись к изображению", inTable: false },
      { name: "portraitCaptionRu", label: ruFields.caption, inTable: false },
      { name: "portraitSource", label: "Источник изображения", inTable: false },
      {
        name: "summaryUz",
        label: "Краткая справка (JSON)",
        type: "textarea",
        rows: 6,
        inTable: false,
        hint: 'Карточка под портретом в диалоге: {"rows":[{"label":"Kim bo\'lgan","value":"…"}],"source":"…"}',
      },
      {
        name: "biographyUz",
        label: "Страница биографии",
        type: "textarea",
        rows: 12,
        inTable: false,
        hint: "Блоки «## заголовок», [n] — ссылка на источник",
      },
      {
        name: "biographyRu",
        label: ruFields.bio,
        type: "textarea",
        rows: 12,
        inTable: false,
        hint: "Русский текст. Пусто — показывается узбекский. Та же структура: «## заголовок», [n]",
      },
      {
        name: "summaryRu",
        label: ruFields.summary,
        type: "textarea",
        rows: 6,
        inTable: false,
        hint: 'Тот же формат, что у справки выше: {"rows":[{"label":"…","value":"…"}],"source":"…"}',
      },
      {
        name: "biographySources",
        label: "Источники (JSON)",
        type: "textarea",
        rows: 3,
        inTable: false,
        hint: '[{"n":1,"title":"...","url":"..."}]',
      },
      {
        name: "biographyVerified",
        label: "Биография подтверждена",
        type: "checkbox",
        hint: "Методист вычитал",
        render: (row) => <VerifiedPill value={Boolean(row.biographyVerified)} />,
      },
    ],
    extraColumns: [
      {
        label: "Связанный контент",
        render: (row) => (
          <span className="text-[11px] text-dust">
            фактов: {String(row.factCards)} · вопросов: {String(row.quizQuestions)} ·{" "}
            диалогов: {String(row.conversations)}
          </span>
        ),
      },
    ],
  };

  return (
    <CrudPage
      title="Предки"
      subtitle="Каталог героев. Отметка подтверждения управляет надписью «текст на проверке у методиста» на странице биографии."
      config={config}
    />
  );
}
