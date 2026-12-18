"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  Bus,
  CheckCircle2,
  ChevronRight,
  Compass,
  Flame,
  Layers,
  MapPin,
  Maximize2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import type { TerminalSectorMission } from "@/lib/catalog";
import type { CatalogData, NcItem, PlayerProfile } from "@/lib/types";
import { GROUP_THEME, GroupIcon } from "./GroupIcon";

interface GameBoardProps {
  catalog: CatalogData;
  missions: TerminalSectorMission[];
  player: PlayerProfile | null;
  onPlayerUpdated: (player: PlayerProfile) => void;
  onNavigateResults: () => void;
}

type LayerStep = 1 | 2 | 3 | 4;

interface SubmissionFeedback {
  xpEarned: number;
  selectedRoute: {
    group: string;
    category: string;
    subgroup: string;
    ncId: string;
    ncText: string;
  };
  consensus: {
    totalVotesForNc: number;
    sameRoutePct: number;
    changedFromOriginal: boolean;
  };
}

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function computeBadges(player: PlayerProfile | null) {
  const count = player ? Object.keys(player.routesByNc ?? {}).length : 0;
  const routes = player ? Object.values(player.routesByNc ?? {}) : [];
  const hasNewPath = routes.some((r) => r.group !== "Outros");
  return [
    { id: "first", label: "Primeira Ronda", unlocked: count >= 1 },
    { id: "ten", label: "Olhar Crítico (10+)", unlocked: count >= 10 },
    { id: "pioneer", label: "Pioneiro de Rota", unlocked: hasNewPath && count >= 3 },
    { id: "half", label: "Meio Terminal (45+)", unlocked: count >= 45 },
    { id: "master", label: "Inspetor Mestre (89)", unlocked: count >= 89 },
  ];
}

export function GameBoard({
  catalog,
  missions,
  player,
  onPlayerUpdated,
  onNavigateResults,
}: GameBoardProps) {
  const [nameInput, setNameInput] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [queueIds, setQueueIds] = useState<string[] | null>(null);
  const [activeMissionTitle, setActiveMissionTitle] = useState<string>("");
  const [queueIndex, setQueueIndex] = useState(0);

  const [step, setStep] = useState<LayerStep>(1);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubgroup, setSelectedSubgroup] = useState<string>("");
  const [selectedNcId, setSelectedNcId] = useState<string>("");

  const [subgroupSearch, setSubgroupSearch] = useState("");
  const [ncSearch, setNcSearch] = useState("");
  const [ncScopeMode, setNcScopeMode] = useState<"suggested" | "all">("suggested");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<SubmissionFeedback | null>(null);
  const [streak, setStreak] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const roundStartRef = useRef<number>(Date.now());

  useEffect(() => {
    roundStartRef.current = Date.now();
  }, [queueIndex, queueIds]);

  const mappedSet = useMemo(
    () => new Set(Object.keys(player?.routesByNc ?? {})),
    [player]
  );

  const currentNc: NcItem | null = useMemo(() => {
    if (!queueIds || queueIndex >= queueIds.length) return null;
    const id = queueIds[queueIndex];
    return catalog.ncs.find((n) => n.id === id) ?? null;
  }, [catalog.ncs, queueIds, queueIndex]);

  const filteredSubgroups = useMemo(() => {
    const q = normalizeSearch(subgroupSearch.trim());
    if (!q) return catalog.subgroups;
    return catalog.subgroups.filter(
      (s) =>
        normalizeSearch(s.name).includes(q) ||
        normalizeSearch(s.originalCategory).includes(q)
    );
  }, [catalog.subgroups, subgroupSearch]);

  const filteredNcs = useMemo(() => {
    const q = normalizeSearch(ncSearch.trim());
    let base = catalog.ncs;

    if (!q && ncScopeMode === "suggested" && currentNc) {
      const subMatches = catalog.ncs.filter(
        (n) =>
          n.originalSubgroup === selectedSubgroup ||
          n.originalCategory === selectedCategory ||
          n.id === currentNc.id
      );
      if (subMatches.length > 0) {
        // Garante que a NC da cena e itens relacionados apareçam de forma natural sem esconder os demais se buscar
        const ids = new Set(subMatches.map((m) => m.id));
        const extra = catalog.ncs.filter((n) => !ids.has(n.id)).slice(0, 6);
        base = [...subMatches, ...extra];
      }
    }

    if (!q) return base;

    return catalog.ncs.filter(
      (n) =>
        normalizeSearch(n.text).includes(q) ||
        normalizeSearch(n.sector).includes(q) ||
        normalizeSearch(n.id).includes(q)
    );
  }, [catalog.ncs, currentNc, ncScopeMode, ncSearch, selectedCategory, selectedSubgroup]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/players/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error ?? "Erro ao entrar.");
        return;
      }
      localStorage.setItem("gv_player_name", data.player.name);
      onPlayerUpdated(data.player);
    } catch {
      setLoginError("Falha de conexão ao criar sessão.");
    } finally {
      setLoginLoading(false);
    }
  }

  function startMission(title: string, ids: string[]) {
    const unmappedFirst = [
      ...ids.filter((id) => !mappedSet.has(id)),
      ...ids.filter((id) => mappedSet.has(id)),
    ];
    setActiveMissionTitle(title);
    setQueueIds(unmappedFirst);
    setQueueIndex(0);
    resetRouteDraft();
    setFeedback(null);
    roundStartRef.current = Date.now();
  }

  function startQuickSprint() {
    const unmapped = catalog.ncs.filter((n) => !mappedSet.has(n.id)).map((n) => n.id);
    const pool = unmapped.length > 0 ? unmapped : catalog.ncs.map((n) => n.id);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
    startMission("Vistoria Rápida (10 Ocorrências)", shuffled);
  }

  function resetRouteDraft() {
    setStep(1);
    setSelectedGroup("");
    setSelectedCategory("");
    setSelectedSubgroup("");
    setSelectedNcId("");
    setSubgroupSearch("");
    setNcSearch("");
    setNcScopeMode("suggested");
  }

  async function handleConfirmRoute() {
    if (!player || !currentNc || !selectedGroup || !selectedCategory || !selectedSubgroup || !selectedNcId) {
      return;
    }
    setSubmitting(true);
    const nextStreak = streak + 1;
    const elapsedMs = Date.now() - roundStartRef.current;

    try {
      const res = await fetch("/api/routes/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: player.id,
          playerName: player.name,
          sceneNcId: currentNc.id,
          selectedNcId,
          group: selectedGroup,
          category: selectedCategory,
          subgroup: selectedSubgroup,
          elapsedMs,
          currentStreak: nextStreak,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error ?? "Erro ao salvar rota.");
        return;
      }

      const chosenNc = catalog.ncs.find((n) => n.id === selectedNcId) ?? currentNc;
      setStreak(nextStreak);
      onPlayerUpdated(data.player);
      setFeedback({
        xpEarned: data.xpEarned,
        selectedRoute: {
          group: selectedGroup,
          category: selectedCategory,
          subgroup: selectedSubgroup,
          ncId: chosenNc.id,
          ncText: chosenNc.text,
        },
        consensus: data.consensus,
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleNextRound() {
    setFeedback(null);
    resetRouteDraft();
    setQueueIndex((idx) => idx + 1);
  }

  // 1) Tela de Login Simples
  if (!player) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl p-6 md:p-10 shadow-2xl">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-medium mb-4">
                <Bus className="w-3.5 h-3.5" />
                Vistoria Colaborativa em Terminais de Ônibus
              </div>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white mb-3">
                Missão Inspetor de Terminal
              </h1>
              <p className="text-slate-300 text-sm md:text-base leading-relaxed mb-6">
                Observe cada ocorrência ilustrada no terminal e monte livremente o caminho mais intuitivo passando pelas 4 camadas:{" "}
                <span className="text-amber-300 font-medium">Grupo → Categoria → Subgrupo → NC</span>.
              </p>

              <div className="space-y-3 text-sm text-slate-300">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Sem resposta incorreta:</strong> você nunca perde pontos e pode mover categorias, subgrupos e NCs livremente.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Ponderação inteligente:</strong> suas rotas são salvas no JSON e ponderadas com todos os inspetores.
                  </span>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleLogin}
              className="rounded-2xl border border-slate-700/70 bg-slate-950/70 p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
                <UserCheck className="w-5 h-5 text-amber-400" />
                Crachá do Inspetor
              </div>
              <p className="text-xs text-slate-400">
                Digite seu nome ou apelido para registrar suas rotas e acompanhar seu XP. Sem senha.
              </p>

              <div>
                <label
                  htmlFor="inspector-name"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Seu nome ou apelido
                </label>
                <input
                  id="inspector-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex.: Pedro, Ana Fiscal, Equipe Norte..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                  required
                  minLength={2}
                />
              </div>

              {loginError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginLoading || nameInput.trim().length < 2}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-semibold py-3 px-4 transition cursor-pointer"
              >
                {loginLoading ? "Preparando crachá..." : "Entrar no Terminal"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // 2) Lobby de Turnos / Missões
  if (!queueIds) {
    const badges = computeBadges(player);
    const pctGlobal = Math.round((mappedSet.size / catalog.totalNcs) * 100);

    return (
      <div className="max-w-6xl mx-auto py-6 px-4 space-y-6">
        {/* Resumo do Jogador */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
              <Compass className="w-4 h-4" />
              Turno Ativo · Sem penalidades, explore livremente
            </div>
            <h2 className="text-2xl font-bold text-white">
              Olá, {player.name}! Escolha sua ronda no terminal
            </h2>
            <p className="text-sm text-slate-400">
              Você já mapeou{" "}
              <span className="text-white font-semibold">{mappedSet.size}</span> de{" "}
              <span className="text-white font-semibold">{catalog.totalNcs}</span>{" "}
              Não Conformidades ({pctGlobal}%).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={startQuickSprint}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold px-5 py-3 text-sm transition cursor-pointer shadow-lg shadow-amber-500/10"
            >
              <Play className="w-4 h-4 fill-current" />
              Vistoria Rápida (10)
            </button>
            <button
              onClick={() =>
                startMission(
                  "Catálogo Completo (89 Ocorrências)",
                  catalog.ncs.map((n) => n.id)
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-100 font-medium px-4 py-3 text-sm transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-sky-400" />
              Todas as 89 NCs
            </button>
          </div>
        </div>

        {/* Progresso e Medalhas */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Cobertura Individual do Terminal</span>
              <span className="font-mono text-amber-300">
                {mappedSet.size}/{catalog.totalNcs} ({pctGlobal}%)
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-800 overflow-hidden mb-4">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${pctGlobal}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {badges.map((b) => (
                <span
                  key={b.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border ${
                    b.unlocked
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-950/60 border-slate-800 text-slate-500"
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  {b.label}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-400 mb-1">Sua Pontuação</div>
              <div className="text-3xl font-bold font-mono text-amber-300">
                {player.stats?.xp ?? 0} <span className="text-sm text-slate-400">XP</span>
              </div>
            </div>
            <button
              onClick={onNavigateResults}
              className="mt-4 inline-flex items-center justify-between w-full rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/15 px-3.5 py-2.5 text-xs font-medium text-sky-300 transition cursor-pointer"
            >
              <span>Ver Árvore Final Ponderada</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Turnos por Setor */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Turnos por Setor do Terminal
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {missions.map((m) => {
              const doneCount = m.ncIds.filter((id) => mappedSet.has(id)).length;
              const pct = Math.round((doneCount / m.ncIds.length) * 100);

              return (
                <button
                  key={m.id}
                  onClick={() => startMission(m.title, m.ncIds)}
                  className="text-left group rounded-2xl border border-slate-800 hover:border-amber-400/50 bg-slate-900/70 hover:bg-slate-900 p-5 transition flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {m.ncIds.length} NCs
                      </span>
                      <span className="text-xs font-mono text-emerald-400">
                        {doneCount}/{m.ncIds.length}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-white group-hover:text-amber-300 transition mb-1">
                      {m.title}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {m.subtitle}
                    </p>
                  </div>

                  <div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mb-3">
                      <div
                        className="h-full bg-amber-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-medium text-amber-300">
                      <span>{doneCount === m.ncIds.length ? "Revisar setor" : "Iniciar ronda"}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3) Fim do Turno / Missão Concluída
  if (!currentNc) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="rounded-3xl border border-emerald-500/30 bg-slate-900/85 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <Award className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-white">Ronda Concluída!</h2>
          <p className="text-sm text-slate-300">
            Todas as ocorrências de <strong className="text-white">{activeMissionTitle}</strong> foram registradas no JSON e já estão ponderadas no mapa coletivo.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setQueueIds(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold px-5 py-2.5 text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Escolher Outro Turno
            </button>
            <button
              onClick={onNavigateResults}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/20 text-sky-300 font-medium px-5 py-2.5 text-sm cursor-pointer"
            >
              Ver Rotas Finais Ponderadas
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const chosenNcObj = catalog.ncs.find((n) => n.id === selectedNcId);
  const existingUserRoute = player.routesByNc[currentNc.id];

  // 4) Mesa de Vistoria (Gameplay Principal em 4 Camadas)
  return (
    <div className="max-w-7xl mx-auto py-5 px-4 space-y-4">
      {/* Barra superior da missão */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setQueueIds(null);
              setFeedback(null);
            }}
            className="text-xs rounded-lg border border-slate-700 hover:border-slate-500 px-3 py-1.5 text-slate-300 hover:text-white transition cursor-pointer"
          >
            ← Setores
          </button>
          <div>
            <div className="text-xs text-slate-400">{activeMissionTitle}</div>
            <div className="text-sm font-semibold text-white">
              Ocorrência {queueIndex + 1} de {queueIds.length}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
            <Flame className="w-3.5 h-3.5" />
            Sequência: {streak}
          </span>
          <button
            onClick={handleNextRound}
            className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 cursor-pointer"
          >
            Pular cena
          </button>
        </div>
      </div>

      {/* Grid Principal */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Coluna Esquerda: Foto Ilustrada + Relato */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-800 bg-slate-900/80 overflow-hidden shadow-xl">
          <div className="relative aspect-video bg-slate-950 group">
            <Image
              src={currentNc.imagePath}
              alt={currentNc.sceneDescription}
              fill
              className="object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 backdrop-blur-sm cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Ampliar foto
            </button>
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 border border-slate-700 px-3 py-1 text-xs font-medium text-amber-300 backdrop-blur-sm">
              <MapPin className="w-3.5 h-3.5" />
              {currentNc.sector}
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                O que está acontecendo na imagem
              </div>
              <p className="text-sm md:text-base text-slate-100 leading-relaxed">
                {currentNc.sceneDescription}
              </p>
            </div>

            {existingUserRoute && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <div className="font-semibold mb-0.5">Você já registrou esta cena antes:</div>
                <div className="text-emerald-300/90">
                  {existingUserRoute.group} › {existingUserRoute.category} ›{" "}
                  {existingUserRoute.subgroup}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
              Navegue pelas 4 camadas ao lado escolhendo onde você procuraria esta ocorrência.{" "}
              <span className="text-slate-200">Não existe resposta incorreta!</span>
            </div>
          </div>
        </div>

        {/* Coluna Direita: Navegação em 4 Camadas */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 md:p-6 space-y-5 shadow-xl">
          {/* Breadcrumb das 4 Camadas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { num: 1 as LayerStep, label: "1. Grupo", val: selectedGroup },
              { num: 2 as LayerStep, label: "2. Categoria", val: selectedCategory },
              { num: 3 as LayerStep, label: "3. Subgrupo", val: selectedSubgroup },
              {
                num: 4 as LayerStep,
                label: "4. NC",
                val: chosenNcObj ? chosenNcObj.id : "",
              },
            ].map((item) => {
              const unlocked =
                item.num === 1 ||
                (item.num === 2 && Boolean(selectedGroup)) ||
                (item.num === 3 && Boolean(selectedCategory)) ||
                (item.num === 4 && Boolean(selectedSubgroup));
              const active = step === item.num && !feedback;

              return (
                <button
                  key={item.num}
                  type="button"
                  disabled={!unlocked || Boolean(feedback)}
                  onClick={() => unlocked && setStep(item.num)}
                  className={`text-left rounded-xl border p-2.5 transition ${
                    active
                      ? "border-amber-400 bg-amber-500/15"
                      : item.val
                        ? "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400"
                        : "border-slate-800 bg-slate-950/60 opacity-60"
                  } ${unlocked && !feedback ? "cursor-pointer" : "cursor-default"}`}
                >
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    {item.label}
                  </div>
                  <div className="text-xs font-medium text-white truncate mt-0.5">
                    {item.val || "Pendente"}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Feedback Pós-Envio */}
          {feedback ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Rota Registrada com Sucesso!
                    </h3>
                    <p className="text-xs text-emerald-200/80">
                      Sua percepção foi gravada e já atualizou a ponderação global.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950">
                  +{feedback.xpEarned} XP
                </span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
                <div className="text-[11px] font-mono uppercase text-slate-400">
                  Caminho criado por você
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-medium">
                    {feedback.selectedRoute.group}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 font-medium">
                    {feedback.selectedRoute.category}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-violet-300 font-medium">
                    {feedback.selectedRoute.subgroup}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-200 font-medium">
                    {feedback.selectedRoute.ncText}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  {feedback.consensus.totalVotesForNc <= 1 ? (
                    <span>
                      <strong className="text-amber-300">Pioneiro!</strong> Você foi o primeiro inspetor a mapear esta NC.
                    </span>
                  ) : (
                    <span>
                      <strong className="text-sky-300">
                        {feedback.consensus.sameRoutePct}%
                      </strong>{" "}
                      dos votos ponderados para esta NC seguiram exatamente esta rota (
                      {feedback.consensus.totalVotesForNc} registros).
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNextRound}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold px-5 py-2.5 text-sm transition cursor-pointer shrink-0"
                >
                  Próxima Ocorrência
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Passo 1: Grupos */}
              {step === 1 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Passo 1 de 4 · Em qual Grupo esta ocorrência faz mais sentido?
                    </h3>
                    <p className="text-xs text-slate-400">
                      Escolha livremente o grande grupo onde você procuraria esse problema.
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {catalog.groups.map((g) => {
                      const theme = GROUP_THEME[g.name] ?? GROUP_THEME["Outros"];
                      const isSelected = selectedGroup === g.name;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            setSelectedGroup(g.name);
                            setStep(2);
                          }}
                          className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                            isSelected
                              ? theme.activeBg
                              : `border-slate-800 bg-slate-950/60 ${theme.border}`
                          }`}
                        >
                          <div className="flex items-center gap-2.5 mb-1.5">
                            <span className={theme.iconColor}>
                              <GroupIcon iconName={g.icon} className="w-5 h-5" />
                            </span>
                            <span className="font-semibold text-sm text-white">
                              {g.name}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {g.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Passo 2: Categorias */}
              {step === 2 && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Passo 2 de 4 · Escolha a Categoria dentro de &ldquo;{selectedGroup}&rdquo;
                    </h3>
                    <p className="text-xs text-slate-400">
                      Qualquer Categoria pode ser associada a qualquer Grupo.
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {catalog.categories.map((c) => {
                      const isSelected = selectedCategory === c.name;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(c.name);
                            setStep(3);
                          }}
                          className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                            isSelected
                              ? "border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/40"
                              : "border-slate-800 bg-slate-950/60 hover:border-sky-400/50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-white">
                              {c.name}
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Passo 3: Subgrupos */}
              {step === 3 && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Passo 3 de 4 · Escolha o Subgrupo
                      </h3>
                      <p className="text-xs text-slate-400">
                        Todos os 30 subgrupos estão liberados para ir para qualquer categoria.
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={subgroupSearch}
                      onChange={(e) => setSubgroupSearch(e.target.value)}
                      placeholder="Filtrar subgrupo (ex.: extintor, piso, sanitário, iluminação...)"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                    />
                  </div>

                  <div className="max-h-80 overflow-y-auto custom-scroll space-y-2 pr-1">
                    {filteredSubgroups.map((s) => {
                      const isSelected = selectedSubgroup === s.name;
                      const sameAsCat = s.originalCategory === selectedCategory;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSelectedSubgroup(s.name);
                            setStep(4);
                          }}
                          className={`w-full text-left rounded-xl border px-4 py-3 transition flex items-center justify-between gap-3 cursor-pointer ${
                            isSelected
                              ? "border-violet-400 bg-violet-500/15"
                              : "border-slate-800 bg-slate-950/60 hover:border-violet-400/50"
                          }`}
                        >
                          <div>
                            <div className="text-sm font-medium text-white">
                              {s.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Origem planilha: {s.originalCategory}
                            </div>
                          </div>
                          {sameAsCat && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 shrink-0">
                              mesma cat.
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Passo 4: Seleção da NC */}
              {step === 4 && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Passo 4 de 4 · Selecione a Não Conformidade (NC)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Vincule a NC correspondente à foto dentro de &ldquo;{selectedSubgroup}&rdquo;.
                      </p>
                    </div>

                    <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setNcScopeMode("suggested")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                          ncScopeMode === "suggested"
                            ? "bg-amber-400 text-slate-950 font-semibold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Contextuais
                      </button>
                      <button
                        type="button"
                        onClick={() => setNcScopeMode("all")}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                          ncScopeMode === "all"
                            ? "bg-amber-400 text-slate-950 font-semibold"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Todas (89)
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ncSearch}
                      onChange={(e) => setNcSearch(e.target.value)}
                      placeholder="Buscar em todas as 89 NCs..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>

                  <div className="max-h-72 overflow-y-auto custom-scroll space-y-2 pr-1">
                    {filteredNcs.map((n) => {
                      const isSelected = selectedNcId === n.id;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setSelectedNcId(n.id)}
                          className={`w-full text-left rounded-xl border px-4 py-3 transition cursor-pointer ${
                            isSelected
                              ? "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/40"
                              : "border-slate-800 bg-slate-950/60 hover:border-emerald-400/50"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-medium text-white leading-snug">
                              {n.text}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                              {n.id}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Subgrupo na planilha: {n.originalSubgroup}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={!selectedNcId || submitting}
                      onClick={handleConfirmRoute}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 font-semibold px-6 py-3 text-sm transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting ? "Salvando rota..." : "Confirmar Rota da Vistoria"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal de Zoom na Foto */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="max-w-4xl w-full rounded-2xl border border-slate-700 bg-slate-900 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-medium text-white">{currentNc.sector}</span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative w-full h-[70vh] bg-slate-950">
              <Image
                src={currentNc.imagePath}
                alt={currentNc.sceneDescription}
                fill
                className="object-contain"
              />
            </div>
            <p className="p-4 text-sm text-slate-200 border-t border-slate-800">
              {currentNc.sceneDescription}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
