import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireUser } from '../../../lib/server/auth';
import { deleteCode, getCodeForUser } from '../../../lib/server/db';

export const load: PageServerLoad = async ({ params, locals, url }) => {
	const user = requireUser(locals.user, url.pathname);
	const code = await getCodeForUser(user.id, params.id);
	if (!code) error(404, 'QR code not found');
	return { code };
};

export const actions: Actions = {
	delete: async ({ params, locals, url }) => {
		const user = requireUser(locals.user, url.pathname);
		await deleteCode(user.id, params.id);
		redirect(303, '/codes');
	}
};
