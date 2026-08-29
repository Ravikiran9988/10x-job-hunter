import type { JobSearchInput } from "./types";

const cleanList = (value: unknown, name: string) => {
  if (!Array.isArray(value)) throw new Error(`${name} must be a list.`);
  return [...new Set(value.map(v => typeof v === "string" ? v.trim() : "").filter(Boolean))];
};
export function validateSearchInput(value: unknown): JobSearchInput {
  if (!value || typeof value !== "object") throw new Error("Search preferences are required.");
  const input = value as Record<string, unknown>;
  const roles = cleanList(input.roles, "Job roles"); const skills = cleanList(input.skills, "Skills");
  const location = typeof input.location === "string" ? input.location.trim() : "";
  const workPreference = input.workPreference;
  const experienceLevel = typeof input.experienceLevel === "string" ? input.experienceLevel.trim() : "";
  const limit = Number(input.limit);
  if (!roles.length) throw new Error("Add at least one preferred job role before searching.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Jobs to fetch must be a whole number from 1 to 100.");
  if (!(["remote", "hybrid", "on-site", "flexible"] as string[]).includes(String(workPreference))) throw new Error("Choose a valid work preference.");
  return { roles, skills, location, workPreference: workPreference as JobSearchInput["workPreference"], experienceLevel, limit };
}

export function apifyActorInput(search: JobSearchInput) {
  // curious_coder/linkedin-jobs-scraper accepts these fields. Roles stay primary;
  // add only a few skills when no role was supplied (validation normally prevents this).
  const keywords = search.roles.slice(0, 4).join(", ") || search.skills.slice(0, 4).join(", ");
  return { keywords, location: search.location, count: search.limit };
}
