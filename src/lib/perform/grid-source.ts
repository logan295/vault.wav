/** Imported grid timing stays in source seconds, independent of playback pitch. */
export function importedBeatGrid(grid:{bpm:number|null;firstBeatMs:number|null}|null|undefined){
 if(!grid||grid.bpm==null||!Number.isFinite(grid.bpm)||grid.bpm<20||grid.bpm>400||grid.firstBeatMs==null||!Number.isFinite(grid.firstBeatMs)||grid.firstBeatMs<0||grid.firstBeatMs>86400000)return null;
 return {bpm:grid.bpm,firstBeatSecs:grid.firstBeatMs/1000};
}
