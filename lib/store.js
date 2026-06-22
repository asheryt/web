import { kv } from "@vercel/kv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localFile = path.join(__dirname, "..", "server", "applications.json");
const APPS_KEY = "asherscales:applications";

function useKv() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

function readLocal() {
  try {
    return JSON.parse(fs.readFileSync(localFile, "utf8"));
  } catch {
    return { applications: [] };
  }
}

function writeLocal(data) {
  fs.mkdirSync(path.dirname(localFile), { recursive: true });
  fs.writeFileSync(localFile, JSON.stringify(data, null, 2));
}

export async function loadApps() {
  if (useKv()) {
    return (await kv.get(APPS_KEY)) || { applications: [] };
  }
  return readLocal();
}

export async function saveApps(data) {
  if (useKv()) {
    await kv.set(APPS_KEY, data);
    return;
  }
  writeLocal(data);
}

export async function findApp(id) {
  const data = await loadApps();
  return data.applications.find((app) => app.id === id) || null;
}

export async function updateApp(id, patch) {
  const data = await loadApps();
  const index = data.applications.findIndex((app) => app.id === id);
  if (index === -1) return null;
  data.applications[index] = {
    ...data.applications[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await saveApps(data);
  return data.applications[index];
}

export async function createApp(application) {
  const data = await loadApps();
  data.applications.unshift(application);
  await saveApps(data);
  return application;
}

export function getBaseUrl() {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
