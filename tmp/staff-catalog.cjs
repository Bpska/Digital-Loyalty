const fs=require('fs');const vm=require('vm');const parser=require('@babel/parser');
const source=fs.readFileSync('frontend/src/shared/components/layout/CafeOwnerTopBar.jsx','utf8');const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});const all={};
for(const [category,name]of [['SALON','SALON_NAV_MENUS'],['CAFE','CAFE_NAV_MENUS'],['HOTEL','HOTEL_NAV_MENUS']]){
 const decl=ast.program.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.declarations?.[0]?.id.name===name).declaration.declarations[0];
 const text=source.slice(decl.init.start,decl.init.end);const proxy=new Proxy({}, {has:()=>true,get:(_t,key)=>key===Symbol.unscopables?undefined:()=>null});
 const menus=new Function('scope',`with(scope){return (${text})}`)(proxy);
 all[category]=menus.map(group=>({id:group.id,label:group.label,description:group.subtitle,items:group.items.map(item=>({id:item.id,label:item.label,path:item.path,description:item.description}))}));
}
fs.mkdirSync('apps/api/src/modules/staff-panels',{recursive:true});fs.writeFileSync('apps/api/src/modules/staff-panels/staff-panel-catalog.json',JSON.stringify(all,null,2)+'\n');console.log('Captured current business navigation options without demo users.');
