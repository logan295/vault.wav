import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import ts from 'typescript';
/** Execute the real exported active catalog without changing app module resolution. */
export async function activeVfxCatalog(root=process.cwd()){
 const file=resolve(root,'src/lib/vfx/builtins.ts');
 const source=(await readFile(file,'utf8')).replace("'./vfx-policy'",JSON.stringify(pathToFileURL(resolve(root,'src/lib/vfx/vfx-policy.ts')).href));
 const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 return (await import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`)).STUDIO_CLIPS;
}
