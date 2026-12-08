import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { currentUser } from './lib/server/auth';

function isPublicPath(pathname: string): boolean {
	return (
		pathname === '/login' ||
		pathname === '/signup' ||
		pathname === '/logout' ||
		pathname.startsWith('/r/')
	);
}

export const handle: Handle = async ({ event, resolve }) => {
	const user = await currentUser(event.cookies);
	event.locals.user = user;

	const { pathname, search } = event.url;
	if (!user && !isPublicPath(pathname)) {
		const target = `${pathname}${search}`;
		const suffix = target && target !== '/' ? `?redirectTo=${encodeURIComponent(target)}` : '';
		redirect(303, `/login${suffix}`);
	}

	if (user && (pathname === '/login' || pathname === '/signup')) {
		redirect(303, '/');
	}

	return resolve(event);
};
