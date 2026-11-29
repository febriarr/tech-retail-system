import { describe, expect, it } from 'vitest';
import { PermissionSet } from './permission-set.js';

describe('PermissionSet', () => {
    it('all() mencakup apa saja dan tampil sebagai ["*"]', () => {
        const all = PermissionSet.all();
        expect(all.has('apa:saja')).toBe(true);
        expect(all.missing(['a:b', 'c:d'])).toEqual([]);
        expect(all.toArray()).toEqual(['*']);
    });

    it('of() hanya mencakup yang diberikan', () => {
        const set = PermissionSet.of(['member:read', 'member:create']);
        expect(set.has('member:read')).toBe(true);
        expect(set.has('member:delete')).toBe(false);
        expect(set.missing(['member:read', 'member:delete'])).toEqual([
            'member:delete',
        ]);
        expect(set.toArray()).toEqual(['member:create', 'member:read']);
    });
});
