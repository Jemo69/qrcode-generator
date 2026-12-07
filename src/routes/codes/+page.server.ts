import type { PageServerLoad } from './$types';
import { listCodes, overview, recentScans } from '../../lib/server/db';

export const load: PageServerLoad = async () => ({
	codes: await listCodes(),
	overview: await overview(),
	recent: await recentScans()
});
