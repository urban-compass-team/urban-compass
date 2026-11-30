import { AppHeader } from "@/components/AppHeader";
import { LocationExplorer } from "@/components/LocationExplorer";

/**
 * Irqah case study (Track 1–4, integrated in AG-1 / #53): plan 3164, parcel 193,
 * its municipal record and the Urban Compliance Agent. The public synthetic
 * demo stays on `/`; linking the two into one journey is AG-3 (#55).
 */
export default function IrqahPage() {
  return (
    <>
      <AppHeader active="irqah" />
      <LocationExplorer />
    </>
  );
}
