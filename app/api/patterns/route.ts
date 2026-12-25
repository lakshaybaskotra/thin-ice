import { registryReady } from '@/lib/config';
import { loadPatterns } from '@/lib/registry';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const fresh = new URL(request.url).searchParams.has('fresh');
  try {
    const patterns = await loadPatterns(fresh ? 2_000 : undefined);
    return Response.json({ ready: registryReady, patterns: patterns.slice(0, 200).map(({ sketch: _sketch, ...p }) => p) },
      // Vercel's network answers repeat visits itself for a few seconds.
      { headers: { 'cache-control': fresh ? 'no-store' : 'public, s-maxage=15, stale-while-revalidate=120' } });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Could not read the list from Sui. Try again in a minute.' }, { status: 502 });
  }
}
