import { NextResponse } from "next/server";
import { getCatalog, getSectorMissions } from "@/lib/catalog";
import { getStorageModeInfo } from "@/lib/storage/jsonStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = getCatalog();
  const missions = getSectorMissions();
  const storage = getStorageModeInfo();

  return NextResponse.json({
    catalog,
    missions,
    storage,
  });
}
