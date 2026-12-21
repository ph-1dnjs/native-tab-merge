const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const builds={
  '1.103.1':["main.js", "9237237b7770f41a0b68062faf0bd6c7b36cb1def555bd171870f217aebf44a5", "bfae53984479885e58b6066e049d7020f8619efeba705fded6812aaefc72fb91"],
  '1.105.1':["main.js", "e1cb9ff6a585eaed5db1b61c4d6ff0fe279a1041903350d28879b685069a73a7", "bb5fe2564baab3199b52ea7a87e7bf1518a2d9126c1e6bb0cf89af2d0efb0967"],
  '1.110.0':["main.js", "d4f9c276b81c9bdab406ab98ceb610056536199cc0d0575b539c2faa4d12f834", "759460050176461190031fe32a18b7f917f7519568eb0296f1c2127956d5a769"],
  '1.120.0':["main.js", "3124c3b4507f336fe4926bac6e5d6b130cb1c86a219521e4b88d3ee0ce97d248", "e8dc2757eecd2dc777525a19f08b699ad237096e86980eafa9eefbda10bd9d25"],
  '1.140.0':["mainImpl.js", "8ca138202adb8b6db6d2c956c83ccbdc6e484428da79b1152cf678a86d887350", "452e4baba239cdb369ca3e784600cb8a437aa092e7095df63ee6229c58a29b1c"],
  '1.149.1':["mainImpl.js", "934dd93c72438a36f11fb8064ad80bf8645c0ac543a06d0904b13eee3e500c9c", "30f73bc19494deb0e7df43f31e1ed32d0fc671b62a2e453186035c2646eea223"],
  '1.150.0':["mainImpl.js", "8a04a5efa34c17998d315cbc4895a696b4bf7af5d550e0069963bd9cf260717b", "f1cf118a8fc3180e30bddde4cfdd9fc9e587db5186728efa239a70829e6690a9"],
  '1.151.0':["mainImpl.js", "4530283910918ddcb8fbadf92f8bb2dca80e3886e8763c0561e829d61aa52a07", "f3e18267ceb2aef369c6aeb33b2add09c5a89fc6cb1ec3b64488df85cc4ac8a7"],
  '1.151.1':["mainImpl.js", "dd2d7ddea9e36559a8528e9e5699e448a955df95ba8e751f334618cb2003412a", "2115d1e74d2af5c917ae46299834560c3b3b4dcebe0281f792893d94e0b2961d"],
};
function once(source,pattern,replacement){
  let count=0;
  const result=source.replace(pattern,(...args)=>{
    count++;
    return replacement(...args);
  });
  if(count!==1)throw Error('Expected a unique project tab integration point. No files were changed.');
  return result;
}

function editMain(s,legacy=false){
  s=once(s,/[\w$]+&&[\w$]+\?\.nativeTabs===!0&&\(([\w$]+)\.tabbingIdentifier=[\w$]+\.nameShort\),(?=![\w$]+\([\w$]+,([\w$]+)\?\.forceNativeTitlebar)/g,
    (_,opts,config)=>legacy?'':`!${config}?.forceNativeTitlebar&&(${opts}.titleBarStyle="hidden",${opts}.trafficLightPosition={x:12,y:9}),`);
  s=once(s,/[\w$]+\.forceNewTabbedWindow&&this\.getLastActiveWindow\(\)\?\.addTabbedWindow\([\w$]+\),/g,()=>'');
  s=once(s,/([\w$]+\?\.openFoldersInNewWindow)\|\|"default"/g,(_,setting)=>setting+'==="off"?"off":"on"');
  return "import './folder-tabs/tabs-main.js';\n"+s;
}

function editWorkbench(s,legacy=false){
  let win;
  s=once(s,/(new [\w$]+\()([\w$]+)\.document\.body,(?=\{extraClasses:this\.[\w$]+\(\),resetLayout:)/g,(_,ctor,w)=>{
    win=w;
    return ctor+'projectTabRoot('+w+'.document.body),';
  });
  s=once(s,/this\.[\w$]+\.runtime\.mainWindowFullscreen\?([\w$]+)\.document\.body:(this\.[\w$]+)/g,(_,w,parent)=>{
    if(w!==win)throw Error('Unexpected workbench window reference.');
    return parent;
  });
  s=once(s,/(=function\(([\w$]+)\)\{)if\([\w$]+\(\2\)\)return \2\.get\([\w$]+\)\.mergeAllWindowTabs\(\)\}/g,
    (_,start)=>start+win+'.vscode.ipcRenderer.send("vscode:folderTabs","merge")}');
  if(!legacy){
    s=once(s,/(id:"workbench\.action\.mergeAllWindowTabs"[^;]{1,600}?\]\))([\w$]+)(\.registerCommand\(([\w$]+)\.id,\4\.handler\))/g,
      (_,prefix,registry,call,item)=>prefix+registry+call+','+item+'.id==="workbench.action.mergeAllWindowTabs"&&'+registry+'.registerCommand("nativeTabMerge._selectProjectTab",(_,n)=>selectProjectTab(n))');
  }
  const imports=legacy?'projectTabRoot':'projectTabRoot,selectProjectTab';
  return "import {"+imports+"} from '../../folder-tabs/tabs-ui.js';\n"+s;
}
const assets=['tabs-main.js','tabs-ui.js','groups.cjs'];
function replace(file,bytes){
  const temp=file+'.folder-tabs-'+crypto.randomUUID();
  fs.writeFileSync(temp,bytes,{flag:'wx',mode:fs.statSync(file).mode});
  try{fs.renameSync(temp,file);}finally{fs.rmSync(temp,{force:true});}
}
// Chromium can reuse a compiled workbench after its static tab import is removed.
// Move the cache as a unit so the index and its entries always change together.
function resetWorkbenchCache(root,userData){
  const product=path.join(root,'product.json');
  if(!fs.existsSync(product))return;
  const {commit}=JSON.parse(fs.readFileSync(product,'utf8'));
  if(typeof commit!=='string'||!/^[a-f0-9]{40}$/i.test(commit))return;
  const cache=path.join(userData,'CachedData',commit,'chrome','js');
  if(!fs.existsSync(cache))return;
  const old=cache+'-ntm-'+crypto.randomUUID();
  fs.renameSync(cache,old);
  try{fs.rmSync(old,{recursive:true,force:true});}
  catch(error){console.warn('Could not remove retired workbench cache:',error.message);}
}

module.exports=function patch(root,restore,userData){
  const out=path.join(root,'out'),dir=path.join(out,'folder-tabs');
  const present=fs.existsSync(dir);
  if(!present && restore)return false;
  const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
  const build=Object.hasOwn(builds,version) && builds[version];
  if(!build)throw Error('Unverified VS Code build '+version+'. Native tab merging is still available.');
  const [main,mainHash,uiHash]=build;
  const files=[[main,mainHash,editMain],['vs/workbench/workbench.desktop.main.js',uiHash,editWorkbench]];
  const changes=files.map(([name,hash,edit])=>{
    const file=path.join(out,name),backup=path.join(dir,path.basename(name)+'.original');
    const current=fs.readFileSync(file);
    const original=present?fs.readFileSync(backup):current;
    if(digest(original)!==hash)throw Error('This file does not match the verified VS Code '+version+' build: '+name);
    const modified=Buffer.from(edit(original.toString()));
    const legacy=present && !current.equals(modified) && current.equals(Buffer.from(edit(original.toString(),true)));
    if(!current.equals(original)&&!current.equals(modified)&&!legacy)throw Error('Skipped this file because it contains other changes: '+name);
    return {file,backup,current,original,after:restore?original:modified};
  });
  if(present && !restore){
    const previous={
      'tabs-ui.js':['a8225d7a2b79d6bc3a21e2d9136c09a8d9bc6d6aba335b16f510c1c4c10b459a','5a28752519c60fc266052f6e5820ddc397d128a1c7026791496140465bf5c31e','231dc601680de2485741f19b59791b279fe953880f9bf899aa85335e3a217367','6ccda05d77e924986db92f8469bedf141ce28ab36e5ecb6987551f6774a98497','f0ce15906973940f5d4f023a824d7105b78ede9983e465644d06a157f76e316b','7c4a60f525aaae44707595cdd7e447ac75ae158ec809776a5a51173956214b3c','2b2c1daf9767203afc3c6d10d434ebd78135e926d0c9b9d9ae81deb201269854'],
      'tabs-main.js':['aeb47b7f68e30291cacf52139ada24090d27ff196eb8d5e884f9f8be61b150cc','18f671bb8c7b18ba72e74c5405029e5e97775e607d7d025a7120a197d3a4a50c','d55beae19bb294efdac52ea925904ef83772c995d1f8fe359d14e17fd8981e8b','1e28168189aa9a75c38b74e993ffa506bd41fcd56132e235baf356c5037a8f07','bb10d2c008076f70320b59af11727557a716eb99f35e675f5d2f883badbd0cdd'],
      'groups.cjs':['c34442d315548cc6b20401f8da449cdc3d8a2a859a6bbecc4552b654c4eb449a']
    };
    for(const name of assets){
      const file=path.join(dir,name),current=fs.readFileSync(file);
      const after=fs.readFileSync(path.join(__dirname,name));
      if(current.equals(after))continue;
      if(!previous[name].includes(digest(current)))throw Error('Cannot update a modified tab file: '+name);
      changes.unshift({file,current,after});
    }
    if(changes.every(c=>c.current.equals(c.after)))return false;
  }
  if(userData)resetWorkbenchCache(root,userData);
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
module.exports.userData=()=>process.env.VSCODE_PORTABLE
  ?path.join(process.env.VSCODE_PORTABLE,'user-data')
  :path.join(require('node:os').homedir(),'Library/Application Support/Code');
if(require.main===module){
  if(process.argv[2]!=='restore')throw Error('This command only supports restore.');
  module.exports('/Applications/Visual Studio Code.app/Contents/Resources/app',true,module.exports.userData());
}
