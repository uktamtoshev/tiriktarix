export const meta = {
  name: 'tirik-tarix-sprint',
  description: 'Реализовать один спринт плана удобства Tirik Tarix: сборка фич волнами, проверка, ревью, исправления',
  phases: [
    { title: 'Build', detail: 'фичи спринта волнами по непересекающимся файлам' },
    { title: 'Verify', detail: 'tsc, eslint, vitest, mvn test — до зелёного' },
    { title: 'Review', detail: 'три ревьюера: корректность, UX/i18n, безопасность' },
    { title: 'Fix', detail: 'исправление замечаний и финальная проверка' },
  ],
}

const REPO = '/Users/macbookair2020/Desktop/all-in-1/PROJECTS/TIRIK TARIX'
const MVN = '/private/tmp/claude-502/-Users-macbookair2020-Desktop-all-in-1-PROJECTS-TIRIK-TARIX/b574ec66-b91a-4970-b5df-759e115f8a7f/scratchpad/mvn-locked.sh'
const { sprint, migrationStart, previousSummary } = args

const CONTEXT = `Проект: Tirik Tarix («Живая история») — бесплатная образовательная платформа по истории Узбекистана для школьников 10–16 лет и их учителей (tiriktarix.uz). Репозиторий: ${REPO}.
Фронтенд: frontend/ (Next.js 16 App Router, React 19, TypeScript, Tailwind 4, vitest). Детская часть в frontend/src/app/(shell)/ (qahramonlar — зал предков и чат, kutubxona — библиотека фактов, testlar — тесты, bellashuv — дуэли, voqealar, xaritalar, filmlar, davrlar/[code], profil, leaderboard, sinfim — мой класс, kirish/royxat, qurolxona — аватар). Панель учителя: frontend/src/app/oqituvchi/. Админка: frontend/src/app/admin/. Общие компоненты: frontend/src/components (Header.tsx, Mascot.tsx, QuizRunner.tsx, Flashcards.tsx, ui/*, teacher/*). Библиотеки: frontend/src/lib (api.ts — типы и api()/authApi(), teacher.ts — teacherApi и типы учителя, lang.tsx — Texts<T>/useT/useLang/currentLang, lite.tsx — лёгкий режим, quiz.ts, flashcards.ts, nav.ts).
Бэкенд: backend/ (Spring Boot 3.5, Java 25, JPA, Flyway-миграции в backend/src/main/resources/db/migration, PostgreSQL). Пакеты backend/src/main/java/uz/tiriktarix/: auth (SecurityConfig, JwtAuthFilter, AuthPrincipal, User), classroom (TeacherController, ClassroomController, ClassroomService, Classroom), quiz (QuizController, QuizService, QuizResult), chat, factcard, hero, era, event, film, map, duel, profile (LearnerProfile, ProfileController), leaderboard, avatar, stats, region, voice, owncard, upload, admin.
Двуязычие uz/ru: словари Texts<T> + useT. Дизайн «железо и золото»: тёмный фон (obsidian), золото (zar), пергамент (parchment); компоненты ui/Panel, Button, GateCard, SectionTitle, FilterChip, Toast, Badge, Container.
${previousSummary ? `Сделано в предыдущих спринтах (используй, не дублируй):\n${previousSummary}` : ''}`

const RULES_DEV = `Правила разработки (обязательны):
- Работай прямо в рабочем дереве ${REPO}. НИКАКИХ git-команд, меняющих состояние (commit, push, stash, checkout, reset, clean, add) — коммит сделает владелец. Можно git diff/status/log.
- НЕ запускай серверы (next dev, spring-boot:run), НЕ запускай next build / npm run build (сломает работающий dev-сервер), не трогай .next/ и target/ вручную, не удаляй чужие файлы, не используй rm -rf.
- Параллельно с тобой в этом же дереве работают другие агенты над ДРУГИМИ файлами. Правь только файлы из своего списка; если без правки общего файла (api.ts, teacher.ts, Header.tsx, globals.css, lang.tsx, ClassroomService.java, SecurityConfig.java и т. п.) не обойтись — делай минимальную правку и перечитай файл непосредственно перед Edit. Ошибки tsc/eslint в чужих файлах игнорируй — их чинит другой агент; свои файлы доведи до чистоты.
- Стиль проекта: комментарии и javadoc на узбекском (латиница), как в соседних файлах. Все тексты интерфейса двуязычные через Texts<T> + useT/useLang из frontend/src/lib/lang.tsx — и uz, и ru обязательны (uz — по умолчанию). Переиспользуй готовые ui-компоненты. Мобильная вёрстка (Tailwind; тап-зоны не меньше 44px), лёгкий режим (useLite — тяжёлые анимации выключать), доступность (aria-label, фокус, клавиатура).
- Бэкенд: records, switch expressions допустимы; новые Flyway-миграции только с номером из задания; эндпоинты учителя под /api/teacher/** (SecurityConfig даёт доступ TEACHER/ADMIN) и с проверкой, что класс принадлежит учителю (как в ClassroomService); ученические — через AuthPrincipal/clientId как в существующих контроллерах. Никаких новых внешних зависимостей без крайней необходимости.
- Проверки перед завершением. Frontend (cd "${REPO}/frontend"): npx tsc --noEmit (≈1–2 мин — запускай ОДИН раз в конце), npx eslint <только твои файлы>, npx vitest run <твои тесты> если добавлял. Backend (только если менял): "${MVN}" compile и "${MVN}" test — это обёртка над mvn -q с блокировкой, чтобы агенты не собирали backend одновременно; дождись её завершения (≈1–3 мин).
- Добавь тесты для чистой логики: vitest (как в frontend/src/lib/__tests__) и JUnit (как в backend/src/test).
- Не выдумывай исторические факты и не добавляй контент о личностях — задача про удобство интерфейса и механики. Нельзя: платные функции, реклама, внешние аккаунты, e-mail/SMS, WebSocket-сервер; HTTP-polling допустим.`

const FEATURE_SCHEMA = { type: 'object', properties: {
  done: { type: 'boolean' },
  filesChanged: { type: 'array', items: { type: 'string' } },
  summary: { type: 'string' },
  deviations: { type: 'string' },
  knownIssues: { type: 'string' },
  howToVerifyInBrowser: { type: 'string' },
}, required: ['done', 'filesChanged', 'summary', 'deviations', 'knownIssues', 'howToVerifyInBrowser'] }

const VERIFY_SCHEMA = { type: 'object', properties: {
  green: { type: 'boolean' },
  tsc: { type: 'string' }, eslint: { type: 'string' }, vitest: { type: 'string' }, mvn: { type: 'string' },
  fixed: { type: 'string' }, remaining: { type: 'string' },
}, required: ['green', 'tsc', 'eslint', 'vitest', 'mvn', 'fixed', 'remaining'] }

const FINDINGS_SCHEMA = { type: 'object', properties: {
  findings: { type: 'array', items: { type: 'object', properties: {
    file: { type: 'string' }, line: { type: 'integer' }, severity: { type: 'string', enum: ['high', 'medium', 'low'] },
    title: { type: 'string' }, detail: { type: 'string' }, fix: { type: 'string' },
  }, required: ['file', 'line', 'severity', 'title', 'detail', 'fix'] } },
}, required: ['findings'] }

/* ---------- Волны: фичи с непересекающимися файлами идут параллельно (не больше 3 в волне) ---------- */
function filesOf(f) { return new Set([...(f.frontendFiles || []), ...(f.backendFiles || []), ...(f.newFiles || [])]) }
let migration = migrationStart
const features = sprint.features.map(f => {
  const migrationFile = f.migrationNeeded ? `backend/src/main/resources/db/migration/V${migration++}__${f.migrationSlug || 'yangi_jadval'}.sql` : ''
  return { ...f, migrationFile }
})
const waves = []
for (const f of features) {
  const fs = filesOf(f)
  let placed = false
  for (const w of waves) {
    if (w.items.length >= 3) continue
    let conflict = false
    for (const x of fs) if (w.files.has(x)) { conflict = true; break }
    if (conflict) continue
    w.items.push(f); for (const x of fs) w.files.add(x); placed = true; break
  }
  if (!placed) waves.push({ items: [f], files: new Set(fs) })
}
log(`Спринт ${sprint.number} «${sprint.titleRu}»: ${features.length} фич в ${waves.length} волн(ах); миграции с V${migrationStart}`)

phase('Build')
const built = []
for (let i = 0; i < waves.length; i++) {
  const w = waves[i]
  log(`Волна ${i + 1}/${waves.length}: ${w.items.map(f => f.titleRu).join(' · ')}`)
  const out = await parallel(w.items.map(f => () => agent(`${CONTEXT}\n\n${RULES_DEV}\n\nТвоя задача — реализовать фичу спринта ${sprint.number} «${sprint.titleRu}» (цель спринта: ${sprint.goal}).\n\n=== ФИЧА ${f.id}: ${f.titleRu} / ${f.titleUz} (для: ${f.forWhom}) ===\nПолная спецификация с критериями приёмки, API, черновиком SQL, тестами и рисками — в файле ${sprint.dir}/${f.id}.md. Прочитай его целиком ПЕРВЫМ делом (обзор спринта — ${sprint.dir}/README.md). Спецификацию писал тех-лид по коду, но если реальный код отличается — следуй коду и опиши отступление в deviations.\n\nТвои файлы (frontend): ${(f.frontendFiles || []).join(', ') || '—'}\nТвои файлы (backend): ${(f.backendFiles || []).join(', ') || '—'}\nНовые файлы: ${(f.newFiles || []).filter(p => !/db\/migration\/V\d+__/.test(p)).join(', ') || '—'}\n${f.migrationFile ? `Миграция: создай файл ${f.migrationFile} (номер зарезервирован за тобой, не меняй его; черновик SQL — в спецификации). ВАЖНО: номера миграций V3xx, встречающиеся внутри файла спецификации, УСТАРЕЛИ — используй только этот номер; перед созданием убедись командой ls backend/src/main/resources/db/migration | sort -V | tail -3, что он свободен.` : 'Миграция не нужна — новых Flyway-файлов не создавай.'}\n\nСначала прочитай все перечисленные файлы и соседние, чтобы следовать существующим паттернам. Реализуй фичу полностью, по критериям приёмки, затем выполни проверки из правил. Верни отчёт по схеме.`, { label: `build:${f.id}`, phase: 'Build', schema: FEATURE_SCHEMA, effort: 'high' })))
  out.forEach((r, k) => built.push({ feature: w.items[k], result: r }))
}
const failed = built.filter(b => !b.result || !b.result.done)
log(`Сборка: ${built.length - failed.length}/${built.length} фич готово${failed.length ? `; не готово: ${failed.map(b => b.feature.id).join(', ')}` : ''}`)

phase('Verify')
const VERIFY_PROMPT = (round) => `${CONTEXT}\n\n${RULES_DEV}\n\nТы — интегратор спринта ${sprint.number} (раунд ${round}). В рабочем дереве лежат незакоммиченные изменения нескольких агентов (git status / git diff). Прогони ВСЕ проверки и доведи до зелёного: cd "${REPO}/frontend" && npx tsc --noEmit; npx eslint src; npx vitest run; затем backend: "${MVN}" test (обёртка над mvn -q test). Чини ошибки по существу (не отключай правила линтера, не удаляй тесты, не комментируй код), повторяй проверки, пока всё не станет зелёным или не исчерпаешь 3 попытки. Если фича явно недоделана и ломает сборку — доделай минимально по её спецификации (файлы ${sprint.dir}/<id>.md). Верни отчёт: green, вывод каждой проверки кратко, что починил, что осталось.\n\n=== ФИЧИ СПРИНТА (кратко) ===\n${JSON.stringify(features.map(f => ({ id: f.id, titleRu: f.titleRu, spec: `${sprint.dir}/${f.id}.md`, files: [...(f.frontendFiles || []), ...(f.backendFiles || []), ...(f.newFiles || [])] })))}\n\n=== ОТЧЁТЫ АГЕНТОВ ===\n${JSON.stringify(built.map(b => ({ id: b.feature.id, done: b.result && b.result.done, summary: b.result && b.result.summary, knownIssues: b.result && b.result.knownIssues })))}`
let verify = await agent(VERIFY_PROMPT(1), { label: 'verify:1', phase: 'Verify', schema: VERIFY_SCHEMA, effort: 'high' })
if (!verify || !verify.green) {
  log('Проверки не зелёные после 1-го раунда — второй интегратор')
  verify = await agent(VERIFY_PROMPT(2) + `\n\n=== ОТЧЁТ ПРЕДЫДУЩЕГО ИНТЕГРАТОРА ===\n${JSON.stringify(verify)}`, { label: 'verify:2', phase: 'Verify', schema: VERIFY_SCHEMA, effort: 'high' })
}
log(`Проверки: ${verify && verify.green ? 'зелёные' : 'НЕ зелёные'}`)

phase('Review')
const LENSES = [
  { key: 'correctness', text: 'корректность и баги: логика, состояния React (гидратация, эффекты, гонки запросов), обработка ошибок и пустых состояний, граничные случаи, N+1 и транзакции в JPA, корректность SQL-миграций (идемпотентность не нужна, но синтаксис PostgreSQL и совместимость с существующими таблицами обязательны)' },
  { key: 'ux-i18n', text: 'удобство и двуязычие: каждая новая строка интерфейса есть и на uz, и на ru (Texts<T>); тексты понятны детям 10–16 и учителям; мобильная вёрстка и тап-зоны; лёгкий режим; доступность (aria, фокус); единство дизайна «железо и золото» с остальным сайтом; отсутствие дублирования уже существующих экранов' },
  { key: 'security', text: 'безопасность и данные: проверка роли и принадлежности класса учителю в каждом новом эндпоинте; ученик не может читать чужие данные; нет SQL/XSS-инъекций; нет утечки персональных данных в публичные ответы; токены не попадают в URL; лимиты на размер входных данных' },
]
const reviews = (await parallel(LENSES.map(l => () => agent(`${CONTEXT}\n\nТы — ревьюер, фокус: ${l.text}. Изучи незакоммиченные изменения спринта ${sprint.number}: выполни cd "${REPO}" && git status --short && git diff, прочитай новые файлы целиком (git status покажет untracked). Сверь со спецификациями фич (файлы ${sprint.dir}/<id>.md, обзор — ${sprint.dir}/README.md) и с отчётами агентов ниже. Верни только РЕАЛЬНЫЕ проблемы (high — ломает функцию/безопасность; medium — заметно ухудшает опыт или нарушает правило uz/ru; low — косметика). Для каждой: точный файл и строка, суть, конкретное исправление. Ничего не правь сам.\n\n=== ФИЧИ ===\n${JSON.stringify(features.map(f => ({ id: f.id, titleRu: f.titleRu, spec: `${sprint.dir}/${f.id}.md` })))}\n\n=== ОТЧЁТЫ АГЕНТОВ ===\n${JSON.stringify(built.map(b => ({ id: b.feature.id, done: b.result && b.result.done, summary: b.result && b.result.summary, deviations: b.result && b.result.deviations, knownIssues: b.result && b.result.knownIssues })))}`, { label: `review:${l.key}`, phase: 'Review', schema: FINDINGS_SCHEMA, effort: 'high' })))).filter(Boolean)
const findings = reviews.flatMap(r => r.findings)
const important = findings.filter(f => f.severity !== 'low')
log(`Ревью: ${findings.length} замечаний, из них важных ${important.length}`)

phase('Fix')
let fixReport = null
if (important.length) {
  fixReport = await agent(`${CONTEXT}\n\n${RULES_DEV}\n\nТы — исправляющий. Ниже замечания трёх ревьюеров к незакоммиченным изменениям спринта ${sprint.number}. Исправь все high и medium (low — если дёшево). Если замечание ошибочно — не правь и объясни в remaining. После правок прогони полный набор проверок (tsc, eslint src, vitest, "${MVN}" test) и доведи до зелёного. Верни отчёт по схеме.\n\n=== ЗАМЕЧАНИЯ ===\n${JSON.stringify(important)}\n\n=== НИЗКИЕ (по желанию) ===\n${JSON.stringify(findings.filter(f => f.severity === 'low'))}`, { label: 'fix:findings', phase: 'Fix', schema: VERIFY_SCHEMA, effort: 'high' })
  log(`Исправления: ${fixReport && fixReport.green ? 'зелёные' : 'НЕ зелёные'}`)
}

return {
  sprint: sprint.number,
  titleRu: sprint.titleRu,
  migrationNext: migration,
  features: built.map(b => ({ id: b.feature.id, titleRu: b.feature.titleRu, migrationFile: b.feature.migrationFile, ...(b.result || { done: false, filesChanged: [], summary: 'агент не вернул результат', deviations: '', knownIssues: '', howToVerifyInBrowser: '' }) })),
  verify, findings, fixReport,
  green: !!((fixReport ? fixReport.green : (verify && verify.green))),
}
