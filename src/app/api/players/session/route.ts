import { NextResponse } from "next/server";
import { readUserRoutes, writeUserRoutes } from "@/lib/storage/jsonStore";
import type { PlayerProfile } from "@/lib/types";

export const dynamic = "force-dynamic";

function slugifyPlayerName(name: string): string {
  const normalized = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || `inspetor-${Date.now()}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string };
    const rawName = (body.name ?? "").trim().replace(/\s+/g, " ");

    if (!rawName || rawName.length < 2) {
      return NextResponse.json(
        { error: "Informe um nome ou apelido com pelo menos 2 caracteres." },
        { status: 400 }
      );
    }

    const playerId = slugifyPlayerName(rawName);
    const store = await readUserRoutes();
    const now = new Date().toISOString();

    let player = store.players.find(
      (p) => p.id === playerId || p.name.toLowerCase() === rawName.toLowerCase()
    );
    let isNewPlayer = false;

    if (!player) {
      isNewPlayer = true;
      player = {
        id: playerId,
        name: rawName,
        createdAt: now,
        lastActiveAt: now,
        stats: {
          totalInspections: 0,
          xp: 0,
          bestStreak: 0,
        },
        routesByNc: {},
        mappings: {
          ncToSubgroup: {},
          subgroupToCategory: {},
          categoryToGroup: {},
        },
      } satisfies PlayerProfile;
      store.players.push(player);
    } else {
      player.lastActiveAt = now;
    }

    await writeUserRoutes(store);

    return NextResponse.json({
      player,
      isNewPlayer,
      totalPlayers: store.players.length,
    });
  } catch (err) {
    console.error("Erro em POST /api/players/session:", err);
    return NextResponse.json(
      { error: "Falha ao registrar sessão do jogador." },
      { status: 500 }
    );
  }
}
