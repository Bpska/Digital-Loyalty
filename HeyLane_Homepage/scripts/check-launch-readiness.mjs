import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
const config=JSON.parse(await readFile(path.join(root,'config/launch-config.json'),'utf8'));
const required=[
  ['demo_endpoint',config.demo_endpoint],
  ['legal_entity_name',config.legal_entity_name],
  ['privacy_contact',config.privacy_contact],
  ['privacy_policy_approved',config.privacy_policy_approved===true],
  ['terms_approved',config.terms_approved===true],
  ['feature_claims_reviewed_by_cto',config.feature_claims_reviewed_by_cto===true],
];
const optional=[
  ['business_signup_url',config.business_signup_url],
  ['business_login_url',config.business_login_url],
  ['customer_app_ios_url',config.customer_app_ios_url],
  ['customer_app_android_url',config.customer_app_android_url],
  ['analytics_provider',config.analytics_provider],
];
const invalidCities=config.confirmed_cities.filter(city=>!city.name||!city.state||city.verified!==true||city.status!=='live');
const missing=required.filter(([,value])=>!value).map(([name])=>name);
if(invalidCities.length)missing.push('confirmed_cities contains an unverified or invalid entry');

console.log(JSON.stringify({
  ready_for_launch:missing.length===0,
  missing_required:missing,
  optional_unconfigured:optional.filter(([,value])=>!value).map(([name])=>name),
  confirmed_live_cities:config.confirmed_cities.length,
  release_status:config.release_status,
},null,2));

if(missing.length)process.exitCode=1;
