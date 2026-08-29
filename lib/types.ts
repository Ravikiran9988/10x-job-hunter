export type StudentProfile = {
  id?: number; fullName: string; skills: string[]; technologies: string[]; experience: string;
  education: string; projects: string[]; preferredRoles: string[]; locationPreference: string;
  workPreference: "remote" | "hybrid" | "on-site" | "flexible"; experienceLevel: string; resumeText?: string;
};

export type Job = {
  id: string; title: string; company: string; location: string; job_url: string; source: string;
  posted_date: string; description: string; required_skills: string[]; employment_type: string;
  remote_type: string; salary: string; match_score?: number; matching_skills?: string[];
};

export type JobSearchInput = {
  roles: string[]; skills: string[]; location: string; workPreference: "remote" | "hybrid" | "on-site" | "flexible";
  experienceLevel: string; limit: number;
};
