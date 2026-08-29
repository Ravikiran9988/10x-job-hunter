"use client";
import { useEffect, useState } from "react";
import type { Job, JobSearchInput, StudentProfile } from "@/lib/types";

const fields: [string, keyof StudentProfile][] = [["Skills","skills"],["Technologies","technologies"],["Preferred roles","preferredRoles"],["Education","education"],["Experience level","experienceLevel"],["Work preference","workPreference"],["Location preference","locationPreference"]];
function value(v: StudentProfile[keyof StudentProfile]) { return Array.isArray(v) ? v : [String(v || "Not specified")]; }
const fromProfile = (profile: StudentProfile): JobSearchInput => ({ roles:profile.preferredRoles, skills:[...new Set([...profile.skills,...profile.technologies])], location:profile.locationPreference, workPreference:profile.workPreference, experienceLevel:profile.experienceLevel, limit:20 });
export default function Home() {
  const [profile,setProfile] = useState<StudentProfile|null>(null); const [jobs,setJobs] = useState<Job[]>([]); const [updated,setUpdated] = useState<string|null>(null);
  const [search,setSearch] = useState<JobSearchInput|null>(null);
  const [busy,setBusy] = useState(false); const [error,setError] = useState(""); const [notice,setNotice] = useState("");
  const load = async () => { const r=await fetch("/api/jobs"); const d=await r.json(); setProfile(d.profile); setSearch(d.searchPreferences || (d.profile ? fromProfile(d.profile) : null)); setJobs(d.jobs||[]); setUpdated(d.lastUpdated); };
  useEffect(()=>{
    const resetScroll = () => window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    window.history.scrollRestoration = "manual";
    resetScroll();
    requestAnimationFrame(resetScroll);
    window.addEventListener("pageshow", resetScroll);
    load();
    return () => window.removeEventListener("pageshow", resetScroll);
  },[]);
  async function upload(file?: File) { if(!file) return; setBusy(true);setError("");setNotice(""); const data=new FormData();data.append("resume",file); try { const r=await fetch("/api/profile",{method:"POST",body:data});const d=await r.json();if(!r.ok)throw new Error(d.error);setProfile(d);setSearch(fromProfile(d));setJobs([]);setNotice("Profile extracted. Review your search preferences, then find matching jobs."); } catch(e) {setError(e instanceof Error?e.message:"Upload failed.");} finally {setBusy(false);} }
  async function findJobs() { if(!search) return; setBusy(true);setError("");setNotice("");try { const r=await fetch("/api/jobs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(search)});const d=await r.json();if(!r.ok)throw new Error(d.error);await load(); const partialFailure = d.actorFailures?.length ? ` ${d.actorFailures.length} configured actor${d.actorFailures.length===1?"":"s"} failed; the remaining results are shown.` : ""; if(d.ranked===0) setNotice((d.discarded ? `No usable jobs found. ${d.discarded} listing${d.discarded===1?" was":"s were"} discarded because no original job URL was available.` : "The configured actors returned no jobs for these search preferences.") + partialFailure); else setNotice(`Found and ranked ${d.ranked} jobs.` + partialFailure); } catch(e) {setError(e instanceof Error?e.message:"Could not refresh jobs.");}finally{setBusy(false);} }
  return <main>
    <header><h1>10x Job Hunter</h1><p className="subtitle">Find jobs that match your resume.</p></header>
    <section className="grid">
      <div className="panel"><h2>1. Upload your resume</h2><label className="upload"><input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={e=>upload(e.target.files?.[0])}/><strong>{busy?"Working…":"Choose a PDF or DOCX"}</strong><br/><small>Your resume is used only to build your job profile.</small></label>{notice&&<p className="notice-inline">{notice}</p>}{error&&<p className="error">{error}</p>}
      </div>
      <div className="panel"><h2>2. Extracted student profile</h2>{profile ? <>{fields.map(([label,key])=><div className="profile-row" key={key}><span className="label">{label}</span><div className="chips">{value(profile[key]).map((x,i)=><span className="chip" key={i}>{x}</span>)}</div></div>)}</> : <p className="meta">Upload a resume to see skills, education, experience, preferred roles, and work preferences.</p>}</div>
    </section>
    {search && <SearchControls search={search} setSearch={setSearch} busy={busy} onFind={findJobs}/>} 
    <section><div className="jobs-head"><div><h2>Ranked jobs {jobs.length ? <span className="count">{jobs.length}</span> : null}</h2><span className="meta">Ranked against your reviewed preferences. Apply always opens the original posting.</span></div><span className="updated">Last updated: {updated ? new Date(updated).toLocaleString() : "Not yet refreshed"}</span></div>
    {jobs.length ? <div className="jobs">{jobs.map(job=><JobCard key={job.id} job={job}/>)}</div> : <div className="notice">Your top matching roles will appear here after you find jobs.</div>}</section>
  </main>;
}
function SearchControls({search,setSearch,busy,onFind}:{search:JobSearchInput;setSearch:(value:JobSearchInput)=>void;busy:boolean;onFind:()=>void}) {
  // Keep incomplete text (notably a trailing space) while the student is typing.
  // The API trims and validates each comma-separated entry when the search runs.
  const list = (key:"roles"|"skills", text:string) => setSearch({...search,[key]:text.split(",")});
  return <section className="panel search-panel"><h2>3. Find My Jobs</h2><p className="meta">Review these profile-based preferences before running the search. Separate roles and skills with commas.</p><form onSubmit={e=>{e.preventDefault();onFind();}}><div className="search-grid">
    <label>Job roles<input value={search.roles.join(",")} onChange={e=>list("roles",e.target.value)} placeholder="Frontend Developer, Software Engineer" aria-describedby="roles-help"/><small id="roles-help">Primary search terms</small></label>
    <label>Skills<input value={search.skills.join(",")} onChange={e=>list("skills",e.target.value)} placeholder="React, JavaScript"/><small>Used to rank jobs</small></label>
    <label>Location<input value={search.location} onChange={e=>setSearch({...search,location:e.target.value})} placeholder="City or country"/></label>
    <label>Work preference<select value={search.workPreference} onChange={e=>setSearch({...search,workPreference:e.target.value as JobSearchInput["workPreference"]})}><option value="flexible">Flexible</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="on-site">On-site</option></select></label>
    <label>Experience level<input value={search.experienceLevel} onChange={e=>setSearch({...search,experienceLevel:e.target.value})} placeholder="Student, entry level"/></label>
    <label>Jobs to fetch<select value={search.limit} onChange={e=>setSearch({...search,limit:Number(e.target.value)})}>{[10,20,30,50,100].map(n=><option value={n} key={n}>{n}</option>)}</select></label>
  </div><button type="submit" disabled={busy}>{busy ? "Finding jobs…" : "Find My Jobs"}</button></form></section>;
}
function JobCard({job}:{job:Job}) { const details=[job.remote_type,job.employment_type,job.salary].filter(Boolean); return <article className="job"><div className="score">{job.match_score ?? 0}%<small>match</small></div><div><h3>{job.title}</h3><div className="meta">{job.company || "Company not listed"} · {job.location || "Location not listed"} · {job.source} {job.posted_date ? `· ${job.posted_date}` : ""}</div>{job.matching_skills?.length ? <div className="chips" style={{marginTop:9}}>{job.matching_skills.slice(0,6).map(s=><span className="chip" key={s}>✓ {s}</span>)}</div> : <p className="no-match">No exact skill overlap identified.</p>}{details.length ? <div className="job-details">{details.map(detail=><span key={detail}>{detail}</span>)}</div> : null}<p className="description">{job.description.slice(0,220)}{job.description.length>220?"…":""}</p></div><a className="apply" href={job.job_url} target="_blank" rel="noopener noreferrer" aria-label={`Open original posting for ${job.title}`}>Apply ↗</a></article>; }
