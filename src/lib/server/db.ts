import { createClient } from '@libsql/client';
import {
	DATABASE_PATH,
	TURSO_AUTH_TOKEN,
	TURSO_DATABASE_URL
} from '$app/env/private';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import type { Campaign, Code, CodeType, EcLevel, LogoChoice } from '../types';

const localPath = resolve(DATABASE_PATH || 'data/qr.sqlite');
if (!TURSO_DATABASE_URL) mkdirSync(dirname(localPath), { recursive: true });

const url = TURSO_DATABASE_URL || `file:${localPath}`;
const client = createClient({ url, authToken: TURSO_AUTH_TOKEN });

type Arg = string | number | null;

let schemaReady: Promise<unknown> | undefined;
function ready(): Promise<unknown> {
	schemaReady ??= client.executeMultiple(`
		CREATE TABLE IF NOT EXISTS campaigns (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			target_url TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			archived INTEGER NOT NULL DEFAULT 0
		);
		CREATE TABLE IF NOT EXISTS codes (
			id TEXT PRIMARY KEY,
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

async function uniqueId(table: 'campaigns' | 'codes'): Promise<string> {
	let id = newId();
	while ((await all(`SELECT 1 FROM ${table} WHERE id = ?`, [id])).length) id = newId();
	return id;
}

export async function listCampaigns(): Promise<Array<Campaign & { codes: number; scans: number }>> {
	return (await all(
		`SELECT c.*,
			(SELECT COUNT(*) FROM codes k WHERE k.campaign_id = c.id) AS codes,
			(SELECT COUNT(*) FROM scans s JOIN codes k ON k.id = s.code_id WHERE k.campaign_id = c.id) AS scans
		 FROM campaigns c ORDER BY c.archived, c.created_at DESC`
	)) as unknown as Array<Campaign & { codes: number; scans: number }>;
}

export async function createCampaign(name: string, targetUrl: string): Promise<Campaign> {
	const campaign: Campaign = {
		id: await uniqueId('campaigns'),
		name,
		target_url: targetUrl,
		created_at: Date.now(),
		archived: 0
	};
	await run(
		'INSERT INTO campaigns (id, name, target_url, created_at, archived) VALUES (?, ?, ?, ?, 0)',
		[campaign.id, campaign.name, campaign.target_url, campaign.created_at]
	);
	return campaign;
}

export async function archiveCampaign(id: string): Promise<void> {
	await run('UPDATE campaigns SET archived = 1 WHERE id = ?', [id]);
}

export async function getCampaign(id: string): Promise<Campaign | null> {
	const rows = await all('SELECT * FROM campaigns WHERE id = ?', [id]);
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
}

export async function createCode(input: CodeInput): Promise<Code> {
	const id = await uniqueId('codes');
	await run(
		`INSERT INTO codes (id, campaign_id, label, type, content, fg, bg, modules, ec, logo, logo_url, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[
			id,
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

export async function listCodes(): Promise<Code[]> {
	return (await all(`${codeSelect} ORDER BY k.created_at DESC`)) as unknown as Code[];
}

export async function deleteCode(id: string): Promise<void> {
	await run('DELETE FROM scans WHERE code_id = ?', [id]);
	await run('DELETE FROM codes WHERE id = ?', [id]);
}

export async function logScan(codeId: string, visitorId: string): Promise<void> {
	await run('INSERT INTO scans (code_id, visitor_id, scanned_at) VALUES (?, ?, ?)', [
		codeId,
		visitorId,
		Date.now()
	]);
}

export async function overview(): Promise<{
	codes: number;
	campaigns: number;
	scans: number;
	visitors: number;
}> {
	const rows = await all(
		`SELECT (SELECT COUNT(*) FROM codes) AS codes,
			(SELECT COUNT(*) FROM campaigns WHERE archived = 0) AS campaigns,
			(SELECT COUNT(*) FROM scans) AS scans,
			(SELECT COUNT(DISTINCT visitor_id) FROM scans) AS visitors`
	);
	return rows[0] as unknown as {
		codes: number;
		campaigns: number;
		scans: number;
		visitors: number;
	};
}

export async function recentScans(limit = 10): Promise<
	Array<{ code_id: string; label: string; scanned_at: number }>
> {
	return (await all(
		`SELECT s.code_id, k.label, s.scanned_at
		 FROM scans s JOIN codes k ON k.id = s.code_id
		 ORDER BY s.scanned_at DESC LIMIT ?`,
		[limit]
	)) as unknown as Array<{ code_id: string; label: string; scanned_at: number }>;
}
