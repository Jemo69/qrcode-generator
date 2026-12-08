import { createClient } from '@libsql/client';
import {
	DATABASE_PATH,
	TURSO_AUTH_TOKEN,
	TURSO_DATABASE_URL
} from '$app/env/private';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import type { Campaign, Code, CodeType, EcLevel, LogoChoice, User } from '../types';

const localPath = resolve(DATABASE_PATH || 'data/qr.sqlite');
if (!TURSO_DATABASE_URL) mkdirSync(dirname(localPath), { recursive: true });

const url = TURSO_DATABASE_URL || `file:${localPath}`;
const client = createClient({ url, authToken: TURSO_AUTH_TOKEN });

type Arg = string | number | null;

let schemaReady: Promise<unknown> | undefined;
function ready(): Promise<unknown> {
	schemaReady ??= (async () => {
		await client.executeMultiple(`
			CREATE TABLE IF NOT EXISTS users (
				id TEXT PRIMARY KEY,
				email TEXT NOT NULL UNIQUE,
				password_hash TEXT NOT NULL,
				created_at INTEGER NOT NULL
			);
			CREATE TABLE IF NOT EXISTS sessions (
				token TEXT PRIMARY KEY,
				user_id TEXT NOT NULL REFERENCES users(id),
				expires_at INTEGER NOT NULL,
				created_at INTEGER NOT NULL
			);
			CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
			CREATE TABLE IF NOT EXISTS campaigns (
				id TEXT PRIMARY KEY,
				user_id TEXT REFERENCES users(id),
				name TEXT NOT NULL,
				target_url TEXT NOT NULL,
				created_at INTEGER NOT NULL,
				archived INTEGER NOT NULL DEFAULT 0
			);
			CREATE TABLE IF NOT EXISTS codes (
				id TEXT PRIMARY KEY,
				user_id TEXT REFERENCES users(id),
				campaign_id TEXT REFERENCES campaigns(id),
				label TEXT NOT NULL DEFAULT '',
				type TEXT NOT NULL,
				content TEXT NOT NULL,
				fg TEXT NOT NULL,
				bg TEXT NOT NULL,
				modules INTEGER NOT NULL,
				ec TEXT NOT NULL,
				logo TEXT NOT NULL DEFAULT 'none',
				logo_url TEXT,
				tracked INTEGER NOT NULL DEFAULT 1,
				created_at INTEGER NOT NULL
			);
			CREATE TABLE IF NOT EXISTS scans (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				code_id TEXT NOT NULL REFERENCES codes(id),
				visitor_id TEXT NOT NULL,
				scanned_at INTEGER NOT NULL
			);
			CREATE INDEX IF NOT EXISTS scans_code_idx ON scans(code_id);
		`);

		for (const table of ['campaigns', 'codes'] as const) {
			const info = await client.execute(`PRAGMA table_info(${table})`);
			const cols = new Set(info.rows.map((row) => String((row as Record<string, unknown>).name)));
			if (!cols.has('user_id')) {
				await client.execute(`ALTER TABLE ${table} ADD COLUMN user_id TEXT REFERENCES users(id)`);
			}
			if (table === 'codes' && !cols.has('tracked')) {
				await client.execute(`ALTER TABLE codes ADD COLUMN tracked INTEGER NOT NULL DEFAULT 1`);
			}
		}
	})();
	return schemaReady;
}

async function all(sql: string, args: Arg[] = []): Promise<Array<Record<string, unknown>>> {
	await ready();
	const result = await client.execute({ sql, args });
	return result.rows as unknown as Array<Record<string, unknown>>;
}

async function run(sql: string, args: Arg[] = []): Promise<void> {
	await ready();
	await client.execute({ sql, args });
}

function newId(): string {
	return randomBytes(6).toString('base64url');
}

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

async function uniqueId(table: 'users' | 'campaigns' | 'codes'): Promise<string> {
	let id = newId();
	while ((await all(`SELECT 1 FROM ${table} WHERE id = ?`, [id])).length) id = newId();
	return id;
}

export async function createUser(email: string, passwordHash: string): Promise<User> {
	const user: User = {
		id: await uniqueId('users'),
		email: email.trim().toLowerCase(),
		password_hash: passwordHash,
		created_at: Date.now()
	};
	await run(
		'INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
		[user.id, user.email, user.password_hash, user.created_at]
	);
	return user;
}

export async function getUserByEmail(email: string): Promise<User | null> {
	const rows = await all('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
	return (rows[0] as unknown as User | undefined) ?? null;
}

export async function createSession(userId: string, token: string, expiresAt: number): Promise<void> {
	await run(
		'INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
		[hashToken(token), userId, expiresAt, Date.now()]
	);
}

export async function getUserBySession(token: string): Promise<User | null> {
	const rows = await all(
		`SELECT u.* FROM sessions s
		 JOIN users u ON u.id = s.user_id
		 WHERE s.token = ? AND s.expires_at > ?`,
		[hashToken(token), Date.now()]
	);
	return (rows[0] as unknown as User | undefined) ?? null;
}

export async function deleteSession(token: string): Promise<void> {
	await run('DELETE FROM sessions WHERE token = ?', [hashToken(token)]);
}

export async function listCampaigns(
	userId: string
): Promise<Array<Campaign & { codes: number; scans: number }>> {
	return (await all(
		`SELECT c.*,
			(SELECT COUNT(*) FROM codes k WHERE k.campaign_id = c.id) AS codes,
			(SELECT COUNT(*) FROM scans s JOIN codes k ON k.id = s.code_id WHERE k.campaign_id = c.id) AS scans
		 FROM campaigns c WHERE c.user_id = ? ORDER BY c.archived, c.created_at DESC`,
		[userId]
	)) as unknown as Array<Campaign & { codes: number; scans: number }>;
}

export async function createCampaign(
	userId: string,
	name: string,
	targetUrl: string
): Promise<Campaign> {
	const campaign: Campaign = {
		id: await uniqueId('campaigns'),
		user_id: userId,
		name,
		target_url: targetUrl,
		created_at: Date.now(),
		archived: 0
	};
	await run(
		'INSERT INTO campaigns (id, user_id, name, target_url, created_at, archived) VALUES (?, ?, ?, ?, ?, 0)',
		[campaign.id, userId, campaign.name, campaign.target_url, campaign.created_at]
	);
	return campaign;
}

export async function archiveCampaign(userId: string, id: string): Promise<void> {
	await run('UPDATE campaigns SET archived = 1 WHERE id = ? AND user_id = ?', [id, userId]);
}

export async function getCampaign(id: string): Promise<Campaign | null> {
	const rows = await all('SELECT * FROM campaigns WHERE id = ?', [id]);
	return (rows[0] as unknown as Campaign | undefined) ?? null;
}

export async function getCampaignForUser(userId: string, id: string): Promise<Campaign | null> {
	const rows = await all('SELECT * FROM campaigns WHERE id = ? AND user_id = ?', [id, userId]);
	return (rows[0] as unknown as Campaign | undefined) ?? null;
}

export interface CodeInput {
	campaignId: string | null;
	label: string;
	type: CodeType;
	content: string;
	fg: string;
	bg: string;
	modules: number;
	ec: EcLevel;
	logo: LogoChoice;
	logoUrl: string | null;
	tracked: boolean;
}

export async function createCode(userId: string, input: CodeInput): Promise<Code> {
	const id = await uniqueId('codes');
	await run(
		`INSERT INTO codes (id, user_id, campaign_id, label, type, content, fg, bg, modules, ec, logo, logo_url, tracked, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[
			id,
			userId,
			input.campaignId,
			input.label,
			input.type,
			input.content,
			input.fg,
			input.bg,
			input.modules,
			input.ec,
			input.logo,
			input.logoUrl,
			input.tracked ? 1 : 0,
			Date.now()
		]
	);
	return (await getCode(id))!;
}

const codeSelect = `SELECT k.*, c.name AS campaign_name,
	(SELECT COUNT(*) FROM scans s WHERE s.code_id = k.id) AS scans,
	(SELECT MAX(scanned_at) FROM scans s WHERE s.code_id = k.id) AS last_scan_at
	FROM codes k LEFT JOIN campaigns c ON c.id = k.campaign_id`;

export async function getCode(id: string): Promise<Code | null> {
	const rows = await all(`${codeSelect} WHERE k.id = ?`, [id]);
	return (rows[0] as unknown as Code | undefined) ?? null;
}

export async function getCodeForUser(userId: string, id: string): Promise<Code | null> {
	const rows = await all(`${codeSelect} WHERE k.id = ? AND k.user_id = ?`, [id, userId]);
	return (rows[0] as unknown as Code | undefined) ?? null;
}

export async function listCodes(userId: string): Promise<Code[]> {
	return (await all(`${codeSelect} WHERE k.user_id = ? ORDER BY k.created_at DESC`, [
		userId
	])) as unknown as Code[];
}

export async function deleteCode(userId: string, id: string): Promise<void> {
	const existing = await getCodeForUser(userId, id);
	if (!existing) return;
	await run('DELETE FROM scans WHERE code_id = ?', [id]);
	await run('DELETE FROM codes WHERE id = ? AND user_id = ?', [id, userId]);
}

export async function logScan(codeId: string, visitorId: string): Promise<void> {
	await run('INSERT INTO scans (code_id, visitor_id, scanned_at) VALUES (?, ?, ?)', [
		codeId,
		visitorId,
		Date.now()
	]);
}

export async function overview(userId: string): Promise<{
	codes: number;
	campaigns: number;
	scans: number;
	visitors: number;
}> {
	const rows = await all(
		`SELECT (SELECT COUNT(*) FROM codes WHERE user_id = ?) AS codes,
			(SELECT COUNT(*) FROM campaigns WHERE user_id = ? AND archived = 0) AS campaigns,
			(SELECT COUNT(*) FROM scans s JOIN codes k ON k.id = s.code_id WHERE k.user_id = ?) AS scans,
			(SELECT COUNT(DISTINCT s.visitor_id) FROM scans s JOIN codes k ON k.id = s.code_id WHERE k.user_id = ?) AS visitors`,
		[userId, userId, userId, userId]
	);
	return rows[0] as unknown as {
		codes: number;
		campaigns: number;
		scans: number;
		visitors: number;
	};
}

export async function recentScans(
	userId: string,
	limit = 10
): Promise<Array<{ code_id: string; label: string; scanned_at: number }>> {
	return (await all(
		`SELECT s.code_id, k.label, s.scanned_at
		 FROM scans s JOIN codes k ON k.id = s.code_id
		 WHERE k.user_id = ?
		 ORDER BY s.scanned_at DESC LIMIT ?`,
		[userId, limit]
	)) as unknown as Array<{ code_id: string; label: string; scanned_at: number }>;
}
