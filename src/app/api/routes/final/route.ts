import { NextResponse } from "next/server";
import {
  getStorageModeInfo,
  readFinalWeightedRoutes,
  readUserRoutes,
} from "@/lib/storage/jsonStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [finalRoutes, userStore] = await Promise.all([
      readFinalWeightedRoutes(),
      readUserRoutes(),
    ]);

    const leaderboard = [...userStore.players]
      .sort((a, b) => (b.stats?.xp ?? 0) - (a.stats?.xp ?? 0))
      .map((p) => ({
        id: p.id,
        name: p.name,
        totalInspections: p.stats?.totalInspections ?? 0,
        xp: p.stats?.xp ?? 0,
        bestStreak: p.stats?.bestStreak ?? 0,
        lastActiveAt: p.lastActiveAt,
      }));

    return NextResponse.json({
      finalRoutes,
      leaderboard,
      storage: getStorageModeInfo(),
    });
  } catch (err) {
    console.error("Erro em GET /api/routes/final:", err);
    return NextResponse.json(
      { error: "Falha ao carregar rotas finais ponderadas." },
      { status: 500 }
    );
  }
}
