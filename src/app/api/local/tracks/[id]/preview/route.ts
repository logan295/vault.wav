import { assertLocalRequest, resolveTrackPath } from '@/lib/local-audio/library';
import { trackPreview } from '@/lib/local-audio/waveform';
export const runtime = 'nodejs';
export async function GET(request: Request, context: RouteContext<'/api/local/tracks/[id]/preview'>) {
  try {
    assertLocalRequest(request);
    const {id}=await context.params;
    const resolved=await resolveTrackPath(id);
    if(!resolved)return Response.json({error:'Track or USB unavailable.'},{status:404});
    return Response.json({peaks:await trackPreview(id,resolved.path)}, {headers:{'cache-control':'private, max-age=3600'}});
  } catch {return Response.json({error:'Preview unavailable.'},{status:500});}
}
