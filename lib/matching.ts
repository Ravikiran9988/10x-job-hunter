import type { Job, StudentProfile } from "./types";
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9+#.]+/).filter(x=>x.length>1);
const roleTokens = (p: StudentProfile) => words(p.preferredRoles.join(" "));
const comparable = (s: string) => s.toLowerCase().replace(/\bnode\.?js\b/g, "nodejs").replace(/\bnext\.?js\b/g, "nextjs").replace(/[^a-z0-9+#]/g, "");
const entryLevelTerms = ["intern", "internship", "entry level", "graduate", "junior", "new grad", "fresher"];
export function matchJob(job: Job, profile: StudentProfile): Job {
  const jobText = `${job.title} ${job.description} ${job.required_skills.join(" ")}`.toLowerCase();
  const candidates = [...new Set([...profile.skills, ...profile.technologies].filter(Boolean))];
  const compactJobText = comparable(jobText);
  const matching_skills = candidates.filter(s => compactJobText.includes(comparable(s)));
  const skillScore = candidates.length ? (matching_skills.length / candidates.length) * 58 : 0;
  const titleWords = words(job.title); const roles = roleTokens(profile);
  const directRoleMatch = profile.preferredRoles.some(role => jobText.includes(role.toLowerCase()));
  const roleScore = directRoleMatch ? 18 : roles.length ? Math.min(18, titleWords.filter(w=>roles.includes(w)).length * 6) : 0;
  const locationScore = !profile.locationPreference || job.location.toLowerCase().includes(profile.locationPreference.toLowerCase()) ? 8 : 0;
  const remoteScore = profile.workPreference === "flexible" ? 8 : job.remote_type.toLowerCase().includes(profile.workPreference) ? 8 : 0;
  const studentSearch = /student|entry|fresher|graduate|intern/i.test(profile.experienceLevel);
  const levelScore = !profile.experienceLevel || jobText.includes(profile.experienceLevel.toLowerCase()) || (studentSearch && entryLevelTerms.some(term=>jobText.includes(term))) ? 8 : 0;
  return {...job, matching_skills, match_score:Math.min(100, Math.round(skillScore + roleScore + locationScore + remoteScore + levelScore))};
}
