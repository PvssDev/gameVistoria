import { NextResponse } from "next/server";
import { getCatalog, getNcById } from "@/lib/catalog";
import {
  readUserRoutes,
  writeFinalWeightedRoutes,
  writeUserRoutes,
} from "@/lib/storage/jsonStore";
import type { PlayerProfile } from "@/lib/types";
import { computeFinalWeightedRoutes, rebuildPlayerMappings } from "@/lib/weighting";

export const dynamic = "force-dynamic";

interface SubmitBody {
  playerId?: string;
  playerName?: string;
  sceneNcId?: string;
  selectedNcId?: string;
  group?: string;
  category?: string;
  subgroup?: string;
  elapsedMs?: number;
  currentStreak?: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SubmitBody;
    const {
      playerId,
      playerName,
      sceneNcId,
      selectedNcId,
      group,
      category,
      subgroup,
      elapsedMs = 4000,
      currentStreak = 1,
    } = body;

    if (!playerId || !sceneNcId || !selectedNcId || !group || !category || !subgroup) {
      return NextResponse.json(
        { error: "Campos obrigatórios da rota não informados." },
        { status: 400 }
      );
    }

    const catalog = getCatalog();
    const selectedNc = getNcById(selectedNcId);
    if (!selectedNc) {
      return NextResponse.json({ error: "NC selecionada inválida." }, { status: 400 });
    }

    const store = await readUserRoutes();
    const now = new Date().toISOString();

    let player = store.players.find((p) => p.id === playerId);
    if (!player) {
      player = {
        id: playerId,
        name: playerName?.trim() || playerId,
        createdAt: now,
        lastActiveAt: now,
        stats: { totalInspections: 0, xp: 0, bestStreak: 0 },
        routesByNc: {},
        mappings: {
          ncToSubgroup: {},
          subgroupToCategory: {},
          categoryToGroup: {},
        },
      } satisfies PlayerProfile;
      store.players.push(player);
    }

    const alreadyRecordedForNc = Boolean(player.routesByNc[selectedNcId]);
    const xpEarned = alreadyRecordedForNc ? 40 : 100 + Math.min(currentStreak, 10) * 10;

    player.routesByNc[selectedNcId] = {
      sceneNcId,
      selectedNcId,
      selectedNcText: selectedNc.text,
      group,
      category,
      subgroup,
      elapsedMs: Math.max(200, Math.round(elapsedMs)),
      recordedAt: now,
    };

    player.lastActiveAt = now;
    player.stats.totalInspections = Object.keys(player.routesByNc).length;
    player.stats.xp = (player.stats.xp ?? 0) + xpEarned;
    player.stats.bestStreak = Math.max(player.stats.bestStreak ?? 0, currentStreak);
    player.mappings = rebuildPlayerMappings(player);

    await writeUserRoutes(store);

    const finalRoutes = computeFinalWeightedRoutes(catalog, store);
    await writeFinalWeightedRoutes(finalRoutes);

    const ncFinal = finalRoutes.ncRoutes.find((r) => r.ncId === selectedNcId);
    const matchingRoute = ncFinal?.topAlternativeRoutes.find(
      (alt) => alt.group === group && alt.category === category && alt.subgroup === subgroup
    );

    return NextResponse.json({
      ok: true,
      xpEarned,
      player,
      consensus: {
        totalVotesForNc: ncFinal?.totalVotes ?? 1,
        sameRoutePct: matchingRoute?.pct ?? 100,
        recommendedRoute: ncFinal?.recommendedRoute ?? null,
        changedFromOriginal:
          subgroup !== selectedNc.originalSubgroup ||
          category !== selectedNc.originalCategory,
      },
      summary: finalRoutes.summary,
    });
  } catch (err) {
    console.error("Erro em POST /api/routes/submit:", err);
    return NextResponse.json(
      { error: "Falha ao registrar rota do usuário." },
      { status: 500 }
    );
  }
}
