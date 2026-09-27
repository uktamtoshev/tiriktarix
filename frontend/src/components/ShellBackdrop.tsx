"use client";

import EraBackdrop from "@/components/EraBackdrop";
import { useBackdropEraValue } from "@/lib/backdrop";

/** Ichki sahifalar qobig'idagi davr manzarasi — sahifa aytgan davrni chizadi. */
export default function ShellBackdrop() {
  return <EraBackdrop code={useBackdropEraValue()} />;
}
