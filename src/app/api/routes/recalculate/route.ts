import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { readUserRoutes, writeFinalWeightedRoutes } from "@/lib/storage/jsonStore";
import { computeFinalWeightedRoutes } from "@/lib/weighting";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const store = await readUserRoutes();
    const finalRoutes = computeFinalWeightedRoutes(getCatalog(), store);
    await writeFinalWeightedRoutes(finalRoutes);

    return NextResponse.json({
      ok: true,
      finalRoutes,
    });
  } catch (err) {
    console.error("Erro em POST /api/routes/recalculate:", err);
    return NextResponse.json(
      { error: "Falha ao recalcular rotas ponderadas." },
      { status: 500 }
    );
  }
}
