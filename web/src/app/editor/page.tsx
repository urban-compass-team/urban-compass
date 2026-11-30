import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { LazyScopeEditor } from "@/components/editor/LazyScopeEditor";

export const metadata: Metadata = {
  title: "محرر النطاقات — بوصلة العمران",
  description: "أداة للجهات المختصة لرسم نطاقات تقريبية وحفظها بعد تسجيل الدخول.",
  robots: { index: false, follow: false },
};

/** Editor for the responsible authorities. The tools appear only after an editor signs in. */
export default function EditorPage() {
  return (
    <>
      <AppHeader active="editor" />
      <LazyScopeEditor />
    </>
  );
}
