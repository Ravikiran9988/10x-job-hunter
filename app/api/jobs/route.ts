import { NextResponse } from "next/server";
import { getJobs, getLastUpdated, getProfile, getSearchPreferences, saveSearchPreferences } from "@/lib/db";
import { refreshJobs } from "@/lib/workflow";
import { validateSearchInput } from "@/lib/search";
export const runtime = "nodejs";
export async function GET() { return NextResponse.json({profile:getProfile(), searchPreferences:getSearchPreferences(), jobs:getJobs(), lastUpdated:getLastUpdated()}); }
export async function POST(request: Request) { try { const search = validateSearchInput(await request.json()); saveSearchPreferences(search); return NextResponse.json(await refreshJobs(search)); } catch (error) { return NextResponse.json({error:error instanceof Error ? error.message : "Refresh failed."}, {status:400}); } }
