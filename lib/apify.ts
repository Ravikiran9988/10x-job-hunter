import { ApifyClient } from "apify-client";
import { createHash } from "node:crypto";
import type { Job, JobSearchInput } from "./types";
import { apifyActorInput } from "./search";

const string = (v: unknown) => typeof v === "string" ? v.trim() : v == null ? "" : String(v);
const first = (item: Record<string,unknown>, keys: string[]) => keys.map(k=>item[k]).find(v=>v != null && string(v)) ?? "";
const skills = (v: unknown) => Array.isArray(v) ? v.map(string).filter(Boolean) : string(v).split(/[,;|]/).map(x=>x.trim()).filter(Boolean);
export function normalizeJob(item: Record<string,unknown>, source: string): Job | null {
  const title = string(first(item,["title","jobTitle","position","job_title"])); const company = string(first(item,["company","companyName","company_name","employer"]));
  const job_url = string(first(item,["url","jobUrl","job_url","applyUrl","apply_url","link"]));
  if (!title || !isOriginalUrl(job_url)) return null; // A preserved original URL is mandatory for an apply-only dashboard.
  const description = string(first(item,["description","descriptionText","jobDescription","job_description","text"]));
  const id = createHash("sha256").update(job_url).digest("hex").slice(0,24);
  return { id, title, company, job_url, source, location:string(first(item,["location","jobLocation","job_location"])), posted_date:string(first(item,["postedAt","postedDate","posted_date","datePosted","date"])), description, required_skills:skills(first(item,["requiredSkills","required_skills","skills","tags"])), employment_type:string(first(item,["employmentType","employment_type","type"])), remote_type:string(first(item,["remoteType","remote_type","workplaceType"])), salary:string(first(item,["salaryInfo","salary","salaryRange","salary_range"])) };
}
function isOriginalUrl(value: string) { try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; } }
export async function collectApifyJobs(searchInput: JobSearchInput): Promise<{ jobs: Job[]; discarded: number; actorFailures: string[] }> {
  const token = process.env.APIFY_API_TOKEN; const actorIds = process.env.APIFY_ACTOR_IDS?.split(",").map(x=>x.trim()).filter(Boolean) ?? [];
  if (!token) throw new Error("Apify is not configured: APIFY_API_TOKEN is missing.");
  if (!actorIds.length) throw new Error("Apify is not configured: APIFY_ACTOR_IDS is missing.");
  const input = apifyActorInput(searchInput);
  const client = new ApifyClient({token}); const all: Job[] = [];
  let discarded = 0; const failures: string[] = [];
  for (const actorId of actorIds) {
    try {
      const run = await client.actor(actorId).call(input);
      const {items} = await client.dataset(run.defaultDatasetId).listItems();
      for (const item of items) { const job = normalizeJob(item as Record<string,unknown>, `Apify: ${actorId}`); if (job) all.push(job); else discarded++; }
    } catch (error) { failures.push(`${actorId}: ${error instanceof Error ? error.message : "actor run failed"}`); }
  }
  if (failures.length === actorIds.length) throw new Error(`Apify actor failure. ${failures.join(" | ")}`);
  return { jobs: all, discarded, actorFailures: failures };
}
