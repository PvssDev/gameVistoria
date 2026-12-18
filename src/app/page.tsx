import { AppShell } from "@/components/AppShell";
import { getCatalog, getSectorMissions } from "@/lib/catalog";

export default function HomePage() {
  const catalog = getCatalog();
  const missions = getSectorMissions();

  return <AppShell catalog={catalog} missions={missions} />;
}
