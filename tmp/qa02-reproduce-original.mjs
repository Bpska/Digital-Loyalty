import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import * as bridge from '../frontend/src/modules/settings/utils/mobilePreviewBridge.js';
const require=createRequire(new URL('../frontend/package.json',import.meta.url));
const ts=require('typescript'),React=require('react');
const source=await readFile('tmp/qa02-original-preview.jsx','utf8');
const code=ts.transpileModule(source.replaceAll('import.meta','({env:{DEV:false},hot:null})'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText;
const module={exports:{}};
new Function('require','module','exports',code)(name=>name.includes('mobilePreviewBridge')?bridge:name.includes('httpClient')?{httpClient:{},getImageUrl:x=>x}:require(name),module,module.exports);
const old=Object.getOwnPropertyDescriptor(globalThis,'crypto');
try{
 Object.defineProperty(globalThis,'crypto',{value:{},configurable:true});
 for(const category of ['CAFE','HOTEL']){
  try{require('react-dom/server').renderToStaticMarkup(React.createElement(module.exports.default,{category,data:{}}));throw Error('Expected the original crash');}
  catch(error){if(!String(error).includes('randomUUID is not a function'))throw error;console.log(category+' baseline: '+error.stack.split('\n').slice(0,4).join('\n'));}
 }
}finally{if(old)Object.defineProperty(globalThis,'crypto',old);}
