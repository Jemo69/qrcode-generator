import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { archiveCampaign, createCampaign, listCampaigns } from '../../lib/server/db';

export const load: PageServerLoad = async () => ({ campaigns: await listCampaigns() });

export const actions: Actions = {
	create: async ({ request }) => {
		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();
		const targetUrl = String(data.get('targetUrl') ?? '').trim();
		if (!name) return fail(400, { message: 'Give the campaign a name.' });
		if (!/^https?:\/\//i.test(targetUrl)) {
			return fail(400, { message: 'Target must start with http:// or https://' });
		}
		await createCampaign(name, targetUrl);
		redirect(303, '/campaigns');
	},
	archive: async ({ request }) => {
		const data = await request.formData();
		await archiveCampaign(String(data.get('id') ?? ''));
		redirect(303, '/campaigns');
	}
};
