import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import OpenAI from "openai";
import type { StudentProfile } from "./types";

const knownSkills = ["javascript","typescript","react","next.js","node.js","python","java","c++","sql","postgresql","mysql","mongodb","docker","aws","azure","git","github","html","css","tailwind","figma","excel","power bi","tableau","machine learning","tensorflow","pandas","fastapi","django","spring boot","kubernetes"];
const blank = (): StudentProfile => ({ fullName:"", skills:[], technologies:[], experience:"", education:"", projects:[], preferredRoles:[], locationPreference:"", workPreference:"flexible", experienceLevel:"student" });
function fallback(text: string): StudentProfile {
  const lower = text.toLowerCase(); const skills = knownSkills.filter(s => lower.includes(s));
  const lines = text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const name = lines.find(x => x.length > 2 && x.length < 55 && !/@|\d{5,}|linkedin|github/i.test(x)) || "Student";
  const education = lines.find(x => /bachelor|master|b\.tech|b\.e\.|university|college|degree/i.test(x)) || "";
  const roles = ["software engineer","frontend developer","backend developer","full stack developer","data analyst","data scientist","product manager","designer","intern"].filter(r => lower.includes(r));
  return { ...blank(), fullName:name, skills, technologies:skills.filter(x=>["react","next.js","node.js","python","java","sql","docker","aws","azure"].includes(x)), education, preferredRoles:roles, projects: lines.filter(x=>/project/i.test(x)).slice(0,3), experience: lines.filter(x=>/experience|intern/i.test(x)).slice(0,3).join(" "), resumeText:text };
}
export async function extractText(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  if (file.name.toLowerCase().endsWith(".pdf")) return (await pdfParse(buffer)).text;
  if (file.name.toLowerCase().endsWith(".docx")) return (await mammoth.extractRawText({buffer})).value;
  throw new Error("Upload a PDF or DOCX resume.");
}
export async function profileFromResume(text: string): Promise<StudentProfile> {
  if (!process.env.OPENAI_API_KEY) return fallback(text);
  const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
  const response = await client.responses.create({ model: process.env.OPENAI_MODEL || "gpt-5", store:false, input:`Extract a job-seeker profile from this resume. Return ONLY valid JSON matching: fullName string, skills string[], technologies string[], experience string, education string, projects string[], preferredRoles string[], locationPreference string, workPreference one of remote|hybrid|on-site|flexible, experienceLevel string. Never infer facts not stated.\n\nRESUME:\n${text.slice(0,20000)}` });
  try { return {...blank(), ...JSON.parse(response.output_text), resumeText:text}; } catch { return fallback(text); }
}
