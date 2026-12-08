import type { PageServerLoad } from './$types';
import { requireUser } from '../../lib/server/auth';
import { listCodes, overview, recentScans } from '../../lib/server/db';

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requireUser(locals.user, url.pathname);
	return {
		codes: await listCodes(user.id),
		overview: await overview(user.id),
		recent: await recentScans(user.id)
	};
};
