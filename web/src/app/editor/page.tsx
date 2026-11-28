import type { Metadata } from "next";
import { LazyScopeEditor } from "@/components/editor/LazyScopeEditor";

export const metadata: Metadata = {
  title: "محرر النطاقات — بوصلة العمران",
  description: "أداة داخلية لرسم نطاقات تقريبية وتصديرها كملف GeoJSON.",
  robots: { index: false, follow: false },
};

/** Internal team tool. Nothing is saved on the server; output is a GeoJSON file for review. */
export default function EditorPage() {
  return <LazyScopeEditor />;
}
