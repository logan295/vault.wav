import { assertLocalRequest, discoverVolumes } from "@/lib/local-audio/library";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    assertLocalRequest(request);
    const volumes = await discoverVolumes();
    return Response.json({
      volumes: volumes.map(({ id, name, selected, rekordboxDetected }) => ({ id, name, selected, rekordboxDetected })),
      selectedVolumeIds: volumes.filter(v => v.selected).map(v => v.id),
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not inspect mounted drives." }, { status: 403 });
  }
}
