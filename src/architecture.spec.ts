import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(import.meta.dirname);
const MODULES = join(SRC, 'modules');

function listTs(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) return listTs(full);
        return full.endsWith('.ts') && !full.endsWith('.spec.ts') ? [full] : [];
    });
}

interface Import {
    file: string;
    specifier: string;
    /** Path absolut tujuan untuk impor relatif; undefined untuk paket. */
    target: string | undefined;
}

function importsOf(file: string): Import[] {
    const text = readFileSync(file, 'utf8');
    const found = [...text.matchAll(/from\s+'([^']+)'/g)];
    return found.map((m) => {
        const specifier = m[1] ?? '';
        const target = specifier.startsWith('.')
            ? resolve(dirname(file), specifier.replace(/\.js$/, ''))
            : undefined;
        return { file, specifier, target };
    });
}

/** Layer sebuah file di dalam modul, mis. `domain`; undefined bila bukan di dalam folder layer. */
function layerOf(file: string): { module: string; layer: string } | undefined {
    const [module, layer] = relative(MODULES, file).split(sep);
    if (!module || !layer) return undefined;
    return { module, layer };
}

const moduleFiles = readdirSync(MODULES)
    .filter((m) => statSync(join(MODULES, m)).isDirectory())
    .flatMap((m) => listTs(join(MODULES, m)));

function violations(
    layer: string,
    isForbidden: (imp: Import, from: { module: string }) => boolean,
): string[] {
    return moduleFiles.flatMap((file) => {
        const where = layerOf(file);
        if (where?.layer !== layer) return [];
        return importsOf(file)
            .filter((imp) => isForbidden(imp, where))
            .map((imp) => `${relative(SRC, file)} -> ${imp.specifier}`);
    });
}

const inLayer = (imp: Import, module: string, layer: string): boolean =>
    imp.target?.startsWith(join(MODULES, module, layer) + sep) ?? false;

describe('arsitektur: layer', () => {
    it('domain tidak bergantung pada framework, ORM, atau layer lain', () => {
        const bad = violations('domain', (imp, { module }) => {
            if (!imp.target) {
                return (
                    imp.specifier.startsWith('@nestjs') ||
                    imp.specifier.startsWith('drizzle') ||
                    imp.specifier.startsWith('express') ||
                    imp.specifier.startsWith('better-auth')
                );
            }
            return (
                inLayer(imp, module, 'application') ||
                inLayer(imp, module, 'infrastructure') ||
                inLayer(imp, module, 'presentation')
            );
        });
        expect(bad).toEqual([]);
    });

    it('application tidak bergantung pada infrastructure, presentation, ORM, atau HTTP', () => {
        const bad = violations('application', (imp, { module }) => {
            if (!imp.target) {
                return (
                    imp.specifier.startsWith('drizzle') ||
                    imp.specifier.startsWith('express') ||
                    imp.specifier.startsWith('better-auth') ||
                    imp.specifier === '@nestjs/core'
                );
            }
            return (
                inLayer(imp, module, 'infrastructure') ||
                inLayer(imp, module, 'presentation')
            );
        });
        expect(bad).toEqual([]);
    });

    it('infrastructure tidak bergantung pada presentation', () => {
        const bad = violations('infrastructure', (imp, { module }) =>
            inLayer(imp, module, 'presentation'),
        );
        expect(bad).toEqual([]);
    });
});

describe('arsitektur: batas modul', () => {
    it('modul hanya mengimpor modul lain lewat index.ts-nya', () => {
        const bad = moduleFiles.flatMap((file) => {
            const own = relative(MODULES, file).split(sep)[0];
            return importsOf(file)
                .filter((imp) => {
                    if (!imp.target?.startsWith(MODULES + sep)) return false;
                    const [other, ...rest] = relative(
                        MODULES,
                        imp.target,
                    ).split(sep);
                    if (other === own) return false;
                    return !(rest.length === 1 && rest[0] === 'index');
                })
                .map((imp) => `${relative(SRC, file)} -> ${imp.specifier}`);
        });
        expect(bad).toEqual([]);
    });

    it('common tidak mengimpor modul fitur', () => {
        const bad = listTs(join(SRC, 'common')).flatMap((file) =>
            importsOf(file)
                .filter((imp) => imp.target?.startsWith(MODULES + sep))
                .map((imp) => `${relative(SRC, file)} -> ${imp.specifier}`),
        );
        expect(bad).toEqual([]);
    });
});
