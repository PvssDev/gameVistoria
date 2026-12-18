import catalogRaw from "../../data/catalog-base.json";
import type { CatalogData, NcItem } from "./types";

const catalog = catalogRaw as CatalogData;

export function getCatalog(): CatalogData {
  return catalog;
}

export function getNcById(ncId: string): NcItem | undefined {
  return catalog.ncs.find((nc) => nc.id === ncId);
}

export interface TerminalSectorMission {
  id: string;
  title: string;
  subtitle: string;
  sectors: string[];
  ncIds: string[];
}

const SECTOR_GROUPS: Array<{
  id: string;
  title: string;
  subtitle: string;
  match: (sector: string) => boolean;
}> = [
  {
    id: "plataformas-e-pista",
    title: "Turno 1: Plataformas e Pista",
    subtitle: "Embarque, pisos, cobertura das baias e sinalização de tráfego",
    match: (s) =>
      /plataforma|pista|cobertura|embarque|pátio/i.test(s),
  },
  {
    id: "fachada-acessos-entorno",
    title: "Turno 2: Fachada, Acessos e Entorno",
    subtitle: "Fachadas, muros, rampas, acessos externos, jardins e estacionamento",
    match: (s) =>
      /fachada|acesso|entorno|jardim|perímetro|estacionamento|rampa|escada/i.test(s),
  },
  {
    id: "sanitarios-e-saneamento",
    title: "Turno 3: Sanitários e Saneamento",
    subtitle: "Banheiros, água potável, reservatório, esgoto, drenagem e resíduos",
    match: (s) =>
      /sanitário|resíduo|esgoto|drenagem|reservatório/i.test(s),
  },
  {
    id: "sistemas-eletrica-seguranca",
    title: "Turno 4: Sistemas, Elétrica e Segurança",
    subtitle: "Painéis elétricos, iluminação, incêndio, CFTV, som e SPDA",
    match: (s) =>
      /técnica|elétric|segurança|subestação|cco|ti|depósito/i.test(s),
  },
  {
    id: "saguão-apoio-gestao",
    title: "Turno 5: Saguão, Apoio e Gestão",
    subtitle: "Sala de espera, bilheterias, painéis, bebedouros, alimentação e administração",
    match: (s) =>
      /saguão|espera|bilheteria|apoio|informações|alimentação|administração|corredor|parede|pilar|estrutura|circulação/i.test(s),
  },
];

export function getSectorMissions(): TerminalSectorMission[] {
  const assigned = new Set<string>();
  const missions: TerminalSectorMission[] = SECTOR_GROUPS.map((group) => {
    const matching = catalog.ncs.filter((nc) => {
      if (assigned.has(nc.id)) return false;
      return group.match(nc.sector);
    });
    matching.forEach((nc) => assigned.add(nc.id));
    const sectors = Array.from(new Set(matching.map((m) => m.sector)));
    return {
      id: group.id,
      title: group.title,
      subtitle: group.subtitle,
      sectors,
      ncIds: matching.map((m) => m.id),
    };
  });

  const remaining = catalog.ncs.filter((nc) => !assigned.has(nc.id));
  if (remaining.length > 0 && missions.length > 0) {
    missions[missions.length - 1].ncIds.push(...remaining.map((r) => r.id));
  }

  return missions.filter((m) => m.ncIds.length > 0);
}
