"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronRight,
  Download,
  FolderTree,
  RefreshCw,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import type { FinalWeightedRoutes } from "@/lib/types";
import { GROUP_THEME } from "./GroupIcon";

interface LeaderboardEntry {
  id: string;
  name: string;
  totalInspections: number;
  xp: number;
  bestStreak: number;
  lastActiveAt: string;
}

interface FinalTaxonomyPanelProps {
  totalCatalogNcs: number;
}

export function FinalTaxonomyPanel({ totalCatalogNcs }: FinalTaxonomyPanelProps) {
  const [finalRoutes, setFinalRoutes] = useState<FinalWeightedRoutes | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [storageMode, setStorageMode] = useState<string>("local-fs");
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);

  const [activeTab, setActiveTab] = useState<"tree" | "migrations" | "players">("tree");
  const [search, setSearch] = useState("");
  const [onlyMigrated, setOnlyMigrated] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  async function fetchFinalPayload() {
    const res = await fetch("/api/routes/final", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) return;
    setFinalRoutes(data.finalRoutes);
    setLeaderboard(data.leaderboard ?? []);
    setStorageMode(data.storage?.mode ?? "local-fs");
    const initialExpand: Record<string, boolean> = {};
    for (const g of Object.keys(data.finalRoutes?.tree ?? {})) {
      initialExpand[g] = true;
    }
    setExpandedGroups(initialExpand);
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/routes/final", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setFinalRoutes(data.finalRoutes);
        setLeaderboard(data.leaderboard ?? []);
        setStorageMode(data.storage?.mode ?? "local-fs");
        const initialExpand: Record<string, boolean> = {};
        for (const g of Object.keys(data.finalRoutes?.tree ?? {})) {
          initialExpand[g] = true;
        }
        setExpandedGroups(initialExpand);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRecalculate() {
    setRecalculating(true);
    try {
      const res = await fetch("/api/routes/recalculate", { method: "POST" });
      if (res.ok) {
        await fetchFinalPayload();
      }
    } finally {
      setRecalculating(false);
    }
  }

  const filteredNcRoutes = useMemo(() => {
    if (!finalRoutes) return [];
    const q = search.trim().toLowerCase();
    return finalRoutes.ncRoutes.filter((r) => {
      if (onlyMigrated && !r.changedSubgroup && !r.changedCategory) return false;
      if (!q) return true;
      return (
        r.ncText.toLowerCase().includes(q) ||
        r.ncId.toLowerCase().includes(q) ||
        r.originalRoute.subgroup.toLowerCase().includes(q) ||
        (r.recommendedRoute?.subgroup.toLowerCase().includes(q) ?? false) ||
        (r.recommendedRoute?.group.toLowerCase().includes(q) ?? false)
      );
    });
  }, [finalRoutes, onlyMigrated, search]);

  if (loading || !finalRoutes) {
    return (
      <div className="max-w-6xl mx-auto py-16 px-4 text-center text-slate-400">
        Carregando consolidação ponderada das rotas...
      </div>
    );
  }

  const treeGroups = Object.entries(finalRoutes.tree);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 space-y-6">
      {/* Cabeçalho e Botões de Exportação */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-sky-300 mb-1">
            <FolderTree className="w-4 h-4" />
            JSON Final Ponderado · Persistência:{" "}
            <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300">
              {storageMode === "vercel-blob" ? "Vercel Blob" : "Disco Local (JSON)"}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white">
            Taxonomia Intuitiva &amp; Consenso dos Inspetores
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Última atualização:{" "}
            {new Date(finalRoutes.generatedAt).toLocaleString("pt-BR")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRecalculate}
            disabled={recalculating}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium px-3.5 py-2.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? "animate-spin" : ""}`} />
            Recalcular Ponderação
          </button>
          <a
            href="/api/export?type=final"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold px-4 py-2.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            final-weighted-routes.json
          </a>
          <a
            href="/api/export?type=users"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/20 text-sky-200 text-xs font-medium px-4 py-2.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            user-routes.json
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Jogadores no JSON", value: finalRoutes.totalPlayers, color: "text-white" },
          { label: "Rotas Registradas", value: finalRoutes.totalRouteVotes, color: "text-sky-300" },
          {
            label: "NCs Mapeadas",
            value: `${finalRoutes.summary.mappedNcsCount}/${totalCatalogNcs}`,
            color: "text-emerald-300",
          },
          {
            label: "NCs Migradas (Subgrupo)",
            value: finalRoutes.summary.ncsMigratedSubgroup,
            color: "text-amber-300",
          },
          {
            label: "Subgrupos Migrados (Cat.)",
            value: finalRoutes.summary.subgroupsMigratedCategory,
            color: "text-violet-300",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="text-[11px] text-slate-400">{kpi.label}</div>
            <div className={`text-2xl font-bold font-mono mt-1 ${kpi.color}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Abas */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: "tree" as const, label: "Árvore Final Ponderada", icon: FolderTree },
          { id: "migrations" as const, label: "Comparativo Planilha vs. Intuitivo", icon: ArrowRightLeft },
          { id: "players" as const, label: "Inspetores & Ranking", icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-amber-400 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Aba 1: Árvore Consolidada */}
      {activeTab === "tree" && (
        <div className="space-y-4">
          {treeGroups.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-sm text-slate-400">
              Ainda não há rotas registradas pelos jogadores. Faça a primeira vistoria na aba{" "}
              <strong className="text-white">Mesa de Vistoria</strong> para gerar a árvore ponderada!
            </div>
          ) : (
            treeGroups.map(([groupName, categoriesMap]) => {
              const theme = GROUP_THEME[groupName] ?? GROUP_THEME["Outros"];
              const isExpanded = expandedGroups[groupName] ?? true;
              const catEntries = Object.entries(categoriesMap);

              return (
                <div
                  key={groupName}
                  className="rounded-2xl border border-slate-800 bg-slate-900/75 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [groupName]: !isExpanded,
                      }))
                    }
                    className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800/40 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                      <span className={`px-3 py-1 rounded-lg border text-xs font-semibold ${theme.badge}`}>
                        {groupName}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">
                      {catEntries.length} categoria(s)
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-5 space-y-4 border-t border-slate-800/70 pt-4">
                      {catEntries.map(([catName, subMap]) => (
                        <div
                          key={catName}
                          className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
                        >
                          <div className="text-sm font-semibold text-sky-300">
                            {catName}
                          </div>

                          <div className="space-y-3 pl-3 border-l border-slate-800">
                            {Object.entries(subMap).map(([subName, ncs]) => (
                              <div key={subName} className="space-y-1.5">
                                <div className="text-xs font-semibold text-violet-300">
                                  {subName}{" "}
                                  <span className="font-mono text-slate-500">
                                    ({ncs.length})
                                  </span>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-2">
                                  {ncs.map((nc) => (
                                    <div
                                      key={nc.ncId}
                                      className="rounded-lg border border-slate-800/90 bg-slate-900/80 px-3 py-2 text-xs flex items-start justify-between gap-2"
                                    >
                                      <div>
                                        <span className="font-mono text-[10px] text-slate-400 mr-1.5">
                                          {nc.ncId}
                                        </span>
                                        <span className="text-slate-200">{nc.text}</span>
                                        {(nc.changedSubgroup || nc.changedCategory) && (
                                          <div className="mt-1">
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                                              Migrou da planilha original
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                      <span className="font-mono text-[11px] text-emerald-300 shrink-0">
                                        {nc.consensusPct}%
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Aba 2: Comparativo Planilha vs Intuitivo */}
      {activeTab === "migrations" && (
        <div className="space-y-5">
          {/* Mapeamento Categorias -> Grupos */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <h3 className="text-sm font-semibold text-white mb-3">
              Consolidação: Categorias → Grupos
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {finalRoutes.categoryToGroup.map((item) => (
                <div
                  key={item.category}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-1"
                >
                  <div className="text-xs font-semibold text-sky-300">
                    {item.category}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-300 font-medium">
                      → {item.winningGroup}
                    </span>
                    <span className="font-mono text-slate-400">
                      {item.consensusPct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Filtro das 89 NCs */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar por NC, subgrupo ou grupo..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyMigrated}
                  onChange={(e) => setOnlyMigrated(e.target.checked)}
                  className="rounded border-slate-600 accent-amber-400"
                />
                Mostrar apenas NCs que migraram
              </label>
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto custom-scroll pr-1">
              {filteredNcRoutes.map((r) => (
                <div
                  key={r.ncId}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 grid md:grid-cols-12 gap-3 items-center text-xs"
                >
                  <div className="md:col-span-5">
                    <span className="font-mono text-[10px] text-slate-400 mr-2">
                      {r.ncId}
                    </span>
                    <span className="text-white font-medium">{r.ncText}</span>
                  </div>
                  <div className="md:col-span-3 text-slate-400">
                    <div className="text-[10px] uppercase font-mono">Planilha NCP</div>
                    <div>{r.originalRoute.category}</div>
                    <div className="text-slate-500">{r.originalRoute.subgroup}</div>
                  </div>
                  <div className="md:col-span-3">
                    <div className="text-[10px] uppercase font-mono text-emerald-400">
                      Rota Ponderada
                    </div>
                    {r.recommendedRoute ? (
                      <>
                        <div className="text-amber-300 font-medium">
                          {r.recommendedRoute.group} › {r.recommendedRoute.category}
                        </div>
                        <div className="text-violet-300">
                          {r.recommendedRoute.subgroup}
                        </div>
                      </>
                    ) : (
                      <div className="text-slate-500">Aguardando votos</div>
                    )}
                  </div>
                  <div className="md:col-span-1 text-right font-mono">
                    {r.totalVotes > 0 ? (
                      <span className="text-emerald-300">{r.consensusPct}%</span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Aba 3: Inspetores */}
      {activeTab === "players" && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
            <Trophy className="w-4 h-4 text-amber-400" />
            Inspetores Participantes ({leaderboard.length})
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-400">
              Nenhum inspetor registrado ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-800 font-mono text-amber-300 flex items-center justify-center font-bold">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {entry.name}
                      </div>
                      <div className="text-slate-400">
                        {entry.totalInspections}/{totalCatalogNcs} NCs mapeadas
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-amber-300">
                    {entry.xp} XP
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
