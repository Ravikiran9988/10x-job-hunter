import { refreshJobs } from "../lib/workflow";
import { getSearchPreferences } from "../lib/db";
const search = getSearchPreferences();
if (!search) { console.error("No saved search preferences. Search from the dashboard first."); process.exitCode = 1; }
else refreshJobs(search).then(result=>console.log(`Refreshed ${result.ranked} jobs.`)).catch(error=>{ console.error(error); process.exitCode=1; });
