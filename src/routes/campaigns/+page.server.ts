import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireUser } from '../../lib/server/auth';
import { archiveCampaign, createCampaign, listCampaigns } from '../../lib/server/db';

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requireUser(locals.user, url.pathname);
	return { campaigns: await listCampaigns(user.id) };
};

export const actions: Actions = {
	create: async ({ request, locals, url }) => {
		const user = requireUser(locals.user, url.pathname);
		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();
		if (!name) return fail(400, { message: 'Give the campaign a name.' });
		await createCampaign(user.id, name);
		redirect(303, '/campaigns');
	},
	archive: async ({ request, locals, url }) => {
		const user = requireUser(locals.user, url.pathname);
		const data = await request.formData();
		await archiveCampaign(user.id, String(data.get('id') ?? ''));
		redirect(303, '/campaigns');
	}
};
