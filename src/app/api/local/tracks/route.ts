import {conditionalJson} from "@/lib/local-audio/conditional-json";
import { assertLocalRequest, listTracks, readIndex } from "@/lib/local-audio/library";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    assertLocalRequest(request);
    const index=await readIndex();
    const tracks=await listTracks(index);
    return conditionalJson(request,{ tracks, scannedAt: index.scannedAt });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not read the local library." }, { status: 500 });
  }
}

