import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { safeRedirect, startSession, verifyPassword } from '../../lib/server/auth';
import { getUserByEmail } from '../../lib/server/db';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) redirect(303, '/');
	return {
		redirectTo: safeRedirect(url.searchParams.get('redirectTo') ?? '/')
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim().toLowerCase();
		const password = String(data.get('password') ?? '');
		const redirectTo = safeRedirect(
			String(data.get('redirectTo') ?? url.searchParams.get('redirectTo') ?? '/')
		);

		if (!email || !password) {
			return fail(400, { email, message: 'Enter your email and password.' });
		}

		const user = await getUserByEmail(email);
		if (!user || !verifyPassword(password, user.password_hash)) {
			return fail(400, { email, message: 'Invalid email or password.' });
		}

		const isSecure =
			url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
		await startSession(cookies, user.id, isSecure);
		redirect(303, redirectTo);
	}
};
