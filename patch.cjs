const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=[
  ['main.js','9237237b7770f41a0b68062faf0bd6c7b36cb1def555bd171870f217aebf44a5',s=>
    "import './folder-tabs/tabs-main.js';\n"+s.replace('F&&c?.nativeTabs===!0&&(l.tabbingIdentifier=n.nameShort),','')
      .replace('e.forceNewTabbedWindow&&this.getLastActiveWindow()?.addTabbedWindow(l),','')
      .replace('s=i?.openFoldersInNewWindow||"default"', 's=i?.openFoldersInNewWindow==="off"?"off":"on"')],
  ['vs/workbench/workbench.desktop.main.js','bfae53984479885e58b6066e049d7020f8619efeba705fded6812aaefc72fb91',s=>
    "import {projectTabRoot} from '../../folder-tabs/tabs-ui.js';\n"+s
      .replace('ddn=function(i){if(uz(i))return i.get(xs).mergeAllWindowTabs()}', 'ddn=function(i){it.vscode.ipcRenderer.send("vscode:folderTabs","merge")}')
      .replace('new zcn(it.document.body,','new zcn(projectTabRoot(it.document.body),')
      .replace('this.kb.runtime.mainWindowFullscreen?it.document.body:this.nb','this.nb')]
];
const assets=['tabs-main.js','tabs-ui.js','groups.cjs'];
function replace(file,bytes){
  const temp=file+'.folder-tabs-'+crypto.randomUUID();
  fs.writeFileSync(temp,bytes,{flag:'wx',mode:fs.statSync(file).mode});
  try{fs.renameSync(temp,file);}finally{fs.rmSync(temp,{force:true});}
}
module.exports=function patch(root,restore){
  const out=path.join(root,'out'),dir=path.join(out,'folder-tabs');
  const present=fs.existsSync(dir);
  if(!present && restore)return false;
  const changes=files.map(([name,hash,edit])=>{
    const file=path.join(out,name),backup=path.join(dir,path.basename(name)+'.original');
    const current=fs.readFileSync(file);
    const original=present?fs.readFileSync(backup):current;
    if(digest(original)!==hash)throw Error('This file does not match the supported VS Code 1.103.1 build: '+name);
    const modified=Buffer.from(edit(original.toString()));
    if(!restore && name.startsWith('vs/') && !modified.includes('ddn=function(i){it.vscode.ipcRenderer.send'))throw Error('Could not locate the window merge command.');
    if(!current.equals(original)&&!current.equals(modified))throw Error('Skipped this file because it contains other changes: '+name);
    return {file,backup,current,original,after:restore?original:modified};
  });
  if(present && !restore && changes.every(c=>c.current.equals(c.after)))return false;
  const done=[];
  if(!present)fs.mkdirSync(dir);
  try{
    if(!present){
      for(const c of changes)fs.writeFileSync(c.backup,c.original,{flag:'wx'});
      for(const a of assets)fs.copyFileSync(path.join(__dirname,a),path.join(dir,a),fs.constants.COPYFILE_EXCL);
    }
    for(const c of changes){
      if(c.current.equals(c.after))continue;
      replace(c.file,c.after);
      done.push(c);
    }
  } catch(e){
    for(const c of done.reverse())replace(c.file,c.current);
    if(!present)fs.rmSync(dir,{recursive:true});
    throw e;
  }
  if(restore){
    for(const f of [...changes.map(c=>c.backup),...assets.map(a=>path.join(dir,a))])fs.rmSync(f,{force:true});
    fs.rmdirSync(dir);
  }
  return true;
};
if(require.main===module){
  if(process.argv[2]!=='restore')throw Error('This command only supports restore.');
  module.exports('/Applications/Visual Studio Code.app/Contents/Resources/app',true);
}
