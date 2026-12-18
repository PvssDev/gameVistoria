import { get, put } from "@vercel/blob";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { FinalWeightedRoutes, UserRoutesStore } from "../types";
import { getCatalog } from "../catalog";
import { computeFinalWeightedRoutes } from "../weighting";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_USER_ROUTES_PATH = path.join(LOCAL_DATA_DIR, "user-routes.json");
const LOCAL_FINAL_ROUTES_PATH = path.join(LOCAL_DATA_DIR, "final-weighted-routes.json");

const BLOB_USER_ROUTES_KEY = "gamevistoria/user-routes.json";
const BLOB_FINAL_ROUTES_KEY = "gamevistoria/final-weighted-routes.json";

type BlobAccessMode = "public" | "private";
let detectedAccessMode: BlobAccessMode | null =
  process.env.BLOB_ACCESS === "private"
    ? "private"
    : process.env.BLOB_ACCESS === "public"
      ? "public"
      : null;

function isBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function emptyUserRoutes(): UserRoutesStore {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    players: [],
  };
}

function isAccessMismatchError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /access|public|private/i.test(msg) && /store|blob/i.test(msg);
}

function isNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /not found|404|does not exist/i.test(msg);
}

async function readJsonFromBlob<T>(pathname: string): Promise<T | null> {
  const modes: BlobAccessMode[] = detectedAccessMode
    ? [detectedAccessMode]
    : ["public", "private"];

  for (const mode of modes) {
    try {
      const result = await get(pathname, {
        access: mode,
        useCache: false,
      });
      detectedAccessMode = mode;
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      const text = await new Response(result.stream).text();
      return JSON.parse(text) as T;
    } catch (err) {
      if (isNotFoundError(err)) {
        detectedAccessMode = mode;
        return null;
      }
      if (isAccessMismatchError(err) && modes.length > 1) {
        continue;
      }
      throw err;
    }
  }
  return null;
}

async function writeJsonToBlob(pathname: string, data: unknown): Promise<void> {
  const body = JSON.stringify(data, null, 2);
  const modes: BlobAccessMode[] = detectedAccessMode
    ? [detectedAccessMode]
    : ["public", "private"];

  let lastError: unknown;
  for (const mode of modes) {
    try {
      await put(pathname, body, {
        access: mode,
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: "application/json; charset=utf-8",
      });
      detectedAccessMode = mode;
      return;
    } catch (err) {
      lastError = err;
      if (isAccessMismatchError(err) && modes.length > 1) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function readJsonLocal<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return null;
    }
    throw err;
  }
}

async function writeJsonLocal(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, filePath);
}

export async function readUserRoutes(): Promise<UserRoutesStore> {
  if (isBlobEnabled()) {
    const data = await readJsonFromBlob<UserRoutesStore>(BLOB_USER_ROUTES_KEY);
    return data ?? emptyUserRoutes();
  }
  const local = await readJsonLocal<UserRoutesStore>(LOCAL_USER_ROUTES_PATH);
  return local ?? emptyUserRoutes();
}

export async function writeUserRoutes(store: UserRoutesStore): Promise<void> {
  store.updatedAt = new Date().toISOString();
  if (isBlobEnabled()) {
    await writeJsonToBlob(BLOB_USER_ROUTES_KEY, store);
    return;
  }
  await writeJsonLocal(LOCAL_USER_ROUTES_PATH, store);
}

export async function readFinalWeightedRoutes(): Promise<FinalWeightedRoutes> {
  if (isBlobEnabled()) {
    const data = await readJsonFromBlob<FinalWeightedRoutes>(BLOB_FINAL_ROUTES_KEY);
    if (data) return data;
  } else {
    const local = await readJsonLocal<FinalWeightedRoutes>(LOCAL_FINAL_ROUTES_PATH);
    if (local) return local;
  }

  // Fallback inicial: calcula a partir do user-routes atual
  const store = await readUserRoutes();
  const computed = computeFinalWeightedRoutes(getCatalog(), store);
  return computed;
}

export async function writeFinalWeightedRoutes(data: FinalWeightedRoutes): Promise<void> {
  if (isBlobEnabled()) {
    await writeJsonToBlob(BLOB_FINAL_ROUTES_KEY, data);
    return;
  }
  await writeJsonLocal(LOCAL_FINAL_ROUTES_PATH, data);
}

export function getStorageModeInfo(): { mode: "vercel-blob" | "local-fs" } {
  return { mode: isBlobEnabled() ? "vercel-blob" : "local-fs" };
}
