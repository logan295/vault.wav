import { assertLocalRequest } from "@/lib/local-audio/library";
export function GET(request: Request) {
  try { assertLocalRequest(request); return Response.json({ app: ".womp", version: 2,buildId:process.env.WOMP_DESKTOP_BUILD_ID||"web" }); }
  catch { return new Response(null, { status: 403 }); }
}
