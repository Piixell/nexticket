import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Mantiene reale il modulo verificato e sostituisce solo database, storage o sessione.
export function loadServerModule<T>(path: string, dependencies: Record<string, unknown>): T {
    const compiled = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
    const compiledModule = { exports: {} };
    new Function('require', 'module', 'exports', compiled)((id: string) => {
        if (!(id in dependencies)) throw new Error(`Dipendenza di test mancante: ${id}`);
        return dependencies[id];
    }, compiledModule, compiledModule.exports);
    return compiledModule.exports as T;
}
