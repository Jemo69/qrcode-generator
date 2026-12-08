import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { hashPassword, safeRedirect, startSession } from '../../lib/server/auth';
import { createUser, getUserByEmail } from '../../lib/server/db';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
		const confirmPassword = String(data.get('confirmPassword') ?? '');
		const redirectTo = safeRedirect(
			String(data.get('redirectTo') ?? url.searchParams.get('redirectTo') ?? '/')
		);

		if (!EMAIL_RE.test(email)) {
			return fail(400, { email, message: 'Enter a valid email address.' });
		}
		if (password.length < 8) {
			return fail(400, { email, message: 'Password must be at least 8 characters.' });
		}
		if (password !== confirmPassword) {
			return fail(400, { email, message: 'Passwords do not match.' });
		}
		if (await getUserByEmail(email)) {
			return fail(400, { email, message: 'An account with that email already exists.' });
		}

		const user = await createUser(email, hashPassword(password));
		const isSecure =
			url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
		await startSession(cookies, user.id, isSecure);
		redirect(303, redirectTo);
	}
};
