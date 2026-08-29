# 10x Job Hunter

A personal job-hunting dashboard: upload a PDF/DOCX resume, review the extracted profile, collect permitted job listings **only through Apify**, then rank listings against the resume.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. The upload/profile flow works without API keys. Add `APIFY_API_TOKEN` and an `APIFY_ACTOR_IDS` list to fetch jobs from actors you have verified are permitted for your intended use. The student reviews and edits the search fields in the dashboard; the app sends those values to Apify at search time.

## Collection policy

This app calls only the Apify API for external job collection. It does not automate applications, authenticate into job sites, access private data, or bypass CAPTCHAs, rate limits, paywalls, or access controls. Configure only actors/sources whose collection and reuse terms you have reviewed.

## Dynamic job search

`APIFY_API_TOKEN` and `APIFY_ACTOR_IDS` are the only Apify environment variables. Search roles, skills, location, work preference, experience level, and result count come from the editable dashboard form and are sent to the server on each search. For `curious_coder/linkedin-jobs-scraper`, the server derives `{ keywords, location, count }`, with selected roles as the primary keywords. Resume text is never sent to Apify.

## Scheduled refresh

The endpoint `/api/cron/refresh` runs the full fetch → normalize → dedupe → match → rank workflow. It requires `Authorization: Bearer $CRON_SECRET` when `CRON_SECRET` is set. `vercel.json` schedules it at **10:00 AM Asia/Kolkata** (04:30 UTC) daily when deployed to Vercel. `scripts/refresh-jobs.ts` is also provided for a local OS scheduler.

Example Windows Task Scheduler action:

```text
npm run refresh
```

Set its trigger to daily at 10:00 AM and configure the environment variables for that task.

## Data model

Each normalized listing preserves `job_url` and `source`, with fields: `id`, `title`, `company`, `location`, `job_url`, `source`, `posted_date`, `description`, `required_skills`, `employment_type`, `remote_type`, and `salary`.
