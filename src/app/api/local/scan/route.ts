import { z } from "zod";
import { assertLocalRequest, scanVolumes } from "@/lib/local-audio/library";

export const runtime = "nodejs";

const volumeId = z.string().length(24);
const scanSchema = z.object({
  volumeIds: z.array(volumeId).max(16),
  automatic: z.boolean().optional(),
  visibleIds: z.array(volumeId).optional(),
}).refine(body => !body.automatic || body.volumeIds.length === 1);

export async function POST(request: Request) {
  try {
    assertLocalRequest(request);
    const body = scanSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return Response.json({ error: "Invalid USB selection." }, { status: 400 });
    const result = await scanVolumes(body.data.volumeIds, body.data.automatic, body.data.visibleIds);
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "The scan could not be completed." }, { status: 500 });
  }
}

