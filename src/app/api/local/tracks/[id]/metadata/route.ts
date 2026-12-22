import {importedBeatGrid} from "@/lib/perform/grid-source";
import {
  assertLocalRequest,
  resolveTrackPath,
} from "@/lib/local-audio/library";
import {
  metadataPatch,
  savePerformanceMetadata,
  readPerformanceMetadata,
} from "@/lib/local-audio/performance-metadata";
import { waveformAnalysis } from "@/lib/local-audio/waveform";
export const runtime = "nodejs";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertLocalRequest(request);
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin && origin !== `${new URL(request.url).protocol}//${request.headers.get("host")}`)
      return Response.json({ error: "Invalid origin." }, { status: 403 });
    const { id } = await context.params;
    const resolved = await resolveTrackPath(id);
    if (!resolved)
      return Response.json(
        { error: "Reconnect the track USB to save portable metadata." },
        { status: 404 },
      );
    const patch = metadataPatch.safeParse(await request.json());
    if (!patch.success)
      return Response.json(
        { error: "Invalid track metadata." },
        { status: 400 },
      );
    return Response.json(
      await savePerformanceMetadata(
        resolved.track,
        resolved.volumeRoot,
        patch.data,
      ),
    );
  } catch {
    return Response.json(
      { error: "Could not save track metadata." },
      { status: 500 },
    );
  }
}
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertLocalRequest(request);
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin && origin !== `${new URL(request.url).protocol}//${request.headers.get("host")}`)
      return Response.json({ error: "Invalid origin." }, { status: 403 });
    const { id } = await context.params;
    const resolved = await resolveTrackPath(id);
    if (!resolved)
      return Response.json(
        { error: "Track USB unavailable." },
        { status: 404 },
      );
    let gridOnly = false;
    if (request.headers.get("content-type")?.includes("application/json")) {
      const body = await request.json().catch(() => null);
      if (!body || (body.mode !== "grid" && body.mode !== "full"))
        return Response.json({ error: "Choose grid or full analysis." }, { status: 400 });
      gridOnly = body.mode === "grid";
    }
    const imported=importedBeatGrid(resolved.track.rekordbox);
    if(gridOnly && imported) {
      const saved=await savePerformanceMetadata(resolved.track,resolved.volumeRoot,imported);
      return Response.json({...saved,gridSource:"rekordbox"});
    }
    const analysis = await waveformAnalysis(id, resolved.path,true);
    const bpm=gridOnly?(analysis.gridBpm??analysis.bpm):analysis.bpm;
    const patch = {
      ...(bpm ? { bpm } : {}),
      ...(!gridOnly && analysis.musicalKey ? { musicalKey: analysis.musicalKey } : {}),
      ...(analysis.bpm && Number.isFinite(analysis.beatOffsetSecs) ? { firstBeatSecs: Math.max(0, analysis.beatOffsetSecs) } : {}),
      analyzedAt: new Date().toISOString(),
    };
    return Response.json(
      await savePerformanceMetadata(resolved.track, resolved.volumeRoot, patch),
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Analysis failed." },
      { status: 500 },
    );
  }
}

export async function GET(request:Request,context:{params:Promise<{id:string}>}){try{assertLocalRequest(request);const{id}=await context.params;const resolved=await resolveTrackPath(id);if(!resolved)return Response.json({error:'Track unavailable'},{status:404});const read=await readPerformanceMetadata([{id:resolved.track.volumeId,rootPath:resolved.volumeRoot}]);return Response.json({metadata:read(resolved.track)||{}},{headers:{'cache-control':'no-store'}})}catch{return Response.json({error:'Metadata unavailable'},{status:500})}}
