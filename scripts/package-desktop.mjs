import { packager } from '@electron/packager';
import { cp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
execFileSync(process.execPath,['scripts/build-native-audio.mjs'],{stdio:'inherit'});
const root=process.cwd();
const nextRoot=resolve(process.env.WOMP_NEXT_ROOT || join(root,".next"));
const source=resolve(process.env.WOMP_PACKAGE_STAGING || join(root,'work','desktop-package'));
const destination=resolve(process.env.WOMP_DESKTOP_OUTPUT || join(root,'work','desktop-dist'));
if(!existsSync(join(nextRoot,'standalone/server.js'))) throw new Error('Run npm run build first.');
await rm(source,{recursive:true,force:true});
await mkdir(source,{recursive:true});
await cp(join(nextRoot,'standalone'),join(source,'runtime'),{recursive:true});
// Next has dynamic runtime imports that standalone tracing can omit with Webpack.
for(const name of ['next','react','react-dom','styled-jsx','scheduler']) if(existsSync(join(root,'node_modules',name))) await cp(join(root,'node_modules',name),join(source,'runtime/node_modules',name),{recursive:true});
await cp(join(root,'node_modules/@img'),join(source,'runtime/node_modules/@img'),{recursive:true});
await cp(join(nextRoot,'static'),join(source,'runtime/.next/static'),{recursive:true});
await rm(join(source,'runtime/public'),{recursive:true,force:true});
const publicBuild = process.env.NEXT_PUBLIC_WOMP_PUBLIC === '1';
function includeAsset(path) {
  if(!publicBuild) return true;
  const key=path.slice(join(root,'public').length+1);
  if(!key.startsWith('vj-loops/')) return true;
  return /^vj-loops\/(thumbs|SOURCES\.md|bass-impact-manifest\.json|mantissa-\d+\.mp4|thumbs\/mantissa-\d+\.jpg)$/.test(key);
}
await cp(join(root,'public'),join(source,'runtime/public'),{recursive:true,filter:includeAsset});
await mkdir(join(source,'seed'),{recursive:true});
for(const name of ['local-library.json','local-playlists.json','playlist-covers']) if(!publicBuild && process.env.WOMP_INCLUDE_SEED==='1' && existsSync(join(root,'var',name))) await cp(join(root,'var',name),join(source,'seed',name),{recursive:true});
execFileSync(process.execPath,['scripts/sync-stage-art.mjs']);
await cp(join(root,'desktop'),join(source,'desktop'),{recursive:true});
// Optional Homebrew media-control distribution. Keep the adapter framework
// and its relative symlinks together. Without it, Core Audio and prepared
// library matches remain available.
const mediaRoot = process.env.WOMP_MEDIA_CONTROL_ROOT;
if (mediaRoot) {
  const dest = join(source, 'desktop/media-control');
  for (const dir of ['bin', 'lib', 'Frameworks']) {
    await cp(join(mediaRoot, dir), join(dest, dir), {recursive: true, verbatimSymlinks: true});
  }
}
const godot=process.env.WOMP_GODOT_APP || '/Applications/Womp.app/Contents/Resources/app/Godot.app';
if(!existsSync(join(godot,'Contents/MacOS/Godot'))) throw new Error('Set WOMP_GODOT_APP to the standalone Godot 4.8 macOS app.');
await cp(godot,join(source,'Godot.app'),{recursive:true,verbatimSymlinks:true});
const stage=join(source,'desktop/stage');
execFileSync(join(godot,'Contents/MacOS/Godot'),['--headless','--path',stage,'--script','pack.gd'],{cwd:stage,stdio:'inherit'});
if(publicBuild) {
  await mkdir(join(source,'scripts/lib'),{recursive:true});
  await cp(join(root,'scripts/lib/tcnet.mjs'),join(source,'scripts/lib/tcnet.mjs'));
  await cp(join(root,'scripts/live-sync-bridge.mjs'),join(source,'scripts/live-sync-bridge.mjs'));
} else await cp(join(root,'scripts'),join(source,'scripts'),{recursive:true});
await writeFile(join(source,'package.json'),JSON.stringify({name:'womp-desktop',version:JSON.parse(await readFile(join(root,'package.json'),'utf8')).version,productName:'.womp',main:'desktop/main.cjs',description:'Local music library and stage visuals',author:'Logan'}));
const iconset=join(root,'work','Womp.iconset');await mkdir(iconset,{recursive:true});
const svg=await readFile(join(root,'src/app/icon.svg'));
for(const size of [16,32,128,256,512]) for(const scale of [1,2]) await sharp(svg).resize(size*scale,size*scale).png().toFile(join(iconset,`icon_${size}x${size}${scale===2?'@2x':''}.png`));
const icon=join(root,'work','Womp.icns');execFileSync('iconutil',['-c','icns',iconset,'-o',icon]);
const electron=JSON.parse(await readFile(join(root,'node_modules/electron/package.json'),'utf8'));
const paths=await packager({dir:source,out:destination,name:'Womp',platform:'darwin',arch:process.arch,electronVersion:electron.version,icon,overwrite:true,asar:false,prune:false,appBundleId:'com.logan.womp',appCategoryType:'public.app-category.music',extendInfo:{CFBundleDisplayName:'.womp',NSAudioCaptureUsageDescription:'.womp listens to audio playing on your Mac to synchronize stage visuals.',NSMicrophoneUsageDescription:'Optional future recording workflows require your permission.'}});
console.log(paths.join('\n'));
