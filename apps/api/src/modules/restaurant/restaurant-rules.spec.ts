import { canTransitionKitchenTicket, recipeRequirement } from './restaurant-rules';
describe('restaurant rules',()=>{
  it('enforces forward kitchen transitions',()=>{expect(canTransitionKitchenTicket('NEW','ACCEPTED')).toBe(true);expect(canTransitionKitchenTicket('READY','PREPARING')).toBe(false);expect(canTransitionKitchenTicket('SERVED','CANCELLED')).toBe(false);});
  it('scales recipe consumption with yield and wastage',()=>{expect(recipeRequirement('3','0.5000','10','2')).toBe('0.8250');});
  it('rejects invalid recipe inputs',()=>{expect(()=>recipeRequirement('1','0','0','1')).toThrow();});
});
