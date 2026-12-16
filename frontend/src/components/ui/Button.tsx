import Link from "next/link";
import { ComponentProps, ReactNode } from "react";

type Variant = "zar" | "steel" | "ghost" | "qon";
type Size = "sm" | "md" | "lg" | "xl";

const BASE =
  "relative inline-flex items-center justify-center gap-2 font-display font-semibold uppercase tracking-[0.12em] " +
  "transition-all duration-(--tt-fast) ease-tt disabled:cursor-not-allowed disabled:opacity-45 " +
  "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]";

const VARIANTS: Record<Variant, string> = {
  // Quyma oltin — asosiy harakat
  // Ranglar va soyalar — globals.css dagi --tt-grad-* / --tt-glow-* tokenlari (W1.5)
  zar:
    "text-(--tt-ink-on-zar) rounded-md border border-zar-bright/60 " +
    "bg-(image:--tt-grad-zar) shadow-(--tt-glow-zar) hover:shadow-(--tt-glow-zar-hover)",
  // Damashq po'lati — ikkilamchi
  steel:
    "text-parchment rounded-md border border-zar/30 bg-(image:--tt-grad-steel) " +
    "shadow-(--tt-glow-steel) hover:border-zar/60 hover:text-marble",
  // Shaffof — uchlamchi
  ghost:
    "text-zar rounded-md border border-zar/25 bg-transparent hover:border-zar/60 hover:bg-zar/10",
  // Jang/qiyinlik — juda kam ishlatiladi
  qon:
    "text-(--tt-ink-on-qon) rounded-md border border-qon/70 bg-(image:--tt-grad-qon) " +
    "shadow-(--tt-glow-qon) hover:border-qon",
};

const SIZES: Record<Size, string> = {
  sm: "px-4 py-2 text-[11px]",
  md: "px-6 py-3 text-xs sm:text-[13px]",
  lg: "px-9 py-4 text-sm sm:text-base",
  // Onboarding (B34): bola barmog'i uchun — balandligi kamida 56 px
  xl: "min-h-[56px] px-8 py-4 text-sm sm:text-base",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  sweep?: boolean;
  className?: string;
  children: ReactNode;
};

function classes({ variant = "zar", size = "md", sweep, className = "" }: CommonProps) {
  // tt-press — bosilganda oltin «yolqin» (W6.2, ::before; ::after — tt-sweep niki)
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${sweep ? "tt-sweep-loop" : "tt-sweep"} tt-press ${className}`;
}

export default function Button({
  variant,
  size,
  sweep,
  className,
  children,
  ...rest
}: CommonProps & Omit<ComponentProps<"button">, keyof CommonProps>) {
  return (
    <button className={classes({ variant, size, sweep, className, children })} {...rest}>
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  sweep,
  className,
  children,
  ...rest
}: CommonProps & { href: string } & Omit<ComponentProps<typeof Link>, keyof CommonProps | "href">) {
  return (
    <Link href={href} className={classes({ variant, size, sweep, className, children })} {...rest}>
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </Link>
  );
}
