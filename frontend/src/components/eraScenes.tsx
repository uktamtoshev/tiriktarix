/**
 * Davr manzaralari — Xazina fonida ko'rinadigan SVG sahnalar.
 *
 * Bola «Qadimgi davr» filtrini bossa, orqada g'or va gulxan atrofidagi
 * odamlar paydo bo'ladi; «Temuriylar» — Registon peshtoqi va gumbazlar,
 * «XX asr» — zavod mo'rilari va paxta dalasi. Hammasi vektor va kod bilan
 * chizilgan: rasm yuklanmaydi, litsenziya masalasi yo'q, sust internetda
 * ham darrov ochiladi. Ranglar «Temir va zar» tizimidan: qora-ko'k tosh,
 * zar yorug'lik, feruza gumbaz.
 *
 * Har bir sahna 1600×900 maydonda chiziladi va ekranni «slice» bilan
 * to'ldiradi. Bir vaqtda ikkita sahna (eskisi so'nadi, yangisi yonadi)
 * turishi mumkin — shuning uchun gradient id'lari `id` prefiksi bilan.
 */

import { ReactNode } from "react";
import { DEFAULT_SCENE, sceneKeyFor, type SceneKey } from "@/lib/eraSceneKey";

const INK = "#05070b";
const INK2 = "#0f141f";
const INK3 = "#1a2130";
const ZAR = "#c8a247";
const ZAR_BRIGHT = "#f3d98b";
const ZAR_DEEP = "#7a5f1c";
const FERUZA = "#2e8a87";
const FERUZA_BRIGHT = "#4fc7c2";
const MARBLE = "#f7f2e6";
const QON = "#9b2e22";

/** Sahnani yuqoriga surish (birlik). Frame ichida qo'llanadi. */
const LIFT = 170;

type SceneProps = { id: string };
type Scene = (p: SceneProps) => ReactNode;

/* ---------- Umumiy bo'laklar ---------- */

/** Deterministik «tasodif» — har chizilishda yulduzlar bir joyda turadi. */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function Frame({
  id,
  sky,
  children,
}: {
  id: string;
  sky: [string, string, string?];
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          {sky[2] && <stop offset="0.55" stopColor={sky[2]} />}
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={ZAR_BRIGHT} stopOpacity="0.55" />
          <stop offset="0.4" stopColor={ZAR} stopOpacity="0.22" />
          <stop offset="1" stopColor={ZAR} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id}-sky)`} />
      {/* Sahna LIFT birlik yuqoriga suriladi: ufq (y≈700) ekranning
          yuqori yarmiga tushadi va kartochkalar ostida qolmaydi. Yer
          bo'laklari shu sababli 1200 gacha chiziladi. */}
      <g transform={`translate(0 ${-LIFT})`}>{children}</g>
    </svg>
  );
}

function Stars({
  seed,
  n,
  yMax = 500,
  fill = MARBLE,
}: {
  seed: number;
  n: number;
  yMax?: number;
  fill?: string;
}) {
  const r = rand(seed);
  const pts = Array.from({ length: n }, () => ({
    x: r() * 1600,
    y: r() * yMax,
    s: 0.6 + r() * 1.3,
    o: 0.2 + r() * 0.6,
  }));
  return (
    <g fill={fill}>
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.s} opacity={p.o} />
      ))}
    </g>
  );
}

/** Zar yog'du — gulxan, chiroq, quyosh atrofidagi yorug'lik. */
function Glow({
  id,
  x,
  y,
  r,
  opacity = 1,
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  opacity?: number;
}) {
  return (
    <circle cx={x} cy={y} r={r} fill={`url(#${id}-glow)`} opacity={opacity} />
  );
}

/** Tik turgan odam silueti. Oyoqlari (x, y) nuqtada, bo'yi h. */
function Person({
  x,
  y,
  h,
  fill = INK,
  flip = false,
  arms = "down",
}: {
  x: number;
  y: number;
  h: number;
  fill?: string;
  flip?: boolean;
  arms?: "down" | "up" | "spear" | "book";
}) {
  const k = h / 100;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}
      fill={fill}
    >
      <circle cx="0" cy="-89" r="11" />
      <path d="M-15,-75 Q0,-81 15,-75 L19,-42 L13,-40 L12,-8 L15,0 L4,0 L2,-30 L-2,-30 L-4,0 L-15,0 L-12,-8 L-13,-40 L-19,-42 Z" />
      {arms === "up" && (
        <path d="M14,-70 L26,-98 L31,-96 L21,-66 Z M-14,-70 L-26,-98 L-31,-96 L-21,-66 Z" />
      )}
      {arms === "spear" && (
        <>
          <path d="M14,-72 L30,-60 L28,-55 L12,-64 Z" />
          <rect x="27" y="-118" width="3.5" height="118" />
          <path d="M28.7,-132 L34,-116 L23.5,-116 Z" />
        </>
      )}
      {arms === "book" && (
        <path
          d="M-16,-62 L16,-62 L14,-48 L-14,-48 Z"
          fill={ZAR}
          opacity="0.85"
        />
      )}
    </g>
  );
}

/** O'tirgan odam — gulxan, dars, dam olish. */
function Seated({
  x,
  y,
  h,
  fill = INK,
  flip = false,
}: {
  x: number;
  y: number;
  h: number;
  fill?: string;
  flip?: boolean;
}) {
  const k = h / 60;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}
      fill={fill}
    >
      <circle cx="0" cy="-50" r="9.5" />
      <path d="M-19,0 Q-22,-28 -12,-38 Q0,-44 12,-38 Q22,-28 19,0 Z" />
      <path d="M-30,0 Q-30,-14 -14,-16 L-6,0 Z" />
      <path d="M30,0 Q30,-14 14,-16 L6,0 Z" />
    </g>
  );
}

/** Tuya — ipak yo'li karvoni. Uzunligi ~100 birlik, oyoq uchi (x, y). */
function Camel({
  x,
  y,
  s = 1,
  fill = INK,
  flip = false,
}: {
  x: number;
  y: number;
  s?: number;
  fill?: string;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}
      fill={fill}
    >
      <path d="M8,-30 C4,-44 12,-52 20,-46 C28,-60 44,-60 52,-48 C60,-58 76,-56 82,-44 L84,-40 L86,-66 Q88,-74 94,-72 L104,-76 Q108,-72 104,-68 L96,-64 L92,-58 L92,-38 L88,-30 L88,-6 L82,-6 L80,-28 L64,-30 L62,-6 L56,-6 L54,-30 L34,-30 L32,-6 L26,-6 L24,-30 L14,-30 L12,-6 L6,-6 L6,-28 Z" />
      <path d="M8,-30 L2,-12 L6,-6" />
    </g>
  );
}

/** Otliq — kamon bilan yoki kamonsiz. Uzunligi ~100 birlik. */
function Rider({
  x,
  y,
  s = 1,
  fill = INK,
  flip = false,
  bow = false,
}: {
  x: number;
  y: number;
  s?: number;
  fill?: string;
  flip?: boolean;
  bow?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}
      fill={fill}
    >
      {/* ot */}
      <path d="M14,-50 Q8,-62 20,-64 L60,-64 Q78,-64 84,-52 L90,-72 L94,-86 L99,-84 L100,-70 L96,-52 L94,-34 L96,-6 L90,-6 L88,-32 L80,-36 L70,-34 L72,-6 L66,-6 L62,-34 L40,-34 L36,-6 L30,-6 L32,-34 L22,-36 L18,-32 L12,-6 L6,-6 L10,-36 Q6,-48 14,-50 Z" />
      <path d="M14,-50 Q0,-44 -6,-30 Q-2,-40 12,-42 Z" />
      {/* chavandoz */}
      <circle cx="50" cy="-98" r="8" />
      <path d="M40,-66 L43,-90 Q50,-94 57,-90 L60,-66 Z" />
      {bow ? (
        <>
          <path d="M57,-88 L78,-92 L79,-88 L58,-83 Z" />
          <path
            d="M80,-112 Q96,-90 80,-68"
            fill="none"
            stroke={fill}
            strokeWidth="3"
          />
          <path d="M80,-112 L80,-68" stroke={fill} strokeWidth="1.5" />
        </>
      ) : (
        <path d="M57,-88 L70,-80 L68,-76 L56,-82 Z" />
      )}
    </g>
  );
}

/** Piyoz yoki sharq gumbazi: poydevori (cx, baseY), eni w, balandligi h. */
function Dome({
  cx,
  baseY,
  w,
  h,
  fill = INK2,
  onion = false,
}: {
  cx: number;
  baseY: number;
  w: number;
  h: number;
  fill?: string;
  onion?: boolean;
}) {
  const r = w / 2;
  const d = onion
    ? `M${cx - r * 0.7},${baseY} C${cx - r * 1.15},${baseY - h * 0.55} ${cx - r * 0.25},${baseY - h * 0.75} ${cx},${baseY - h} C${cx + r * 0.25},${baseY - h * 0.75} ${cx + r * 1.15},${baseY - h * 0.55} ${cx + r * 0.7},${baseY} Z`
    : `M${cx - r},${baseY} C${cx - r},${baseY - h * 0.85} ${cx - r * 0.35},${baseY - h} ${cx},${baseY - h} C${cx + r * 0.35},${baseY - h} ${cx + r},${baseY - h * 0.85} ${cx + r},${baseY} Z`;
  return <path d={d} fill={fill} />;
}

/** Minora — pastga kengaygan ustun, tepasida fonar. */
function Minaret({
  x,
  baseY,
  h,
  w = 34,
  fill = INK2,
}: {
  x: number;
  baseY: number;
  h: number;
  w?: number;
  fill?: string;
}) {
  return (
    <g fill={fill}>
      <path
        d={`M${x - w / 2},${baseY} L${x - w * 0.34},${baseY - h} L${x + w * 0.34},${baseY - h} L${x + w / 2},${baseY} Z`}
      />
      <rect x={x - w * 0.5} y={baseY - h - 10} width={w} height={12} />
      <path
        d={`M${x - w * 0.36},${baseY - h - 10} L${x},${baseY - h - w * 0.9} L${x + w * 0.36},${baseY - h - 10} Z`}
      />
    </g>
  );
}

/** Tishli devor (qal'a, kreml). */
function Wall({
  x,
  y,
  w,
  h,
  tooth = 22,
  fill = INK2,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  tooth?: number;
  fill?: string;
}) {
  const n = Math.floor(w / (tooth * 2));
  return (
    <g fill={fill}>
      <rect x={x} y={y} width={w} height={h} />
      {Array.from({ length: n + 1 }, (_, i) => (
        <rect
          key={i}
          x={x + i * tooth * 2}
          y={y - tooth * 0.8}
          width={tooth}
          height={tooth}
        />
      ))}
    </g>
  );
}

function Ground({
  y,
  fill = INK,
  children,
}: {
  y: number;
  fill?: string;
  children?: ReactNode;
}) {
  return (
    <>
      <rect x="0" y={y} width="1600" height={1200 - y} fill={fill} />
      {children}
    </>
  );
}

/** Uzoqdagi tog'lar. */
function Hills({
  y,
  fill,
  amp = 60,
  seed = 3,
}: {
  y: number;
  fill: string;
  amp?: number;
  seed?: number;
}) {
  const r = rand(seed);
  let d = `M0,1200 L0,${y}`;
  for (let x = 0; x <= 1600; x += 160) {
    const c1 = x + 60;
    const c2 = x + 100;
    const yy = y - r() * amp;
    d += ` C${c1},${y - r() * amp} ${c2},${yy} ${x + 160},${y - r() * amp * 0.5}`;
  }
  d += " L1600,1200 Z";
  return <path d={d} fill={fill} />;
}

/* ---------- Old plan: ekranning pastki chekkasidagi yirik siluetlar ---------- */

type FgKind = "person" | "spear" | "book" | "up" | "camel" | "rider" | "bow";
/** Old plan rangi — yerdan (INK) sal ochroq, shunda siluet o'qiladi. */
const FG = "#161d2b";

/**
 * Ekranning ikki chetida, pastki qirraga yaqin turgan yirik siluetlar.
 * Ular sahnaga chuqurlik beradi va kartochkalar ostidagi «bo'sh» yerni
 * to'ldiradi: kartochkalar markazda, chetlar esa ko'rinib turadi.
 * Oyoqlari qirradan biroz pastda (y=1000 - LIFT) — tomoshabin yonida.
 */
function Foreground({ left, right }: { left: FgKind; right: FgKind }) {
  const y = 1000;
  const draw = (kind: FgKind, x: number, flip: boolean) => {
    switch (kind) {
      case "camel":
        return (
          <Camel
            x={flip ? x + 130 : x - 130}
            y={y}
            s={2.4}
            fill={FG}
            flip={flip}
          />
        );
      case "rider":
        return (
          <Rider
            x={flip ? x + 120 : x - 120}
            y={y}
            s={2.2}
            fill={FG}
            flip={flip}
          />
        );
      case "bow":
        return (
          <Rider
            x={flip ? x + 120 : x - 120}
            y={y}
            s={2.2}
            fill={FG}
            flip={flip}
            bow
          />
        );
      case "spear":
        return (
          <Person x={x} y={y} h={300} fill={FG} flip={flip} arms="spear" />
        );
      case "book":
        return <Person x={x} y={y} h={300} fill={FG} flip={flip} arms="book" />;
      case "up":
        return <Person x={x} y={y} h={300} fill={FG} flip={flip} arms="up" />;
      default:
        return <Person x={x} y={y} h={300} fill={FG} flip={flip} />;
    }
  };
  return (
    <g>
      {draw(left, 170, false)}
      {draw(right, 1430, true)}
    </g>
  );
}

/* ---------- O'zbekiston tarixi ---------- */

/** Qadimgi davr — g'or, gulxan, tosh devordagi ov rasmlari (Zarautsoy). */
const Qadimgi: Scene = ({ id }) => {
  const r = rand(11);
  const hands = Array.from({ length: 7 }, () => ({
    x: 120 + r() * 300,
    y: 330 + r() * 240,
    s: 0.7 + r() * 0.5,
  }));
  return (
    <Frame id={id} sky={["#0b1226", "#151d33"]}>
      <Stars seed={1} n={70} yMax={520} />
      <circle cx="1000" cy="330" r="34" fill={MARBLE} opacity="0.75" />
      <circle cx="988" cy="320" r="30" fill="#151d33" opacity="0.9" />
      {/* g'or og'zi: tosh butun ekranni qoplaydi, o'rtasida notekis tuynuk */}
      <path
        fillRule="evenodd"
        fill={INK}
        d="M0,0 H1600 V1200 H0 Z M560,120 C640,60 760,50 840,80 C930,50 1040,70 1090,140 C1140,200 1130,290 1160,360 C1200,440 1180,540 1120,620 C1060,700 940,720 800,700 C680,690 600,640 540,560 C480,470 500,380 530,300 C500,220 510,160 560,120 Z"
      />
      <path
        fill={INK2}
        opacity="0.9"
        d="M0,0 H480 C470,120 520,180 500,260 C470,330 440,400 470,480 C500,560 560,620 600,700 C640,780 620,860 640,1200 H0 Z M1600,0 H1180 C1200,100 1150,200 1200,260 C1260,330 1290,420 1250,500 C1220,580 1170,640 1160,720 C1150,800 1180,860 1180,1200 H1600 Z"
      />
      {/* qoya rasmlari — qo'l izlari va ovchi bilan buqa */}
      <g fill="#a2622b" opacity="0.55">
        {hands.map((h, i) => (
          <g key={i} transform={`translate(${h.x} ${h.y}) scale(${h.s})`}>
            <ellipse cx="0" cy="8" rx="13" ry="16" />
            <rect x="-14" y="-16" width="5" height="22" rx="2.5" />
            <rect x="-7" y="-22" width="5" height="28" rx="2.5" />
            <rect x="0" y="-24" width="5" height="30" rx="2.5" />
            <rect x="7" y="-20" width="5" height="26" rx="2.5" />
            <rect
              x="12"
              y="-6"
              width="5"
              height="16"
              rx="2.5"
              transform="rotate(-30 14 2)"
            />
          </g>
        ))}
        <g transform="translate(1280 330) scale(1.4)">
          <path d="M0,0 L10,-24 L34,-26 L62,-18 L70,-30 L78,-28 L72,-12 L74,4 L66,4 L60,-6 L40,-4 L34,6 L26,6 L28,-4 L12,-2 L8,6 L0,6 Z" />
          <path d="M60,-26 L52,-40 L56,-42 L66,-28 Z M72,-30 L82,-44 L86,-40 L78,-26 Z" />
        </g>
        <g transform="translate(1230 420) scale(0.9)">
          <Person x={0} y={40} h={60} fill="#a2622b" arms="spear" />
        </g>
      </g>
      {/* gulxan va odamlar */}
      <Ground y={720} fill={INK2}>
        {/* gulxan chap qanotda — sarlavha markazda, u yer bo'sh qoladi */}
        <g transform="translate(-430 0)">
          <Glow id={id} x={800} y={700} r={330} />
          <path
            d="M770,720 Q780,690 800,660 Q808,690 830,720 Z"
            fill={ZAR}
            opacity="0.85"
          />
          <path
            d="M785,720 Q795,700 800,678 Q805,700 815,720 Z"
            fill={ZAR_BRIGHT}
          />
          <rect x="770" y="716" width="60" height="6" rx="3" fill={INK} />
          <Seated x={690} y={735} h={70} />
          <Seated x={905} y={735} h={72} flip />
          <Seated x={770} y={775} h={82} />
          <Seated x={860} y={780} h={80} flip />
          <Person x={620} y={770} h={130} arms="spear" />
          <Person x={990} y={772} h={124} flip arms="up" />
        </g>
        <Person x={1180} y={760} h={120} arms="spear" flip />
        <Person x={1290} y={766} h={110} arms="up" />
      </Ground>
      <Foreground left="spear" right="up" />
    </Frame>
  );
};

/** Antik davr — yunon ustunlari, Kushon ibodatxonasi, ipak yo'li karvoni. */
const Antik: Scene = ({ id }) => (
  <Frame id={id} sky={["#1a1626", "#4a2c26", "#2a1e2e"]}>
    <Stars seed={7} n={30} yMax={300} />
    <Glow id={id} x={1220} y={560} r={420} opacity={0.8} />
    <circle cx="1220" cy="580" r="70" fill={ZAR} opacity="0.75" />
    <Hills y={600} fill="#1a1522" amp={90} seed={5} />
    <Hills y={650} fill={INK2} amp={40} seed={9} />
    {/* ibodatxona */}
    <g fill={INK}>
      <rect x="150" y="380" width="520" height="16" />
      <path d="M130,380 L410,300 L690,380 Z" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i}>
          <rect x={185 + i * 78} y={396} width={28} height={250} />
          <rect x={178 + i * 78} y={396} width={42} height={12} />
          <rect x={178 + i * 78} y={640} width={42} height={12} />
        </g>
      ))}
      <rect x="140" y="650" width="540" height="20" />
      <rect x="120" y="670" width="580" height="20" />
    </g>
    <Ground y={690}>
      <Camel x={900} y={690} s={1.1} />
      <Camel x={1030} y={690} s={1.1} />
      <Camel x={1160} y={690} s={1.1} />
      <Person x={880} y={690} h={95} />
      <Person x={1300} y={690} h={100} arms="spear" flip />
      <Person x={430} y={690} h={100} arms="up" />
    </Ground>
    <Foreground left="camel" right="spear" />
  </Frame>
);

/** Arablar davri — Somoniylar maqbarasi, minora, hilol, mudarrislar. */
const Arab: Scene = ({ id }) => (
  <Frame id={id} sky={["#0a1020", "#1c2340"]}>
    <Stars seed={13} n={90} yMax={600} />
    <path
      d="M1250,300 A78,78 0 1 0 1300,450 A62,62 0 1 1 1250,300 Z"
      fill={ZAR_BRIGHT}
      opacity="0.85"
    />
    <Glow id={id} x={1250} y={380} r={230} opacity={0.5} />
    {/* Somoniylar maqbarasi — kubik, tepasida gumbaz, burchak gumbazchalar */}
    <g fill={INK2}>
      <rect x="560" y="470" width="360" height="230" />
      <Dome cx={740} baseY={470} w={230} h={130} />
      <Dome cx={580} baseY={470} w={40} h={26} />
      <Dome cx={900} baseY={470} w={40} h={26} />
      <path d="M700,700 L700,580 Q740,540 780,580 L780,700 Z" fill={INK} />
    </g>
    {/* g'ishtli naqsh — ravoq qatori */}
    <g fill="none" stroke={ZAR} strokeOpacity="0.28" strokeWidth="2">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${582 + i * 42},560 v-40 a12,12 0 0 1 24,0 v40`} />
      ))}
    </g>
    <Minaret x={1080} baseY={700} h={330} w={44} />
    <Minaret x={300} baseY={700} h={250} w={38} />
    <Ground y={700}>
      <Glow id={id} x={420} y={690} r={160} opacity={0.7} />
      <Seated x={360} y={715} h={60} />
      <Seated x={480} y={715} h={60} flip />
      <Person x={420} y={708} h={110} arms="book" />
      <Person x={1220} y={704} h={100} arms="book" flip />
      <Person x={1290} y={706} h={96} />
    </Ground>
    <Foreground left="book" right="book" />
  </Frame>
);

/** Xorazmshohlar — qal'a devori, kamonchi chavandozlar, chang-to'zon. */
const Xorazmshohlar: Scene = ({ id }) => (
  <Frame id={id} sky={["#1c1610", "#5a3a1c", "#3a2614"]}>
    <Glow id={id} x={300} y={340} r={380} opacity={0.7} />
    <circle cx="300" cy="340" r="56" fill={ZAR_BRIGHT} opacity="0.7" />
    <Hills y={560} fill="#2a1d12" amp={70} seed={21} />
    {/* Xorazm qal'asi — qiya devor, minora burjlar */}
    <g fill={INK2}>
      <path d="M700,640 L740,420 L1220,420 L1260,640 Z" />
      <Wall x={720} y={430} w={520} h={30} tooth={26} fill={INK2} />
      <path d="M690,640 L700,380 L780,380 L790,640 Z" />
      <path d="M1170,640 L1180,380 L1260,380 L1270,640 Z" />
      <Wall x={696} y={382} w={96} h={12} tooth={16} />
      <Wall x={1176} y={382} w={96} h={12} tooth={16} />
      <path d="M950,640 L950,540 Q980,500 1010,540 L1010,640 Z" fill={INK} />
    </g>
    <Ground y={640} fill={INK2}>
      <rect x="0" y="640" width="1600" height="260" fill={INK} opacity="0.6" />
      <Rider x={120} y={650} s={1.4} bow />
      <Rider x={330} y={680} s={1.6} bow />
      <Rider x={1300} y={660} s={1.4} flip bow />
      <Rider x={1120} y={690} s={1.5} flip />
      <Person x={860} y={660} h={90} arms="spear" />
      <Person x={1060} y={660} h={90} arms="spear" flip />
    </Ground>
    <Foreground left="bow" right="bow" />
  </Frame>
);

/** Temuriylar — Registon peshtoqi, feruza gumbazlar, ikki minora. */
const Temuriylar: Scene = ({ id }) => (
  <Frame id={id} sky={["#060a16", "#1b2a3f"]}>
    <Stars seed={31} n={110} yMax={560} />
    <Glow id={id} x={800} y={540} r={520} opacity={0.5} />
    {/* peshtoq */}
    <g fill={INK2}>
      <rect x="600" y="300" width="400" height="400" />
      <path d="M660,700 L660,420 Q800,300 940,420 L940,700 Z" fill={INK} />
      <rect x="590" y="290" width="420" height="16" />
    </g>
    <g fill="none" stroke={FERUZA_BRIGHT} strokeOpacity="0.45" strokeWidth="3">
      <path d="M672,700 L672,428 Q800,322 928,428 L928,700" />
      <path d="M612,312 H988 M612,336 H988" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={612 + i * 64} y={352} width={50} height={40} />
      ))}
    </g>
    {/* gumbazlar */}
    <g fill={INK2}>
      <rect x="1030" y="520" width="200" height="180" />
      <rect x="1090" y="440" width="80" height="90" />
      <rect x="360" y="520" width="200" height="180" />
      <rect x="420" y="440" width="80" height="90" />
    </g>
    <Dome cx={1130} baseY={445} w={190} h={150} fill={FERUZA} />
    <Dome cx={460} baseY={445} w={190} h={150} fill={FERUZA} />
    <g fill="none" stroke={INK} strokeOpacity="0.5" strokeWidth="2">
      {[-70, -40, -15, 15, 40, 70].map((dx) => (
        <path
          key={dx}
          d={`M${1130 + dx},445 Q${1130 + dx * 0.7},360 1130,296`}
        />
      ))}
      {[-70, -40, -15, 15, 40, 70].map((dx) => (
        <path key={dx} d={`M${460 + dx},445 Q${460 + dx * 0.7},360 460,296`} />
      ))}
    </g>
    <Minaret x={300} baseY={700} h={420} w={54} />
    <Minaret x={1300} baseY={700} h={420} w={54} />
    <Ground y={700}>
      <Person x={760} y={704} h={96} arms="book" />
      <Person x={840} y={706} h={100} flip />
      <Person x={1200} y={704} h={92} />
      <Rider x={80} y={706} s={1.2} />
    </Ground>
    <Foreground left="rider" right="book" />
  </Frame>
);

/** Xonliklar — Xiva: Kalta Minor, Ichan-qal'a devori, bozor. */
const Xonliklar: Scene = ({ id }) => (
  <Frame id={id} sky={["#231a12", "#7a4a22", "#4a2f18"]}>
    <Glow id={id} x={1250} y={470} r={480} opacity={0.75} />
    <circle cx="1250" cy="480" r="64" fill={ZAR_BRIGHT} opacity="0.65" />
    {/* Ichan-qal'a — loy devor, yumaloq burjlar */}
    <g fill={INK2}>
      <path d="M0,620 L1600,620 L1600,700 L0,700 Z" />
      <path d="M0,620 L1600,620 L1600,590 L0,590 Z" opacity="0.9" />
      {[80, 400, 720, 1040, 1360].map((x) => (
        <path
          key={x}
          d={`M${x - 50},700 L${x - 44},540 Q${x},500 ${x + 44},540 L${x + 50},700 Z`}
        />
      ))}
    </g>
    {/* Kalta Minor — kalta, keng, feruza belbog'lar */}
    <path d="M530,640 L560,330 L700,330 L730,640 Z" fill={INK2} />
    <g fill={FERUZA} opacity="0.55">
      {[350, 400, 450, 500, 550, 600].map((y, i) => (
        <path
          key={y}
          d={`M${562 + i * 2.6},${y} L${698 - i * 2.6},${y} L${700 - i * 2.6},${y + 22} L${560 + i * 2.6},${y + 22} Z`}
        />
      ))}
    </g>
    {/* Islomxo'ja minorasi — baland, ingichka */}
    <Minaret x={950} baseY={640} h={370} w={60} />
    <Dome cx={1180} baseY={590} w={120} h={70} />
    <Dome cx={260} baseY={590} w={100} h={60} />
    <Ground y={700}>
      <Camel x={1320} y={700} s={1.1} flip />
      <Camel x={1440} y={700} s={1.1} flip />
      <Person x={640} y={702} h={96} />
      <Person x={700} y={702} h={90} flip arms="up" />
      <Seated x={820} y={718} h={64} />
      <Person x={200} y={704} h={100} arms="book" />
    </Ground>
    <Foreground left="camel" right="person" />
  </Frame>
);

/** Jadidlar — yangi usul maktabi: chiroq, doska, kitob ustidagi bolalar, gazeta. */
const Jadidlar: Scene = ({ id }) => (
  <Frame id={id} sky={["#151412", "#2c2418"]}>
    {/* xona ichi: derazadan tong, devordagi doska va varaqlar */}
    <g transform="translate(0 170)">
      <rect x="1120" y="140" width="240" height="320" fill="#3d3324" />
      <rect x="1136" y="156" width="208" height="288" fill="#5a4a2e" />
      <path
        d="M1240,156 V444 M1136,300 H1344"
        stroke="#3d3324"
        strokeWidth="10"
      />
      <Glow id={id} x={1240} y={300} r={300} opacity={0.5} />
      <rect x="240" y="180" width="520" height="300" fill={INK} />
      <rect x="252" y="192" width="496" height="276" fill="#1d2420" />
      <g
        fill="none"
        stroke={MARBLE}
        strokeOpacity="0.55"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <path d="M300,260 h180 M300,300 h260 M300,340 h140 M300,380 h220" />
        <path d="M560,250 q20,-30 40,0 q20,30 40,0" />
      </g>
      {/* gazeta varaqlari devorda — o'ng chekkada, sarlavha matnidan nariroq */}
      <g transform="translate(540 0)">
        <g fill={MARBLE} opacity="0.35">
          <rect
            x="860"
            y="200"
            width="150"
            height="200"
            transform="rotate(-4 935 300)"
          />
          <rect
            x="900"
            y="250"
            width="150"
            height="200"
            transform="rotate(5 975 350)"
          />
        </g>
        <g fill="none" stroke={INK} strokeWidth="3">
          <path d="M880,240 h110 M880,260 h110 M880,280 h90 M880,300 h110 M880,320 h70" />
        </g>
      </g>
      {/* osma chiroq */}
      <rect x="798" y="0" width="4" height="120" fill={INK} />
      <path d="M760,120 L840,120 L826,170 L774,170 Z" fill={INK} />
      <Glow id={id} x={800} y={200} r={260} />
      <circle cx="800" cy="178" r="12" fill={ZAR_BRIGHT} />
    </g>
    {/* parta va bolalar, mudarris */}
    <Ground y={720} fill="#1b1712">
      <rect x="380" y="620" width="620" height="18" fill={INK} />
      <rect x="400" y="638" width="14" height="82" fill={INK} />
      <rect x="966" y="638" width="14" height="82" fill={INK} />
      <g fill={ZAR} opacity="0.8">
        <rect x="460" y="606" width="60" height="12" />
        <rect x="620" y="606" width="60" height="12" />
        <rect x="780" y="606" width="60" height="12" />
      </g>
      <Seated x={490} y={700} h={80} />
      <Seated x={650} y={700} h={78} />
      <Seated x={810} y={700} h={80} flip />
      <Person x={1160} y={716} h={140} arms="book" flip />
      <Person x={220} y={716} h={130} arms="book" />
    </Ground>
    <Foreground left="book" right="book" />
  </Frame>
);

/** XX asr — zavod mo'rilari, elektr simlari, paxta dalasi, poyezd. */
const XxAsr: Scene = ({ id }) => (
  <Frame id={id} sky={["#20161a", "#5e2f2a", "#3a2226"]}>
    <Glow id={id} x={1330} y={520} r={400} opacity={0.45} />
    <circle cx="1330" cy="530" r="60" fill="#e8a99f" opacity="0.32" />
    {/* zavod */}
    <g fill={INK2}>
      <rect x="120" y="470" width="620" height="200" />
      <path d="M120,470 L220,410 L320,470 L420,410 L520,470 L620,410 L720,470 Z" />
      <rect x="180" y="200" width="46" height="280" />
      <rect x="300" y="240" width="40" height="240" />
      <rect x="560" y="170" width="52" height="310" />
      <rect x="170" y="196" width="66" height="10" />
      <rect x="290" y="236" width="60" height="10" />
      <rect x="550" y="166" width="72" height="10" />
    </g>
    <g fill={INK3} opacity="0.85">
      <path
        d="M203,196 C180,150 230,120 210,80 C260,60 300,100 280,40 C330,20 360,60 340,10 L380,0 L150,0 Z"
        opacity="0.6"
      />
      <path
        d="M586,166 C560,120 620,90 600,50 C660,30 700,70 680,10 L720,0 L520,0 Z"
        opacity="0.6"
      />
    </g>
    <g fill={ZAR} opacity="0.55">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={160 + i * 84} y={520} width={30} height={40} />
      ))}
    </g>
    {/* elektr ustunlari */}
    <g fill="none" stroke={INK} strokeWidth="6">
      {[900, 1100, 1300, 1500].map((x) => (
        <g key={x}>
          <path
            d={`M${x},670 L${x},420 M${x - 36},440 H${x + 36} M${x - 28},470 H${x + 28}`}
          />
        </g>
      ))}
      <path
        d="M864,440 Q1000,470 1136,440 Q1200,470 1264,440 Q1400,470 1536,440"
        strokeWidth="2"
      />
    </g>
    {/* poyezd */}
    <g fill={INK}>
      <rect x="0" y="600" width="1600" height="8" />
      <rect x="1050" y="560" width="240" height="44" rx="4" />
      <rect x="1300" y="548" width="90" height="56" rx="6" />
      <rect x="1330" y="500" width="28" height="50" />
      <circle cx="1090" cy="606" r="14" />
      <circle cx="1150" cy="606" r="14" />
      <circle cx="1240" cy="606" r="14" />
      <circle cx="1330" cy="606" r="16" />
      <circle cx="1372" cy="606" r="16" />
    </g>
    {/* paxta dalasi — qatorlar */}
    <Ground y={670} fill="#1b1816">
      <g fill="none" stroke={INK} strokeWidth="3">
        {[700, 740, 790, 850].map((y) => (
          <path key={y} d={`M0,${y} Q800,${y - 20} 1600,${y}`} />
        ))}
      </g>
      <g fill={MARBLE} opacity="0.4">
        {Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 173) % 1600}
            cy={695 + ((i * 37) % 150)}
            r={3 + (i % 3)}
          />
        ))}
      </g>
      <Person x={600} y={730} h={110} />
      <Person x={700} y={760} h={120} flip />
      <Person x={1400} y={740} h={110} arms="up" />
    </Ground>
    <Foreground left="person" right="up" />
  </Frame>
);

/** Mustaqillik — Toshkent teleminorasi, zamonaviy binolar, bayram salyuti. */
const Mustaqillik: Scene = ({ id }) => {
  const r = rand(77);
  const bursts = Array.from({ length: 4 }, () => ({
    x: 200 + r() * 1200,
    y: 300 + r() * 200,
    R: 60 + r() * 80,
  }));
  return (
    <Frame id={id} sky={["#061225", "#1b3a5e"]}>
      <Stars seed={41} n={80} yMax={500} />
      {bursts.map((b, i) => (
        <g
          key={i}
          stroke={i % 2 ? ZAR_BRIGHT : FERUZA_BRIGHT}
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeLinecap="round"
        >
          {Array.from({ length: 14 }, (_, k) => {
            const a = (k / 14) * Math.PI * 2;
            return (
              <path
                key={k}
                d={`M${b.x + Math.cos(a) * b.R * 0.35},${b.y + Math.sin(a) * b.R * 0.35} L${b.x + Math.cos(a) * b.R},${b.y + Math.sin(a) * b.R}`}
              />
            );
          })}
        </g>
      ))}
      {/* teleminora */}
      <g fill={INK2}>
        <path d="M770,700 L790,300 L810,300 L830,700 Z" />
        <path d="M740,700 L790,420 L810,420 L860,700 Z" opacity="0.8" />
        <path d="M760,420 L840,420 L826,470 L774,470 Z" />
        <rect x="796" y="240" width="8" height="60" />
        <path d="M770,300 L830,300 L820,330 L780,330 Z" />
      </g>
      <circle cx="800" cy="238" r="5" fill={QON} />
      {/* shahar silueti */}
      <g fill={INK2}>
        {[40, 140, 240, 340, 460, 560, 1000, 1100, 1220, 1330, 1440, 1540].map(
          (x, i) => (
            <rect
              key={x}
              x={x}
              y={470 + ((i * 53) % 130)}
              width={80}
              height={240 + ((i * 29) % 90)}
            />
          ),
        )}
        <rect x="1080" y="380" width="60" height="320" />
        <path d="M1080,380 L1110,330 L1140,380 Z" />
      </g>
      <g fill={ZAR} opacity="0.5">
        {Array.from({ length: 60 }, (_, i) => (
          <rect
            key={i}
            x={50 + ((i * 97) % 1500)}
            y={500 + ((i * 41) % 180)}
            width={8}
            height={12}
          />
        ))}
      </g>
      {/* bayroq ranglari — ufqda yumshoq uch chiziq */}
      <rect
        x="0"
        y="690"
        width="1600"
        height="6"
        fill="#2f74b5"
        opacity="0.7"
      />
      <rect x="0" y="696" width="1600" height="4" fill={MARBLE} opacity="0.6" />
      <rect
        x="0"
        y="700"
        width="1600"
        height="6"
        fill="#2f9e5a"
        opacity="0.7"
      />
      <Ground y={706}>
        <Person x={600} y={712} h={100} arms="up" />
        <Person x={660} y={712} h={72} flip arms="up" />
        <Person x={980} y={712} h={98} arms="up" flip />
        <Person x={1040} y={712} h={68} arms="up" />
      </Ground>
      <Foreground left="up" right="up" />
    </Frame>
  );
};

/* ---------- Rossiya tarixi ---------- */

/** Qadimgi Rus — yog'och cherkov, qayin, daryodagi qayiqlar. */
const RusDrevnyaya: Scene = ({ id }) => (
  <Frame id={id} sky={["#0d1420", "#2b3a4a"]}>
    <Stars seed={51} n={40} yMax={300} />
    <Hills y={560} fill="#18222c" amp={50} seed={52} />
    {/* yog'och cherkov, piyoz gumbaz */}
    <g fill={INK2}>
      <rect x="640" y="440" width="160" height="230" />
      <path d="M620,440 L720,380 L820,440 Z" />
      <rect x="700" y="330" width="40" height="60" />
      <Dome cx={720} baseY={330} w={70} h={70} onion />
      <rect x="717" y="240" width="6" height="30" />
      <path d="M708,250 h24 M710,262 h20" stroke={INK2} strokeWidth="4" />
      <rect x="500" y="520" width="120" height="150" />
      <path d="M485,520 L560,470 L635,520 Z" />
      <rect x="840" y="540" width="120" height="130" />
      <path d="M825,540 L900,490 L975,540 Z" />
    </g>
    <g fill={ZAR} opacity="0.55">
      <rect x="690" y="560" width="22" height="30" />
      <rect x="740" y="560" width="22" height="30" />
      <rect x="540" y="580" width="20" height="26" />
    </g>
    {/* qayinlar */}
    {[200, 260, 1200, 1280, 1380].map((x, i) => (
      <g key={x}>
        <rect
          x={x}
          y={360 + (i % 2) * 40}
          width="12"
          height={310 - (i % 2) * 40}
          fill={MARBLE}
          opacity="0.35"
        />
        <path
          d={`M${x + 6},${360 + (i % 2) * 40} C${x - 60},${330} ${x - 40},${260} ${x + 6},${230} C${x + 52},${260} ${x + 72},${330} ${x + 6},${360 + (i % 2) * 40} Z`}
          fill={INK}
        />
      </g>
    ))}
    {/* daryo va qayiqlar */}
    <rect x="0" y="670" width="1600" height="530" fill="#0f1a26" />
    <g fill={INK}>
      <path d="M980,760 Q1080,790 1180,760 L1200,740 Q1090,758 960,740 Z" />
      <rect x="1078" y="660" width="4" height="80" />
      <path d="M1082,664 L1150,720 L1082,720 Z" opacity="0.85" />
      <path d="M300,780 Q400,810 500,780 L520,760 Q410,778 280,760 Z" />
      <Person x={380} y={770} h={50} />
      <Person x={440} y={770} h={48} flip />
    </g>
    <Person x={1050} y={672} h={90} />
    <Person x={470} y={672} h={86} flip />
  </Frame>
);

/** Podsholik — Kreml devori, Muqaddas Vasiliy gumbazlari, toj. */
const RusTsarstvo: Scene = ({ id }) => (
  <Frame id={id} sky={["#0c0f1c", "#2b1d2a"]}>
    <Stars seed={61} n={70} yMax={450} />
    <Glow id={id} x={800} y={560} r={480} opacity={0.4} />
    {/* Kreml devori va minoralar */}
    <Wall x={0} y={560} w={1600} h={140} tooth={30} fill={INK2} />
    {[200, 800, 1400].map((x) => (
      <g key={x} fill={INK2}>
        <rect x={x - 50} y={380} width="100" height="320" />
        <path d={`M${x - 60},380 L${x},250 L${x + 60},380 Z`} />
        <path d={`M${x - 3},250 L${x},214 L${x + 3},250 Z`} fill={QON} />
        <circle cx={x} cy={300} r="12" fill={ZAR} opacity="0.7" />
      </g>
    ))}
    {/* Vasiliy sobori — turli piyoz gumbazlar */}
    <g fill={INK2}>
      <rect x="560" y="480" width="480" height="90" />
      <rect x="600" y="400" width="60" height="80" />
      <rect x="700" y="360" width="60" height="120" />
      <rect x="840" y="360" width="60" height="120" />
      <rect x="940" y="400" width="60" height="80" />
      <rect x="770" y="300" width="60" height="180" />
    </g>
    <Dome cx={630} baseY={400} w={80} h={80} onion fill={FERUZA} />
    <Dome cx={730} baseY={360} w={84} h={86} onion fill={ZAR_DEEP} />
    <Dome cx={870} baseY={360} w={84} h={86} onion fill={QON} />
    <Dome cx={970} baseY={400} w={80} h={80} onion fill="#3a6a3a" />
    <path d="M770,300 L800,200 L830,300 Z" fill={INK2} />
    <circle cx="800" cy="194" r="7" fill={ZAR} />
    <g fill="none" stroke={ZAR} strokeOpacity="0.4" strokeWidth="2">
      {[-16, -8, 0, 8, 16].map((dx) => (
        <path
          key={dx}
          d={`M${730 + dx * 2.5},360 Q${730 + dx * 1.5},310 730,278`}
        />
      ))}
      {[-16, -8, 0, 8, 16].map((dx) => (
        <path
          key={dx}
          d={`M${870 + dx * 2.5},360 Q${870 + dx * 1.5},310 870,278`}
        />
      ))}
    </g>
    <Ground y={700}>
      <Rider x={100} y={708} s={1.2} />
      <Person x={1200} y={706} h={100} arms="spear" flip />
      <Person x={1260} y={708} h={100} arms="spear" flip />
      <Person x={520} y={706} h={96} arms="book" />
    </Ground>
    <Foreground left="rider" right="spear" />
  </Frame>
);

/** XVIII asr imperiyasi — Pyotr floti: yelkanli kemalar, Petropavlovsk nayzasi. */
const RusImperiya18: Scene = ({ id }) => (
  <Frame id={id} sky={["#0f1b2a", "#3e5a72", "#26405a"]}>
    <Stars seed={71} n={40} yMax={260} />
    <Glow id={id} x={1300} y={420} r={360} opacity={0.5} />
    {/* Petropavlovsk sobori — nayzasimon shpil */}
    <g fill={INK2}>
      <rect x="420" y="480" width="160" height="200" />
      <rect x="460" y="380" width="80" height="100" />
      <path d="M470,380 L500,250 L530,380 Z" />
      <path d="M497,252 L500,226 L503,252 Z" fill={ZAR} />
      <rect x="240" y="560" width="160" height="120" />
      <rect x="600" y="580" width="220" height="100" />
    </g>
    <Wall x={0} y={640} w={1600} h={40} tooth={20} fill={INK2} />
    {/* dengiz */}
    <rect x="0" y="680" width="1600" height="520" fill="#0e1a28" />
    <g fill="none" stroke={MARBLE} strokeOpacity="0.14" strokeWidth="2">
      {[720, 760, 800, 840].map((y) => (
        <path
          key={y}
          d={`M0,${y} Q100,${y - 8} 200,${y} T400,${y} T600,${y} T800,${y} T1000,${y} T1200,${y} T1400,${y} T1600,${y}`}
        />
      ))}
    </g>
    {/* kemalar */}
    {[
      { x: 1000, s: 1.4 },
      { x: 1300, s: 1.0 },
    ].map((ship) => (
      <g
        key={ship.x}
        transform={`translate(${ship.x} 700) scale(${ship.s})`}
        fill={INK}
      >
        <path d="M-120,0 Q-100,40 0,40 Q100,40 130,0 L140,-14 L-130,-14 Z" />
        <rect x="-70" y="-170" width="5" height="160" />
        <rect x="10" y="-200" width="5" height="190" />
        <rect x="80" y="-150" width="5" height="140" />
        <g fill={MARBLE} opacity="0.55">
          <path d="M-68,-160 L-24,-160 L-30,-100 L-68,-100 Z" />
          <path d="M-68,-96 L-20,-96 L-28,-30 L-68,-30 Z" />
          <path d="M14,-190 L66,-190 L58,-120 L14,-120 Z" />
          <path d="M14,-116 L72,-116 L62,-30 L14,-30 Z" />
          <path d="M84,-142 L120,-142 L112,-40 L84,-40 Z" />
        </g>
        <path d="M-125,-14 L-160,-40 L-150,-14 Z" />
      </g>
    ))}
    {/* langar */}
    <g
      transform="translate(140 300)"
      fill="none"
      stroke={ZAR}
      strokeOpacity="0.4"
      strokeWidth="8"
      strokeLinecap="round"
    >
      <circle cx="0" cy="-70" r="16" />
      <path d="M0,-54 V70 M-50,-10 H50 M-70,40 Q0,110 70,40 M-70,40 L-80,20 M70,40 L80,20" />
    </g>
    <Person x={300} y={644} h={80} />
    <Person x={860} y={644} h={82} flip arms="spear" />
  </Frame>
);

/** XIX asr imperiyasi — ko'prikdagi parovoz, telegraf ustunlari. */
const RusImperiya19: Scene = ({ id }) => (
  <Frame id={id} sky={["#1a1a1e", "#4a4038", "#2e2a28"]}>
    <Glow id={id} x={250} y={330} r={320} opacity={0.5} />
    <circle cx="250" cy="330" r="46" fill="#e0b58a" opacity="0.45" />
    <Hills y={600} fill="#221f20" amp={60} seed={81} />
    {/* ko'prik */}
    <g fill={INK2}>
      <rect x="0" y="560" width="1600" height="16" />
      {[200, 500, 800, 1100, 1400].map((x) => (
        <path
          key={x}
          d={`M${x - 70},700 L${x - 30},576 L${x + 30},576 L${x + 70},700 Z`}
        />
      ))}
      <path
        d="M0,560 Q400,440 800,560 Q1200,440 1600,560 L1600,576 Q1200,470 800,576 Q400,470 0,576 Z"
        opacity="0.8"
      />
    </g>
    <g fill="none" stroke={INK2} strokeWidth="3">
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          d={`M${i * 84},576 L${i * 84},${560 - Math.abs(Math.sin(i / 3)) * 60}`}
        />
      ))}
    </g>
    {/* parovoz va vagonlar */}
    <g fill={INK}>
      <rect x="560" y="500" width="130" height="60" rx="6" />
      <rect x="680" y="480" width="70" height="80" rx="4" />
      <rect x="580" y="440" width="26" height="60" />
      <rect x="570" y="432" width="46" height="12" />
      <circle cx="590" cy="560" r="16" />
      <circle cx="640" cy="560" r="16" />
      <circle cx="700" cy="560" r="18" />
      <rect x="770" y="500" width="150" height="60" rx="4" />
      <rect x="940" y="500" width="150" height="60" rx="4" />
      <rect x="1110" y="500" width="150" height="60" rx="4" />
      <path d="M520,560 L560,540 L560,560 Z" />
    </g>
    <g fill={ZAR} opacity="0.5">
      {[790, 830, 870, 960, 1000, 1040, 1130, 1170, 1210].map((x) => (
        <rect key={x} x={x} y={512} width={20} height={24} />
      ))}
    </g>
    <path
      d="M593,432 C560,380 620,340 590,290 C650,260 700,300 680,230 C740,210 780,250 760,180 L800,140"
      fill="none"
      stroke={INK3}
      strokeWidth="26"
      strokeLinecap="round"
      opacity="0.55"
    />
    {/* telegraf ustunlari */}
    <g fill="none" stroke={INK} strokeWidth="5">
      {[100, 350, 1300, 1500].map((x) => (
        <path
          key={x}
          d={`M${x},700 V400 M${x - 24},420 H${x + 24} M${x - 20},445 H${x + 20}`}
        />
      ))}
    </g>
    <Ground y={700}>
      <Person x={220} y={706} h={96} />
      <Person x={1420} y={706} h={94} flip arms="book" />
    </Ground>
    <Foreground left="person" right="book" />
  </Frame>
);

/** Inqiloblar va urushlar — barrikada, «Avrora», bayroq, tutun. */
const RusPotryaseniya: Scene = ({ id }) => (
  <Frame id={id} sky={["#1a0c0c", "#4a1d1a", "#2c1414"]}>
    <Glow id={id} x={800} y={380} r={500} opacity={0.35} />
    <path
      d="M0,300 C200,260 300,340 500,300 C700,260 900,330 1100,290 C1300,250 1450,320 1600,280 L1600,420 C1400,440 1200,400 1000,430 C800,460 600,410 400,440 C200,470 100,420 0,450 Z"
      fill={INK3}
      opacity="0.5"
    />
    {/* shahar silueti */}
    <g fill={INK2}>
      {[0, 120, 260, 380, 520, 640, 900, 1020, 1160, 1300, 1420, 1540].map(
        (x, i) => (
          <rect
            key={x}
            x={x}
            y={430 + ((i * 47) % 120)}
            width={110}
            height={300}
          />
        ),
      )}
      <rect x="760" y="330" width="90" height="400" />
      <path d="M760,330 L805,240 L850,330 Z" />
    </g>
    <g fill={ZAR} opacity="0.35">
      {Array.from({ length: 30 }, (_, i) => (
        <rect
          key={i}
          x={20 + ((i * 131) % 1560)}
          y={470 + ((i * 53) % 200)}
          width={10}
          height={16}
        />
      ))}
    </g>
    {/* kreyser silueti — uzoqda */}
    <g fill={INK} transform="translate(1250 700)">
      <path d="M-200,0 L-190,-30 L190,-30 L210,0 Z" />
      <rect x="-90" y="-70" width="60" height="40" />
      <rect x="-60" y="-120" width="10" height="50" />
      <rect x="-20" y="-120" width="10" height="50" />
      <rect x="20" y="-120" width="10" height="50" />
      <rect x="120" y="-60" width="6" height="30" />
      <path d="M100,-40 L150,-46 L150,-40 Z" />
    </g>
    {/* barrikada va odamlar */}
    <Ground y={730}>
      <g fill={INK}>
        <path d="M300,730 L330,660 L420,640 L520,650 L600,630 L680,660 L720,730 Z" />
        <rect
          x="360"
          y="600"
          width="60"
          height="40"
          transform="rotate(-12 390 620)"
        />
        <rect
          x="520"
          y="590"
          width="80"
          height="40"
          transform="rotate(8 560 610)"
        />
      </g>
      <rect x="600" y="470" width="5" height="170" fill={INK} />
      <path d="M605,472 L700,500 L605,530 Z" fill={QON} opacity="0.9" />
      <Person x={470} y={640} h={100} arms="up" />
      <Person x={560} y={632} h={104} arms="spear" flip />
      <Person x={180} y={734} h={100} arms="spear" />
      <Person x={900} y={734} h={100} arms="spear" flip />
      <Person x={960} y={736} h={96} flip />
    </Ground>
    <Foreground left="spear" right="up" />
  </Frame>
);

/** Industrlashtirish — GES to'g'oni, kranlar, tishli g'ildiraklar, quruvchilar. */
const RusSssr2030: Scene = ({ id }) => (
  <Frame id={id} sky={["#121820", "#3a3a2e", "#26282a"]}>
    <Glow id={id} x={1200} y={300} r={340} opacity={0.35} />
    {/* to'g'on */}
    <g fill={INK2}>
      <path d="M0,520 L1600,520 L1600,600 L0,600 Z" />
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={`M${i * 100 + 10},600 L${i * 100 + 20},520 L${i * 100 + 80},520 L${i * 100 + 90},600 Z`}
          fill={INK}
        />
      ))}
      <rect x="0" y="500" width="1600" height="20" />
    </g>
    <g fill="none" stroke={MARBLE} strokeOpacity="0.2" strokeWidth="3">
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={`M${i * 100 + 30},600 Q${i * 100 + 40},700 ${i * 100 + 20},760 M${i * 100 + 70},600 Q${i * 100 + 60},700 ${i * 100 + 80},760`}
        />
      ))}
    </g>
    {/* kranlar */}
    {[300, 1100].map((x, i) => (
      <g
        key={x}
        fill="none"
        stroke={INK}
        strokeWidth="6"
        transform={
          i ? `translate(${x} 120) scale(-1 1)` : `translate(${x} 120)`
        }
      >
        <path d="M0,380 V180 M-16,180 H260 M-16,200 H260 M0,180 L120,120 L250,180 M0,200 L-16,180" />
        <path d="M-20,380 L0,180 L20,380" />
        <path d="M200,200 V300" strokeWidth="2" />
        <rect x="185" y="300" width="30" height="24" fill={INK} />
      </g>
    ))}
    {/* tishli g'ildiraklar */}
    {[
      { x: 1350, y: 380, r: 70 },
      { x: 1460, y: 300, r: 50 },
    ].map((g) => (
      <g
        key={g.x}
        transform={`translate(${g.x} ${g.y})`}
        fill={ZAR}
        opacity="0.35"
      >
        <circle r={g.r} fill="none" stroke={ZAR} strokeWidth="14" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x={-8}
            y={-g.r - 16}
            width={16}
            height={22}
            transform={`rotate(${i * 30})`}
          />
        ))}
      </g>
    ))}
    <Ground y={760} fill="#141a20">
      <Person x={500} y={504} h={90} arms="up" />
      <Person x={580} y={504} h={92} flip />
      <Person x={900} y={504} h={90} />
      <Person x={960} y={504} h={92} flip arms="up" />
    </Ground>
    <Foreground left="up" right="person" />
  </Frame>
);

/** Ulug' Vatan urushi — sham va abadiy olov, askarlar, projektorlar, vayrona. */
const RusVov: Scene = ({ id }) => (
  <Frame id={id} sky={["#07090f", "#1a1c26"]}>
    <Stars seed={91} n={50} yMax={400} />
    {/* projektor nurlari */}
    <g fill={MARBLE} opacity="0.07">
      <path d="M200,700 L-100,-100 L120,-100 Z" />
      <path d="M1400,700 L1500,-100 L1720,-100 Z" />
      <path d="M700,720 L1100,-100 L1280,-100 Z" />
    </g>
    {/* vayronalar */}
    <g fill={INK2}>
      <path d="M100,700 L100,420 L140,400 L160,440 L200,380 L220,450 L260,430 L260,700 Z" />
      <path d="M300,700 L300,500 L360,480 L360,520 L420,470 L440,700 Z" />
      <path d="M1200,700 L1200,440 L1260,410 L1280,470 L1340,430 L1360,700 Z" />
      <path d="M1400,700 L1400,520 L1460,500 L1470,560 L1540,520 L1560,700 Z" />
    </g>
    <g fill="none" stroke={INK} strokeWidth="6">
      <path d="M120,470 h60 M120,540 h60 M120,610 h60 M1220,500 h60 M1220,580 h60" />
    </g>
    {/* abadiy olov — yulduz ichida */}
    <g transform="translate(800 640)">
      <Glow id={id} x={0} y={-20} r={260} />
      <path
        d="M0,-90 L18,-35 L76,-30 L30,4 L46,60 L0,28 L-46,60 L-30,4 L-76,-30 L-18,-35 Z"
        fill={INK}
        stroke={ZAR}
        strokeOpacity="0.5"
        strokeWidth="3"
      />
      <path d="M-16,0 Q-10,-40 0,-64 Q10,-40 16,0 Z" fill={ZAR} />
      <path d="M-7,0 Q-3,-24 0,-40 Q3,-24 7,0 Z" fill={ZAR_BRIGHT} />
    </g>
    <Ground y={700}>
      <Person x={560} y={704} h={110} arms="spear" />
      <Person x={1040} y={704} h={110} arms="spear" flip />
      <Person x={640} y={706} h={100} />
      <Person x={960} y={706} h={100} flip />
      <Person x={700} y={710} h={64} />
      <Person x={900} y={710} h={62} flip />
    </Ground>
    <Foreground left="spear" right="spear" />
  </Frame>
);

/** Kosmos davri — raketa, sun'iy yo'ldosh, radar antenna. */
const RusSssrSovremennaya: Scene = ({ id }) => (
  <Frame id={id} sky={["#03050d", "#0f1a30"]}>
    <Stars seed={101} n={200} yMax={800} />
    <circle cx="1350" cy="380" r="90" fill="#8fa3bf" opacity="0.18" />
    <circle cx="1350" cy="380" r="70" fill="#c7d3e6" opacity="0.25" />
    {/* raketa va olov izi */}
    <g transform="translate(520 0)">
      <Glow id={id} x={0} y={640} r={200} />
      <path d="M-12,600 Q0,760 12,600 Z" fill={ZAR_BRIGHT} opacity="0.9" />
      <path d="M-26,600 Q0,840 26,600 Z" fill={ZAR} opacity="0.5" />
      <g fill={INK}>
        <path d="M-18,600 L-18,420 Q0,330 18,420 L18,600 Z" />
        <path d="M-18,560 L-44,620 L-18,600 Z M18,560 L44,620 L18,600 Z" />
        <rect
          x="-8"
          y="440"
          width="16"
          height="16"
          fill={FERUZA_BRIGHT}
          opacity="0.8"
        />
      </g>
    </g>
    {/* sun'iy yo'ldosh */}
    <g
      transform="translate(1000 280) rotate(-20)"
      fill={INK}
      stroke={MARBLE}
      strokeOpacity="0.4"
      strokeWidth="2"
    >
      <circle r="20" />
      <rect x="-110" y="-10" width="70" height="20" />
      <rect x="40" y="-10" width="70" height="20" />
      <path d="M0,-20 L14,-50 M0,-20 L-14,-50 M0,20 L20,52 M0,20 L-20,52" />
    </g>
    {/* radar antenna va bino */}
    <g fill={INK2}>
      <rect x="1140" y="560" width="300" height="140" />
      <path d="M1290,560 L1290,470" stroke={INK2} strokeWidth="12" />
      <path d="M1200,470 Q1290,380 1380,470 L1370,486 Q1290,410 1210,486 Z" />
      <rect x="1284" y="380" width="12" height="90" />
    </g>
    <Hills y={720} fill={INK2} amp={40} seed={102} />
    <Ground y={760}>
      <Person x={240} y={764} h={96} arms="up" />
      <Person x={300} y={764} h={94} flip arms="up" />
      <Person x={1000} y={764} h={96} arms="book" />
    </Ground>
    <Foreground left="up" right="book" />
  </Frame>
);

/** Zamonaviy Rossiya — Moskva-Siti osmono'parlari, ko'prik, kechki shahar. */
const RusFederatsiya: Scene = ({ id }) => (
  <Frame id={id} sky={["#0a1020", "#1e3050"]}>
    <Stars seed={111} n={60} yMax={400} />
    <Glow id={id} x={900} y={620} r={520} opacity={0.35} />
    {/* osmono'parlar */}
    <g fill={INK2}>
      <path d="M600,700 L620,260 L700,240 L720,700 Z" />
      <path d="M740,700 L740,320 Q790,260 840,320 L840,700 Z" />
      <path d="M880,700 L900,200 L960,200 L980,700 Z" />
      <path d="M1000,700 L1000,380 L1080,340 L1080,700 Z" />
      <path d="M1120,700 L1120,300 L1180,300 L1180,700 Z" />
      {[60, 180, 300, 420, 1300, 1420, 1520].map((x, i) => (
        <rect
          key={x}
          x={x}
          y={420 + ((i * 61) % 160)}
          width={100}
          height={300}
        />
      ))}
    </g>
    <g fill={ZAR} opacity="0.4">
      {Array.from({ length: 120 }, (_, i) => (
        <rect
          key={i}
          x={40 + ((i * 89) % 1520)}
          y={300 + ((i * 47) % 380)}
          width={5}
          height={8}
        />
      ))}
    </g>
    {/* ko'prik */}
    <g fill="none" stroke={INK} strokeWidth="8">
      <path d="M0,720 H1600" />
      <path d="M200,720 V520 M1400,720 V520" strokeWidth="14" />
      <path d="M200,520 Q800,660 1400,520" strokeWidth="6" />
      {Array.from({ length: 17 }, (_, i) => {
        /* osma arqonlar — kvadratik Bezier (200,520)-(800,660)-(1400,520) ustidan */
        const t = (i + 1) / 18;
        const x = 200 + 1200 * t;
        const y = (1 - t) ** 2 * 520 + 2 * (1 - t) * t * 660 + t ** 2 * 520;
        return <path key={i} d={`M${x},${y} V720`} strokeWidth="2" />;
      })}
    </g>
    {/* daryo */}
    <rect x="0" y="728" width="1600" height="472" fill="#0c1424" />
    <g fill={ZAR} opacity="0.2">
      {[640, 760, 920, 1040, 1150].map((x) => (
        <rect key={x} x={x} y={740} width={14} height={120} />
      ))}
    </g>
    <rect x="0" y="690" width="1600" height="5" fill={MARBLE} opacity="0.5" />
    <rect x="0" y="695" width="1600" height="5" fill="#2f5fa8" opacity="0.7" />
    <rect x="0" y="700" width="1600" height="5" fill={QON} opacity="0.7" />
    <Person x={500} y={716} h={90} />
    <Person x={1250} y={716} h={92} flip arms="up" />
  </Frame>
);

/* ---------- Umumiy: Xazina ---------- */

/** Filtr tanlanmagan — xazina ombori: javonlar, o'ramlar, shamdon. */
const Xazina: Scene = ({ id }) => (
  <Frame id={id} sky={["#0a0d13", "#141a26"]}>
    {/* gumbazli shift */}
    <path d="M0,440 Q800,100 1600,440 L1600,0 L0,0 Z" fill={INK} />
    <path
      d="M0,480 Q800,160 1600,480"
      fill="none"
      stroke={ZAR}
      strokeOpacity="0.25"
      strokeWidth="3"
    />
    <path
      d="M0,520 Q800,220 1600,520"
      fill="none"
      stroke={ZAR}
      strokeOpacity="0.15"
      strokeWidth="2"
    />
    {/* javonlar chap va o'ng */}
    {[
      { x: 40, flip: false },
      { x: 1260, flip: true },
    ].map((sh) => (
      <g key={sh.x} transform={`translate(${sh.x} 0)`}>
        <rect x="0" y="300" width="300" height="440" fill={INK2} />
        {[340, 440, 540, 640].map((y) => (
          <g key={y}>
            <rect x="10" y={y + 60} width="280" height="8" fill={INK} />
            {Array.from({ length: 9 }, (_, i) => (
              <rect
                key={i}
                x={18 + i * 30}
                y={y + 8 + (i % 3) * 5}
                width={22}
                height={52 - (i % 3) * 5}
                fill={
                  i % 4 === 0
                    ? ZAR_DEEP
                    : i % 4 === 1
                      ? "#5a3a2a"
                      : i % 4 === 2
                        ? FERUZA
                        : "#3b3a52"
                }
                opacity="0.8"
              />
            ))}
          </g>
        ))}
      </g>
    ))}
    {/* markazdagi shamdon va o'ramlar */}
    <Glow id={id} x={800} y={420} r={360} opacity={0.6} />
    <g fill={INK}>
      <rect x="796" y="440" width="8" height="240" />
      <path d="M760,680 L840,680 L830,700 L770,700 Z" />
      <path
        d="M770,440 H830 M785,400 V440 M815,400 V440 M800,380 V440"
        stroke={INK}
        strokeWidth="6"
      />
    </g>
    <g fill={ZAR_BRIGHT}>
      <path d="M780,400 q5,-16 5,-24 q5,8 5,24 Z" />
      <path d="M795,380 q5,-16 5,-24 q5,8 5,24 Z" />
      <path d="M810,400 q5,-16 5,-24 q5,8 5,24 Z" />
    </g>
    {/* pol */}
    <rect x="0" y="740" width="1600" height="460" fill={INK} />
    <g fill="none" stroke={ZAR} strokeOpacity="0.12" strokeWidth="1">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${i * 140},740 L${(i - 6) * 300 + 800},900`} />
      ))}
    </g>
    <Person x={520} y={744} h={110} arms="book" />
    <Person x={1090} y={744} h={104} flip arms="book" />
    <Foreground left="book" right="book" />
  </Frame>
);

/** Davr kodi → sahna. Ro'yxatda yo'q kod uchun `DEFAULT_SCENE` ishlatiladi. */
export const ERA_SCENES: Record<SceneKey, Scene> = {
  qadimgi: Qadimgi,
  antik: Antik,
  arab: Arab,
  xorazmshohlar: Xorazmshohlar,
  temuriylar: Temuriylar,
  xonliklar: Xonliklar,
  jadidlar: Jadidlar,
  "xx-asr": XxAsr,
  mustaqillik: Mustaqillik,
  "rus-drevnyaya": RusDrevnyaya,
  "rus-tsarstvo": RusTsarstvo,
  "rus-imperiya-18": RusImperiya18,
  "rus-imperiya-19": RusImperiya19,
  "rus-potryaseniya": RusPotryaseniya,
  "rus-sssr-20-30": RusSssr2030,
  "rus-vov": RusVov,
  "rus-sssr-sovremennaya": RusSssrSovremennaya,
  "rus-federatsiya": RusFederatsiya,
};

export { DEFAULT_SCENE };

/** Kalit/kod → sahna. Kalitni hisoblash lib/eraSceneKey.ts da (yengil modul). */
export function sceneFor(code: string | null): { key: string; Scene: Scene } {
  const key = sceneKeyFor(code);
  return { key, Scene: key === DEFAULT_SCENE ? Xazina : ERA_SCENES[key as SceneKey] };
}

/**
 * Sahnani kod bo'yicha chizadi. Bu komponent faqat EraSceneLazy orqali, alohida JS
 * bo'lagi sifatida yuklanadi (B44) — landing va ichki sahifalar uni birinchi
 * yuklanishda olmaydi.
 */
export default function EraScene({ code, id }: { code: string | null; id: string }) {
  const { Scene } = sceneFor(code);
  return <Scene id={id} />;
}
