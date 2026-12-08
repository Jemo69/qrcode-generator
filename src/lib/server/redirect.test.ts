/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { safeRedirect } from './redirect';

describe('safeRedirect', () => {
	test('allows normal relative paths', () => {
		expect(safeRedirect('/')).toBe('/');
		expect(safeRedirect('/campaigns')).toBe('/campaigns');
		expect(safeRedirect('/codes/abc?tab=1#stats')).toBe('/codes/abc?tab=1#stats');
		expect(safeRedirect('/campaigns?discount=50%25')).toBe('/campaigns?discount=50%25');
		expect(safeRedirect('/a..b')).toBe('/a..b');
	});

	test('rejects protocol-relative, external, and backslash URLs', () => {
		expect(safeRedirect('//evil.com')).toBe('/');
		expect(safeRedirect('https://evil.com')).toBe('/');
		expect(safeRedirect('javascript:alert(1)')).toBe('/');
		expect(safeRedirect('/\\evil.com')).toBe('/');
		expect(safeRedirect('/%2F%2Fevil.com')).toBe('/');
		expect(safeRedirect('/%252F%252Fevil.com')).toBe('/');
		expect(safeRedirect('/%5Cevil.com')).toBe('/');
	});

	test('rejects control characters, dot segments, and malformed encoding', () => {
		expect(safeRedirect('/foo%0d%0aSet-Cookie:x=1')).toBe('/');
		expect(safeRedirect('/%09dashboard')).toBe('/');
		expect(safeRedirect('/%00')).toBe('/');
		expect(safeRedirect('/foo/../bar')).toBe('/');
		expect(safeRedirect('/%2e%2e/admin')).toBe('/');
		expect(safeRedirect('/%E0%A4%A')).toBe('/');
		expect(safeRedirect('/🎉')).toBe('/');
		expect(safeRedirect('/café')).toBe('/');
		expect(safeRedirect('')).toBe('/');
	});
});
