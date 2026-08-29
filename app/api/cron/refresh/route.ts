import { NextResponse } from "next/server";
import { refreshJobs } from "@/lib/workflow";
import { getSearchPreferences } from "@/lib/db";
export const runtime = "nodejs";
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET; if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({error:"Unauthorized"},{status:401});
  try { const search = getSearchPreferences(); if (!search) throw new Error("No saved search preferences. Search from the dashboard first."); return NextResponse.json({ok:true, ...(await refreshJobs(search))}); } catch (error) { return NextResponse.json({error:error instanceof Error ? error.message : "Refresh failed."},{status:400}); }
}
export const POST = handle;
export const GET = handle;
