import type {
  AlternativeRouteSummary,
  CatalogData,
  FinalWeightedRoutes,
  NcFinalRoute,
  PlayerProfile,
  TreeNcEntry,
  UserRoutesStore,
} from "./types";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/**
 * Calcula o peso do voto de um jogador em uma rota específica sem penalização por opinião divergente.
 */
export function computeVoteWeight(elapsedMs: number, playerTotalInspections: number): number {
  const timeFactor = elapsedMs >= 1500 ? 1.0 : 0.5;
  const engagementFactor = 1.0 + Math.min(0.2, (Math.max(playerTotalInspections, 1) / 20) * 0.2);
  return round4(1.0 * timeFactor * engagementFactor);
}

function pickWinner(
  distribution: Record<string, number>,
  tieBreaker?: string
): { winner: string; totalWeight: number; consensusPct: number } {
  const entries = Object.entries(distribution);
  const totalWeight = entries.reduce((acc, [, w]) => acc + w, 0);

  if (entries.length === 0 || totalWeight === 0) {
    return {
      winner: tieBreaker ?? "Sem votos",
      totalWeight: 0,
      consensusPct: 0,
    };
  }

  entries.sort((a, b) => {
    if (Math.abs(b[1] - a[1]) > 1e-9) return b[1] - a[1];
    if (tieBreaker && a[0] === tieBreaker) return -1;
    if (tieBreaker && b[0] === tieBreaker) return 1;
    return a[0].localeCompare(b[0], "pt-BR");
  });

  const [winner, winnerWeight] = entries[0];
  return {
    winner,
    totalWeight: round2(totalWeight),
    consensusPct: round2((winnerWeight / totalWeight) * 100),
  };
}

function roundDistribution(dist: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(dist)) {
    out[k] = round2(v);
  }
  return out;
}

/**
 * Agrega todas as rotas de usuários e gera o JSON final ponderado com a taxonomia mais intuitiva.
 */
export function computeFinalWeightedRoutes(
  catalog: CatalogData,
  store: UserRoutesStore
): FinalWeightedRoutes {
  const catGroupVotes: Record<string, Record<string, number>> = {};
  const subCatVotes: Record<string, Record<string, number>> = {};
  const ncSubVotes: Record<string, Record<string, number>> = {};
  const ncDirectRouteVotes: Record<
    string,
    Record<string, { group: string; category: string; subgroup: string; weight: number }>
  > = {};
  const ncVoteCounts: Record<string, number> = {};

  for (const c of catalog.categories) catGroupVotes[c.name] = {};
  for (const s of catalog.subgroups) subCatVotes[s.name] = {};
  for (const n of catalog.ncs) {
    ncSubVotes[n.id] = {};
    ncDirectRouteVotes[n.id] = {};
    ncVoteCounts[n.id] = 0;
  }

  let totalRouteVotes = 0;

  for (const player of store.players) {
    const routes = Object.values(player.routesByNc ?? {});
    const totalInspections = Math.max(player.stats?.totalInspections ?? 0, routes.length);

    for (const route of routes) {
      const ncId = route.selectedNcId || route.sceneNcId;
      if (!ncSubVotes[ncId]) continue;

      const weight = computeVoteWeight(route.elapsedMs ?? 2000, totalInspections);
      totalRouteVotes += 1;
      ncVoteCounts[ncId] = (ncVoteCounts[ncId] ?? 0) + 1;

      if (route.category && route.group) {
        catGroupVotes[route.category] = catGroupVotes[route.category] ?? {};
        catGroupVotes[route.category][route.group] =
          (catGroupVotes[route.category][route.group] ?? 0) + weight;
      }

      if (route.subgroup && route.category) {
        subCatVotes[route.subgroup] = subCatVotes[route.subgroup] ?? {};
        subCatVotes[route.subgroup][route.category] =
          (subCatVotes[route.subgroup][route.category] ?? 0) + weight;
      }

      if (route.subgroup) {
        ncSubVotes[ncId][route.subgroup] = (ncSubVotes[ncId][route.subgroup] ?? 0) + weight;
      }

      const tupleKey = `${route.group}|||${route.category}|||${route.subgroup}`;
      const existingTuple = ncDirectRouteVotes[ncId][tupleKey];
      if (existingTuple) {
        existingTuple.weight += weight;
      } else {
        ncDirectRouteVotes[ncId][tupleKey] = {
          group: route.group,
          category: route.category,
          subgroup: route.subgroup,
          weight,
        };
      }
    }
  }

  const categoryToGroup = catalog.categories.map((cat) => {
    const dist = catGroupVotes[cat.name] ?? {};
    const { winner, totalWeight, consensusPct } = pickWinner(dist, "Outros");
    return {
      category: cat.name,
      winningGroup: totalWeight > 0 ? winner : "Aguardando votos",
      consensusPct,
      totalWeight,
      distribution: roundDistribution(dist),
    };
  });

  const winningGroupByCategory = new Map(
    categoryToGroup.map((item) => [item.category, item.winningGroup])
  );

  let subgroupsMigratedCategory = 0;
  const subgroupToCategory = catalog.subgroups.map((sub) => {
    const dist = subCatVotes[sub.name] ?? {};
    const { winner, totalWeight, consensusPct } = pickWinner(dist, sub.originalCategory);
    const changedFromOriginal = totalWeight > 0 && winner !== sub.originalCategory;
    if (changedFromOriginal) subgroupsMigratedCategory += 1;

    return {
      subgroup: sub.name,
      originalCategory: sub.originalCategory,
      winningCategory: winner,
      changedFromOriginal,
      consensusPct,
      totalWeight,
      distribution: roundDistribution(dist),
    };
  });

  const winningCategoryBySubgroup = new Map(
    subgroupToCategory.map((item) => [item.subgroup, item.winningCategory])
  );

  let ncsMigratedSubgroup = 0;
  let mappedNcsCount = 0;
  const tree: Record<string, Record<string, Record<string, TreeNcEntry[]>>> = {};

  const ncRoutes: NcFinalRoute[] = catalog.ncs.map((nc) => {
    const subDist = ncSubVotes[nc.id] ?? {};
    const subWinner = pickWinner(subDist, nc.originalSubgroup);
    const votes = ncVoteCounts[nc.id] ?? 0;

    const directEntries = Object.values(ncDirectRouteVotes[nc.id] ?? {}).sort(
      (a, b) => b.weight - a.weight
    );
    const totalDirectWeight = directEntries.reduce((acc, item) => acc + item.weight, 0);

    const topAlternativeRoutes: AlternativeRouteSummary[] = directEntries
      .slice(0, 5)
      .map((item) => ({
        group: item.group,
        category: item.category,
        subgroup: item.subgroup,
        weight: round2(item.weight),
        pct: totalDirectWeight > 0 ? round2((item.weight / totalDirectWeight) * 100) : 0,
      }));

    const directTopRoute =
      directEntries.length > 0
        ? {
            group: directEntries[0].group,
            category: directEntries[0].category,
            subgroup: directEntries[0].subgroup,
            ncId: nc.id,
          }
        : null;

    if (votes === 0) {
      return {
        ncId: nc.id,
        ncText: nc.text,
        sector: nc.sector,
        originalRoute: {
          category: nc.originalCategory,
          subgroup: nc.originalSubgroup,
        },
        recommendedRoute: null,
        directTopRoute: null,
        consensusPct: 0,
        totalVotes: 0,
        changedSubgroup: false,
        changedCategory: false,
        topAlternativeRoutes: [],
      };
    }

    mappedNcsCount += 1;
    const winningSubgroup = subWinner.winner;
    const winningCategory =
      winningCategoryBySubgroup.get(winningSubgroup) ?? nc.originalCategory;
    const winningGroup =
      winningGroupByCategory.get(winningCategory) ?? directEntries[0]?.group ?? "Outros";

    const changedSubgroup = winningSubgroup !== nc.originalSubgroup;
    const changedCategory = winningCategory !== nc.originalCategory;
    if (changedSubgroup) ncsMigratedSubgroup += 1;

    tree[winningGroup] = tree[winningGroup] ?? {};
    tree[winningGroup][winningCategory] = tree[winningGroup][winningCategory] ?? {};
    tree[winningGroup][winningCategory][winningSubgroup] =
      tree[winningGroup][winningCategory][winningSubgroup] ?? [];
    tree[winningGroup][winningCategory][winningSubgroup].push({
      ncId: nc.id,
      text: nc.text,
      consensusPct: subWinner.consensusPct,
      totalVotes: votes,
      changedSubgroup,
      changedCategory,
    });

    return {
      ncId: nc.id,
      ncText: nc.text,
      sector: nc.sector,
      originalRoute: {
        category: nc.originalCategory,
        subgroup: nc.originalSubgroup,
      },
      recommendedRoute: {
        group: winningGroup,
        category: winningCategory,
        subgroup: winningSubgroup,
        ncId: nc.id,
      },
      directTopRoute,
      consensusPct: subWinner.consensusPct,
      totalVotes: votes,
      changedSubgroup,
      changedCategory,
      topAlternativeRoutes,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    totalPlayers: store.players.length,
    totalRouteVotes,
    summary: {
      mappedNcsCount,
      ncsMigratedSubgroup,
      subgroupsMigratedCategory,
    },
    categoryToGroup,
    subgroupToCategory,
    ncRoutes,
    tree,
  };
}

/**
 * Recalcula o resumo de mapeamentos individuais do jogador a partir das rotas registradas.
 */
export function rebuildPlayerMappings(player: PlayerProfile): PlayerProfile["mappings"] {
  const ncToSubgroup: Record<string, string> = {};
  const subgroupToCategory: Record<string, string> = {};
  const categoryToGroup: Record<string, string> = {};

  const ordered = Object.values(player.routesByNc).sort((a, b) =>
    a.recordedAt.localeCompare(b.recordedAt)
  );

  for (const r of ordered) {
    const ncId = r.selectedNcId || r.sceneNcId;
    ncToSubgroup[ncId] = r.subgroup;
    subgroupToCategory[r.subgroup] = r.category;
    categoryToGroup[r.category] = r.group;
  }

  return {
    ncToSubgroup,
    subgroupToCategory,
    categoryToGroup,
  };
}
