// Fail public builds if isolated ILP preview or implementation modules are loaded.
export function isPrivateIlpModule(id){
 const clean=String(id).replaceAll('\\','/').split('?')[0].replaceAll('\0','');
 return /(?:^|\/)(?:packages\/interactive-learning|apps\/ilp-preview)(?:\/|$)/i.test(clean);
}
export function ilpPublicBundleGuard(){
 return {name:'ilp-public-bundle-isolation',enforce:'pre',
  transform(_code,id){if(isPrivateIlpModule(id))this.error('Isolated ILP module in public build: '+id);},
  generateBundle(_options,bundle){
   for(const id of this.getModuleIds())if(isPrivateIlpModule(id))this.error('Isolated ILP module in public graph: '+id);
   for(const chunk of Object.values(bundle))if(chunk.type==='chunk')for(const id of Object.keys(chunk.modules))if(isPrivateIlpModule(id))this.error('Isolated ILP module in public output: '+id);
  }
 };
}
