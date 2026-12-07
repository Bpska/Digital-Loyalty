const fs=require('fs');const parser=require('@babel/parser');
const group=(kind,sidebar=false)=>{
 const hotel=kind==='HOTEL',prefix=hotel?'hotel':'cafe',path=hotel?'/hotel/staff':'/restaurant/staff';
 const items=[['add','Add Staff',path+'/new','Register employee details, role & monthly salary','UserPlus'],['all','All Staff Directory',path,'Manage your team and employee records','Users'],['attendance','Staff Attendance Calendar',path+'/attendance','Mark daily attendance, leave & weekly off','Calendar'],['salary','Staff Salary & Payslips',path+'/salary','Monthly salary, deductions, payouts & payslips','IndianRupee'],['panels','Staff Login Panels','/settings/staff-panels','Create staff logins with selected feature access','ShieldCheck']];
 return `{ id: '${prefix}-staff-payroll', ${sidebar?'title':'label'}: 'Staff & Payroll', ${sidebar?'':"shortLabel: 'Staff & Payroll', subtitle: 'Team directory, attendance, payroll & staff access', illustration: 'staff',"} icon: ShieldCheck, items: [${items.map(([id,label,url,desc,icon])=>`{ id: '${id==='panels'?'create-staff-panel':prefix+'-staff-'+id}', label: '${label}', path: '${url}', icon: ${icon}, ${sidebar?"permission: 'settings:manage'":"description: '"+desc+"'"} }`).join(',')}] }`;
};
for(const [filename,vars] of [['frontend/src/shared/components/layout/CafeOwnerTopBar.jsx',[['CAFE_NAV_MENUS','staff-roles','CAFE'],['HOTEL_NAV_MENUS','hotel-config','HOTEL']]],['frontend/src/config/sidebarConfig.js',[['CAFE_SIDEBAR_GROUPS','staff-roles','CAFE'],['HOTEL_SIDEBAR_GROUPS','hotel-config','HOTEL']]]]){
 let source=fs.readFileSync(filename,'utf8');const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});const edits=[];
 for(const [name,id,kind]of vars){const declaration=ast.program.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.declarations?.[0]?.id.name===name).declaration.declarations[0];const item=declaration.init.elements.find(n=>n.properties.some(p=>p.key?.name==='id'&&p.value.value===id));edits.push([item.start,item.end,group(kind,filename.includes('sidebarConfig'))]);}
 for(const [start,end,text]of edits.sort((a,b)=>b[0]-a[0]))source=source.slice(0,start)+text+source.slice(end);
 fs.writeFileSync(filename,source);
}
// Backend permissions use exactly the visible navigation for the three business kinds.
const source=fs.readFileSync('frontend/src/shared/components/layout/CafeOwnerTopBar.jsx','utf8');const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});const catalog={};
for(const kind of ['SALON','CAFE','HOTEL']){
 const decl=ast.program.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.declarations?.[0]?.id.name===kind+'_NAV_MENUS').declaration.declarations[0];
 const proxy=new Proxy({},{has:()=>true,get:(_t,key)=>key===Symbol.unscopables?undefined:()=>null});const menus=new Function('scope',`with(scope){return (${source.slice(decl.init.start,decl.init.end)})}`)(proxy);
 catalog[kind]=menus.map(g=>({id:g.id,label:g.label,description:g.subtitle,items:g.items.map(i=>({id:i.id,label:i.label,path:i.path,description:i.description}))}));
}
fs.writeFileSync('apps/api/src/modules/staff-panels/staff-panel-catalog.ts','// Keep in sync with the business navigation menus.\nexport const staffPanelCatalog = '+JSON.stringify(catalog,null,2)+' as const;\n');
console.log('Updated cafe and hotel navigation and matching feature catalog.');
