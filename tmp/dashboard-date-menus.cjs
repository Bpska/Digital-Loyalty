const fs=require('fs'),parser=require('@babel/parser');
for(const [module,name,daily,mix,refresh]of [['restaurant','Restaurant','dailySalesPeriod','ordersTypePeriod','fetchDashboard(true)'],['salon','Salon','dailyRevPeriod','bookingModePeriod','refreshAllData(true)'],['hotel','Hotel','dailyRevPeriod','channelPeriod','loadPropertiesAndData(undefined, true)']]){
 const file=`frontend/src/modules/${module}/pages/${name}DashboardPage.jsx`;let s=fs.readFileSync(file,'utf8');const ast=parser.parse(s,{sourceType:'module',plugins:['jsx']});const edits=[];
 function walk(n){if(!n||typeof n!=='object')return;if(n.type==='JSXElement'&&n.openingElement.attributes.some(a=>a.type==='JSXAttribute'&&a.name.name==='ref'&&a.value?.expression?.name==='dateMenuRef'))edits.push([n.start,n.end,`<DashboardDatePicker date={dashboardDate} scope={kpiScope} onChange={changeDashboardDate} onRefresh={() => ${refresh}} />`]);if(n.type==='IfStatement'&&s.slice(n.test.start,n.test.end).startsWith('!userChangedScope'))edits.push([n.start,n.end,'']);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);}}
 walk(ast.program);for(const [start,end,value]of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,start)+value+s.slice(end);fs.writeFileSync(file,s);
}
console.log('Replaced all three date menus with the shared picker.');
