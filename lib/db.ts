import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Job, JobSearchInput, StudentProfile } from "./types";

const dbPath = process.env.DATABASE_URL?.replace("file:", "") || path.join(process.cwd(), "data", "job-hunter.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.exec(`CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, dedupe_key TEXT UNIQUE NOT NULL, data TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS search_preferences (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS refreshes (id INTEGER PRIMARY KEY CHECK(id=1), updated_at TEXT NOT NULL, job_count INTEGER NOT NULL DEFAULT 0);`);

export function saveProfile(profile: StudentProfile) {
  const { resumeText: _resumeText, ...safeProfile } = profile;
  db.prepare("INSERT INTO profile (id,data,updated_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at")
    .run(JSON.stringify(safeProfile), new Date().toISOString());
}
export function getProfile(): StudentProfile | null { const row = db.prepare("SELECT data FROM profile WHERE id=1").get() as {data:string}|undefined; return row ? JSON.parse(row.data) : null; }
export function saveSearchPreferences(search: JobSearchInput) { db.prepare("INSERT INTO search_preferences (id,data,updated_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at").run(JSON.stringify(search), new Date().toISOString()); }
export function getSearchPreferences(): JobSearchInput | null { const row = db.prepare("SELECT data FROM search_preferences WHERE id=1").get() as {data:string}|undefined; return row ? JSON.parse(row.data) : null; }
export function upsertJobs(jobs: Job[]) {
  const now = new Date().toISOString(); const stmt = db.prepare("INSERT INTO jobs (id,dedupe_key,data,score,updated_at) VALUES (@id,@dedupe,@data,@score,@updated) ON CONFLICT(dedupe_key) DO UPDATE SET data=excluded.data,score=excluded.score,updated_at=excluded.updated_at");
  const write = db.transaction((list: Job[]) => list.forEach(j => stmt.run({ id:j.id, dedupe: jobDedupeKey(j), data:JSON.stringify(j), score:j.match_score ?? 0, updated:now })));
  write(jobs); db.prepare("INSERT INTO refreshes (id,updated_at,job_count) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,job_count=excluded.job_count").run(now, jobs.length);
}
export function replaceJobs(jobs: Job[]) {
  const now = new Date().toISOString(); const stmt = db.prepare("INSERT INTO jobs (id,dedupe_key,data,score,updated_at) VALUES (@id,@dedupe,@data,@score,@updated)");
  const write = db.transaction((list: Job[]) => {
    db.prepare("DELETE FROM jobs").run();
    list.forEach(j => stmt.run({ id:j.id, dedupe:jobDedupeKey(j), data:JSON.stringify(j), score:j.match_score ?? 0, updated:now }));
    db.prepare("INSERT INTO refreshes (id,updated_at,job_count) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,job_count=excluded.job_count").run(now, list.length);
  });
  write(jobs);
}
export function getJobs(): Job[] { return (db.prepare("SELECT data,score FROM jobs ORDER BY score DESC, updated_at DESC").all() as {data:string;score:number}[]).map(r => ({...JSON.parse(r.data), match_score:r.score})); }
export function getLastUpdated(): string | null { return (db.prepare("SELECT updated_at FROM refreshes WHERE id=1").get() as {updated_at:string}|undefined)?.updated_at ?? null; }
export function jobDedupeKey(j: Job) { return j.job_url ? `url:${j.job_url.trim().toLowerCase()}` : `fallback:${[j.company,j.title,j.location,j.source].map(x=>x.trim().toLowerCase()).join("|")}`; }
