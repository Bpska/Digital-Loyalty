const fs=require('fs'),p=require('@babel/parser');
for(const file of ['frontend/src/shared/components/layout/CafeOwnerTopBar.jsx','frontend/src/config/sidebarConfig.js','apps/api/src/modules/staff-panels/staff-panel-catalog.ts']){
 let s=fs.readFileSync(file,'utf8');const ast=p.parse(s,{sourceType:'module',plugins:file.endsWith('.ts')?['typescript']:['jsx']});const edits=[];
 function walk(node){if(!node||typeof node!=='object')return;if(node.type==='ArrayExpression')for(const element of node.elements){if(element?.type==='ObjectExpression'&&element.properties.some(prop=>(prop.key?.name||prop.key?.value)==='id'&&prop.value?.value==='billing-bill')){let end=element.end;while(/\s/.test(s[end]))end++;if(s[end]===',')end++;edits.push([element.start,end]);}}for(const value of Object.values(node)){if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}}
 walk(ast.program);for(const [start,end]of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,start)+s.slice(end);fs.writeFileSync(file,s);
}
