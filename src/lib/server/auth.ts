import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { redirect } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';
import { createSession, deleteSession, getUserBySession } from './db';
import type { PublicUser } from '../types';

export const SESSION_COOKIE = 'qr_session';
const SESSION_SECONDS = 60 * 60 * 24 * 30;

export function hashPassword(password: string): string {
	const salt = randomBytes(16).toString('hex');
	const hash = scryptSync(password, salt, 64).toString('hex');
	return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
	const [salt, key] = stored.split(':');
	if (!salt || !key) return false;
	const candidate = scryptSync(password, salt, 64);
	const expected = Buffer.from(key, 'hex');
	return expected.length === candidate.length && timingSafeEqual(candidate, expected);
}

export function safeRedirect(value: string): string {
	return value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

export async function startSession(
	cookies: Cookies,
	userId: string,
	secure: boolean
): Promise<void> {
	const token = randomBytes(32).toString('base64url');
	await createSession(userId, token, Date.now() + SESSION_SECONDS * 1000);
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: SESSION_SECONDS
	});
}

export async function endSession(cookies: Cookies): Promise<void> {
	const token = cookies.get(SESSION_COOKIE);
	if (token) await deleteSession(token);
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

export async function currentUser(cookies: Cookies): Promise<PublicUser | null> {
	const token = cookies.get(SESSION_COOKIE);
	if (!token) return null;
	const user = await getUserBySession(token);
	if (!user) return null;
	return { id: user.id, email: user.email, created_at: user.created_at };
}

export function requireUser(user: PublicUser | null, pathname: string): PublicUser {
	if (!user) redirect(303, `/login?redirectTo=${encodeURIComponent(pathname)}`);
	return user;
}
