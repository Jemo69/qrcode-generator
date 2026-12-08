import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireUser } from '../lib/server/auth';
import { createCode, getCampaignForUser, listCampaigns } from '../lib/server/db';
import type { CodeType, EcLevel, LogoChoice } from '../lib/types';

const TYPES: CodeType[] = ['url', 'text', 'wifi', 'email', 'phone'];
const ECS: EcLevel[] = ['L', 'M', 'Q', 'H'];

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requireUser(locals.user, url.pathname);
	return {
		campaigns: (await listCampaigns(user.id)).filter((campaign) => !campaign.archived)
	};
};

export const actions: Actions = {
	create: async ({ request, locals, url }) => {
		const user = requireUser(locals.user, url.pathname);
		const data = await request.formData();
		const type = String(data.get('type') ?? '') as CodeType;
		const content = String(data.get('content') ?? '').trim();
		const label = String(data.get('label') ?? '').trim();
		const tracked = String(data.get('tracked') ?? '1') !== '0';
		const campaignId = tracked ? String(data.get('campaignId') ?? '') || null : null;

		if (!TYPES.includes(type)) return fail(400, { message: 'Choose a valid type.' });
		if (!content) return fail(400, { message: 'Enter content or a URL first.' });
		if (type === 'url' && !/^https?:\/\//i.test(content)) {
			return fail(400, { message: 'A URL must start with http:// or https://' });
		}
		if (campaignId && !(await getCampaignForUser(user.id, campaignId))) {
			return fail(400, { message: 'Campaign not found.' });
		}

		const modules = Number(data.get('modules'));
		if (!Number.isInteger(modules) || modules < 21 || modules > 177) {
			return fail(400, { message: 'Size must be between 21 and 177 modules.' });
		}
		const ec = String(data.get('ec') ?? 'M') as EcLevel;
		const fg = String(data.get('fg') ?? '#000000');
		const bg = String(data.get('bg') ?? '#ffffff');
		if (!ECS.includes(ec) || !/^#[0-9a-f]{6}$/i.test(fg) || !/^#[0-9a-f]{6}$/i.test(bg)) {
			return fail(400, { message: 'Invalid colour or error correction setting.' });
		}

		let logo: LogoChoice = 'none';
		let logoUrl: string | null = null;
		const file = data.get('logoFile');
		const allowed: Record<string, string> = {
			'image/png': 'png',
			'image/jpeg': 'jpg',
			'image/webp': 'webp'
		};
		if (file && typeof file !== 'string' && file.size > 0) {
			if (!allowed[file.type]) {
				return fail(400, { message: 'Upload a PNG, JPEG, or WebP logo.' });
			}
			if (file.size > 2 * 1024 * 1024) {
				return fail(400, { message: 'Logo must be under 2 MB.' });
			}
			const name = `${randomUUID()}.${allowed[file.type]}`;
			mkdirSync(resolve('static/logos/custom'), { recursive: true });
			writeFileSync(resolve('static/logos/custom', name), new Uint8Array(await file.arrayBuffer()));
			logo = 'custom';
			logoUrl = `/logos/custom/${name}`;
		}

		const code = await createCode(user.id, {
			campaignId,
			label: label || `${type} code`,
			type,
			content,
			fg,
			bg,
			modules,
			ec,
			logo,
			logoUrl,
			tracked
		});
		redirect(303, `/codes/${code.id}`);
	}
};
