import assert from "node:assert/strict";

const BASE = "http://localhost:3099";

async function jsonFetch(url, options) {
  const res = await fetch(`${BASE}${url}`, options);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, headers: res.headers, body };
}

async function run() {
  // 1. Catalog + all 89 image assets
  const catRes = await jsonFetch("/api/catalog");
  assert.equal(catRes.status, 200, "GET /api/catalog should return 200");
  const { catalog, missions } = catRes.body;
  assert.equal(catalog.totalNcs, 89, "Should have 89 NCs");
  assert.equal(catalog.totalCategories, 6, "Should have 6 categories");
  assert.equal(catalog.totalSubgroups, 30, "Should have 30 subgroups");
  assert.equal(catalog.groups.length, 6, "Should have 6 groups");
  assert.ok(missions.length >= 5, "Should have sector missions");

  for (const nc of catalog.ncs) {
    const imgRes = await fetch(`${BASE}${nc.imagePath}`);
    assert.equal(imgRes.status, 200, `Image missing for ${nc.id}: ${nc.imagePath}`);
  }
  console.log("OK: Catalog (89 NCs, 30 subgroups, 6 categories, 6 groups) and all 89 images returned 200.");

  // 2. Create 3 players
  const p1 = (await jsonFetch("/api/players/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Ana Fiscal" }),
  })).body.player;

  const p2 = (await jsonFetch("/api/players/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Carlos Operacoes" }),
  })).body.player;

  const p3 = (await jsonFetch("/api/players/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Marina Vistoria" }),
  })).body.player;

  assert.ok(p1?.id && p2?.id && p3?.id, "All 3 players created");

  // 3. Submit divergent routes for NC-001 (moving subgroup & category & group)
  const sub1 = await jsonFetch("/api/routes/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      playerId: p1.id,
      playerName: p1.name,
      sceneNcId: "NC-001",
      selectedNcId: "NC-001",
      group: "Sistemas Técnicos",
      category: "4. EQUIPAMENTO PADRÃO/SEGURANÇA",
      subgroup: "4.2 Instalações elétricas normal e de emergência",
      elapsedMs: 8500,
      currentStreak: 1,
    }),
  });
  assert.equal(sub1.status, 200);
  assert.ok(sub1.body.xpEarned >= 100, "Player receives XP with no penalty");

  const sub2 = await jsonFetch("/api/routes/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      playerId: p2.id,
      playerName: p2.name,
      sceneNcId: "NC-001",
      selectedNcId: "NC-001",
      group: "Sistemas Técnicos",
      category: "4. EQUIPAMENTO PADRÃO/SEGURANÇA",
      subgroup: "4.2 Instalações elétricas normal e de emergência",
      elapsedMs: 9200,
      currentStreak: 1,
    }),
  });
  assert.equal(sub2.status, 200);

  const sub3 = await jsonFetch("/api/routes/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      playerId: p3.id,
      playerName: p3.name,
      sceneNcId: "NC-001",
      selectedNcId: "NC-001",
      group: "Segurança Operacional",
      category: "1. SEGURANÇA",
      subgroup: "1.1 Instalações Elétricas Exteriores",
      elapsedMs: 7400,
      currentStreak: 1,
    }),
  });
  assert.equal(sub3.status, 200);

  // 4. Verify final weighted routes
  const finalRes = await jsonFetch("/api/routes/final");
  assert.equal(finalRes.status, 200);
  const { finalRoutes, leaderboard } = finalRes.body;
  assert.equal(finalRoutes.totalPlayers, 3);
  assert.equal(finalRoutes.totalRouteVotes, 3);
  assert.equal(leaderboard.length, 3);

  const nc1 = finalRoutes.ncRoutes.find((r) => r.ncId === "NC-001");
  assert.ok(nc1?.recommendedRoute, "NC-001 should have recommendedRoute");
  assert.equal(nc1.recommendedRoute.group, "Sistemas Técnicos");
  assert.equal(nc1.recommendedRoute.category, "4. EQUIPAMENTO PADRÃO/SEGURANÇA");
  assert.equal(nc1.recommendedRoute.subgroup, "4.2 Instalações elétricas normal e de emergência");
  assert.equal(nc1.changedSubgroup, true);
  assert.equal(nc1.changedCategory, true);
  console.log(`OK: WeightingEngine elected migrated route for NC-001 with ${nc1.consensusPct}% consensus.`);

  // 5. Verify export endpoints
  const expUsers = await jsonFetch("/api/export?type=users");
  const expFinal = await jsonFetch("/api/export?type=final");
  assert.equal(expUsers.status, 200);
  assert.equal(expFinal.status, 200);
  assert.equal(expUsers.body.players.length, 3);
  assert.equal(expFinal.body.ncRoutes.length, 89);
  console.log("OK: Export endpoints return valid user-routes.json and final-weighted-routes.json.");
}

run().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
