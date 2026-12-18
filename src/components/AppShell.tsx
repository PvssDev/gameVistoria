"use client";

import { useEffect, useState } from "react";
import { Bus, FolderTree, Gamepad2, LogOut } from "lucide-react";
import type { TerminalSectorMission } from "@/lib/catalog";
import type { CatalogData, PlayerProfile } from "@/lib/types";
import { FinalTaxonomyPanel } from "./FinalTaxonomyPanel";
import { GameBoard } from "./GameBoard";

interface AppShellProps {
  catalog: CatalogData;
  missions: TerminalSectorMission[];
}

export function AppShell({ catalog, missions }: AppShellProps) {
  const [view, setView] = useState<"game" | "results">("game");
  const [player, setPlayer] = useState<PlayerProfile | null>(null);

  useEffect(() => {
    const savedName = localStorage.getItem("gv_player_name");
    if (!savedName) return;

    fetch("/api/players/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: savedName }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.player) setPlayer(data.player);
      })
      .catch(() => {
        // Ignora silenciosamente falha de restauração automática
      });
  }, []);

  function handleSwitchPlayer() {
    localStorage.removeItem("gv_player_name");
    setPlayer(null);
    setView("game");
  }

  return (
    <div className="min-h-screen flex flex-col terminal-grid-bg">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md shadow-amber-500/20">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">
                gameVistoria
              </div>
              <div className="text-[11px] text-slate-400 hidden sm:block">
                Mapeamento Intuitivo de NCs · Terminais de Ônibus
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setView("game")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                view === "game"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Mesa de Vistoria
            </button>
            <button
              type="button"
              onClick={() => setView("results")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                view === "results"
                  ? "bg-sky-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <FolderTree className="w-3.5 h-3.5" />
              Rotas Finais (JSON)
            </button>
          </nav>

          {player ? (
            <div className="flex items-center gap-2.5">
              <div className="hidden md:block text-right">
                <div className="text-xs font-semibold text-white">
                  {player.name}
                </div>
                <div className="text-[11px] font-mono text-amber-300">
                  {player.stats?.xp ?? 0} XP · {Object.keys(player.routesByNc ?? {}).length}/{catalog.totalNcs}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSwitchPlayer}
                title="Trocar jogador"
                className="p-2 rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-600 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:block text-xs text-slate-400 font-mono">
              89 NCs · Aba NCP
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">
        {view === "game" ? (
          <GameBoard
            catalog={catalog}
            missions={missions}
            player={player}
            onPlayerUpdated={setPlayer}
            onNavigateResults={() => setView("results")}
          />
        ) : (
          <FinalTaxonomyPanel totalCatalogNcs={catalog.totalNcs} />
        )}
      </main>
    </div>
  );
}
