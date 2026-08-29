import { collectApifyJobs } from "./apify";
import { getProfile, jobDedupeKey, replaceJobs } from "./db";
import { matchJob } from "./matching";
import type { JobSearchInput } from "./types";

export async function refreshJobs(searchInput: JobSearchInput) {
  const profile = getProfile(); if (!profile) throw new Error("Upload a resume before finding jobs.");
  const collection = await collectApifyJobs(searchInput);
  const unique = [...new Map(collection.jobs.map(job => [jobDedupeKey(job), job])).values()];
  const matchingProfile = { ...profile, preferredRoles: searchInput.roles, skills: searchInput.skills, technologies: searchInput.skills, locationPreference: searchInput.location, workPreference: searchInput.workPreference, experienceLevel: searchInput.experienceLevel };
  const ranked = unique.map(job=>matchJob(job, matchingProfile)).sort((a,b)=>(b.match_score??0)-(a.match_score??0));
  replaceJobs(ranked); return { collected:collection.jobs.length, ranked:ranked.length, discarded:collection.discarded, actorFailures:collection.actorFailures, collectionConfigured: true };
}
