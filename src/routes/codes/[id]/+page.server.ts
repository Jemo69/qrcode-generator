import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteCode, getCode } from '../../../lib/server/db';

export const load: PageServerLoad = async ({ params }) => {
	const code = await getCode(params.id);
	if (!code) error(404, 'QR code not found');
	return { code };
};

export const actions: Actions = {
	delete: async ({ params }) => {
		await deleteCode(params.id);
		redirect(303, '/codes');
	}
};
