const fs=require('node:fs');const parser=require('@babel/parser');
const targets={
 'modules/settings/pages/CreateStaffPanelPage.jsx':456,
 'modules/settings/pages/CustomThemePage.jsx':162,
 'modules/settings/pages/CustomFontPage.jsx':141,
 'modules/inventory/pages/AddItemPage.jsx':494,
 'modules/inventory/pages/AddCategoryPage.jsx':310,
 'modules/inventory/pages/SuppliersMasterPage.jsx':324,
 'modules/inventory/pages/PharmacyExpiryPage.jsx':135,
 'modules/restaurant/pages/CreateTablePage.jsx':343,
 'modules/restaurant/pages/TablesPage.jsx':1047,
 'modules/restaurant/pages/KitchenTicketsView.jsx':244,
 'modules/pos/pages/TableBillingPage.jsx':457,
 'modules/pos/pages/ItemBillingPage.jsx':265,
 'modules/pos/pages/PosBillHistoryPage.jsx':347,
 'modules/pos/pages/BillCheckoutPage.jsx':550,
 'modules/hotel/components/HotelNavHeader.jsx':109,
 'modules/hotel/pages/BookingDetailPage.jsx':171,
 'modules/hotel/pages/CheckOutFolioPage.jsx':106,
 'modules/customers/pages/CustomerProfilePage.jsx':152,
 'shared/components/ui/PageHeader.jsx':17,
};
function find(node,line){if(!node||typeof node!=='object')return null;if(node.type==='JSXElement'&&node.openingElement.loc.start.line===line)return node;for(const [k,v]of Object.entries(node)){if(k==='loc')continue;for(const child of Array.isArray(v)?v:[v]){const res=find(child,line);if(res)return res;}}return null;}
for(const [file,line]of Object.entries(targets)){
 const path='frontend/src/'+file;let source=fs.readFileSync(path,'utf8');const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});
 const el=find(ast,line);if(!el?.closingElement)throw Error('Missing target '+file+':'+line);
 const open=el.openingElement.name,close=el.closingElement.name;
 const oldTag=source.slice(open.start,open.end);
 let opening='PageBreadcrumbTrail'+(oldTag==='nav'?' as="nav"':'');
 source=source.slice(0,close.start)+'PageBreadcrumbTrail'+source.slice(close.end);
 source=source.slice(0,open.start)+opening+source.slice(open.end);
 source="import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';\n"+source;
 fs.writeFileSync(path,source);
}
// Keep the live/status metadata in these mixed breadcrumb/status rows.
const mixed={'modules/customers/pages/CustomersDirectoryPage.jsx':98,'modules/customers/pages/LoyaltyDirectoryPage.jsx':95,'modules/marketing/pages/CampaignsPage.jsx':10};
for(const [file,line]of Object.entries(mixed)){
 const path='frontend/src/'+file;let source=fs.readFileSync(path,'utf8');const ast=parser.parse(source,{sourceType:'module',plugins:['jsx']});const el=find(ast,line);const spans=el.children.filter(c=>c.type==='JSXElement');
 if(spans.length!==5)throw Error('Unexpected mixed row: '+file);
 source=source.slice(0,spans[0].start)+'<PageBreadcrumbTrail as="span" className="contents">'+source.slice(spans[0].start,spans[3].end)+'</PageBreadcrumbTrail>'+source.slice(spans[3].end);
 source="import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';\n"+source;fs.writeFileSync(path,source);
}
console.log('Updated 22 shared and page breadcrumb sources; page actions and live-status metadata retained.');
