// Compatibility entry point for Daily Data Refresh. Preserve the expanded catalog.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const result=spawnSync(process.execPath,['--experimental-strip-types',path.join(__dirname,'expand-coin-catalog.mjs')],{cwd:path.join(__dirname,'..'),stdio:'inherit'});
process.exit(result.status??1);
