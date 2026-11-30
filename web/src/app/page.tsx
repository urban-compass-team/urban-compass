import { AppHeader } from "@/components/AppHeader";
import { DemoExplorer } from "@/components/demo/DemoExplorer";
import { demoViewModel } from "@/data/spatialIdentityDemo";

/**
 * Public demo home page. `demoViewModel()` runs on the server so the JSTS
 * topology dependency stays out of the client bundle; everything it returns is
 * synthetic and labelled `demo`.
 */
export default function Home() {
  return (
    <>
      <AppHeader active="map" />
      <DemoExplorer model={demoViewModel()} />
    </>
  );
}
