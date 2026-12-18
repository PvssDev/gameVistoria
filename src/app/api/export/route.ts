import { NextResponse } from "next/server";
import { readFinalWeightedRoutes, readUserRoutes } from "@/lib/storage/jsonStore";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "users" ? "users" : "final";

  const data =
    type === "users" ? await readUserRoutes() : await readFinalWeightedRoutes();

  const filename =
    type === "users" ? "user-routes.json" : "final-weighted-routes.json";

  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
