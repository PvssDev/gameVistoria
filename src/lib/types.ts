export interface GroupItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  originalNcCount: number;
}

export interface SubgroupItem {
  id: string;
  name: string;
  originalCategory: string;
  originalNcCount: number;
}

export interface NcMetadata {
  tipo: string;
  fundamento: string;
  referencia: string;
  propSocicam: string;
  criticidade: string;
  prazoRecomendadoDias: string;
  manutencaoCorretivaDias: string;
  manutencaoPreventiva: string;
}

export interface NcItem {
  id: string;
  rowNumber: number;
  text: string;
  originalCategory: string;
  originalSubgroup: string;
  sector: string;
  sceneDescription: string;
  imagePath: string;
  metadata: NcMetadata;
}

export interface CatalogData {
  version: number;
  sourceSheet: string;
  totalNcs: number;
  totalCategories: number;
  totalSubgroups: number;
  groups: GroupItem[];
  categories: CategoryItem[];
  subgroups: SubgroupItem[];
  ncs: NcItem[];
}

export interface UserRouteRecord {
  sceneNcId: string;
  selectedNcId: string;
  selectedNcText: string;
  group: string;
  category: string;
  subgroup: string;
  elapsedMs: number;
  recordedAt: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  createdAt: string;
  lastActiveAt: string;
  stats: {
    totalInspections: number;
    xp: number;
    bestStreak: number;
  };
  routesByNc: Record<string, UserRouteRecord>;
  mappings: {
    ncToSubgroup: Record<string, string>;
    subgroupToCategory: Record<string, string>;
    categoryToGroup: Record<string, string>;
  };
}

export interface UserRoutesStore {
  version: number;
  updatedAt: string;
  players: PlayerProfile[];
}

export interface LayerMappingResult {
  key: string;
  originalTarget?: string;
  winningTarget: string;
  changedFromOriginal: boolean;
  consensusPct: number;
  totalWeight: number;
  distribution: Record<string, number>;
}

export interface AlternativeRouteSummary {
  group: string;
  category: string;
  subgroup: string;
  weight: number;
  pct: number;
}

export interface NcFinalRoute {
  ncId: string;
  ncText: string;
  sector: string;
  originalRoute: {
    category: string;
    subgroup: string;
  };
  recommendedRoute: {
    group: string;
    category: string;
    subgroup: string;
    ncId: string;
  } | null;
  directTopRoute: {
    group: string;
    category: string;
    subgroup: string;
    ncId: string;
  } | null;
  consensusPct: number;
  totalVotes: number;
  changedSubgroup: boolean;
  changedCategory: boolean;
  topAlternativeRoutes: AlternativeRouteSummary[];
}

export interface TreeNcEntry {
  ncId: string;
  text: string;
  consensusPct: number;
  totalVotes: number;
  changedSubgroup: boolean;
  changedCategory: boolean;
}

export interface FinalWeightedRoutes {
  generatedAt: string;
  totalPlayers: number;
  totalRouteVotes: number;
  summary: {
    mappedNcsCount: number;
    ncsMigratedSubgroup: number;
    subgroupsMigratedCategory: number;
  };
  categoryToGroup: Array<{
    category: string;
    winningGroup: string;
    consensusPct: number;
    totalWeight: number;
    distribution: Record<string, number>;
  }>;
  subgroupToCategory: Array<{
    subgroup: string;
    originalCategory: string;
    winningCategory: string;
    changedFromOriginal: boolean;
    consensusPct: number;
    totalWeight: number;
    distribution: Record<string, number>;
  }>;
  ncRoutes: NcFinalRoute[];
  tree: Record<string, Record<string, Record<string, TreeNcEntry[]>>>;
}
