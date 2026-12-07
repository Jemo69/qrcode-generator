import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	TURSO_DATABASE_URL: {
		description: 'Turso database URL. Falls back to a local file when empty.',
		schema: (value) => value ?? ''
	},
	TURSO_AUTH_TOKEN: {
		description: 'Turso auth token.',
		schema: (value) => value ?? ''
	},
	DATABASE_PATH: {
		description: 'Local SQLite fallback path.',
		schema: (value) => value ?? ''
	}
});
