// Shared real-browser assertions for the homepage-only Discovery Lab.
import assert from 'node:assert/strict';
export async function verifyDiscoveryLab(page){
 const lab=page.getByRole('region',{name:'Curiosity starts here.',exact:true});
 await lab.locator('button[aria-pressed="true"]:enabled').waitFor();
 const choose=async name=>{const button=lab.getByRole('button',{name,exact:true});await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await lab.locator('button[aria-pressed="true"]').count(),1);};
 const metric=async(label,value)=>{const row=lab.locator('.discovery-metrics>div').filter({has:page.getByText(label,{exact:true})});await row.getByText(value,{exact:true}).waitFor();};
 const reset=()=>lab.getByRole('button',{name:'Reset experiment',exact:true}).click();
 const checkWidth=async()=>assert.ok(await page.evaluate(()=>{const lab=document.querySelector('.discovery-lab'),r=lab.getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth+1&&lab.scrollWidth<=lab.clientWidth+1&&r.left>=0&&r.right<=innerWidth+1;}),'Discovery Lab horizontal overflow');
 await choose('Physics');await reset();
 await lab.getByRole('img',{name:/Projectile path at 35 degrees/}).waitFor();
 const angle=lab.getByRole('slider',{name:'Launch angle',exact:true});
 await angle.focus();await angle.press('ArrowRight');await angle.press('ArrowRight');
 await lab.getByRole('img',{name:/Projectile path at 45 degrees/}).waitFor();
 await metric('Horizontal range','40.8 m');await metric('Maximum height','10.2 m');
 await angle.press('Home');await metric('Horizontal range','20.4 m');await reset();
 await lab.getByRole('img',{name:/Projectile path at 35 degrees/}).waitFor();await checkWidth();
 await choose('Mathematics');const amplitude=lab.getByRole('slider',{name:'Amplitude',exact:true});
 await amplitude.focus();await amplitude.press('End');
 await lab.getByRole('img',{name:'Sine wave with amplitude 2',exact:true}).waitFor();
 await metric('Peak |y|','2.0');await metric('Period','2π');
 await amplitude.press('Home');await lab.getByRole('img',{name:'Sine wave with amplitude 0.5',exact:true}).waitFor();
 await amplitude.press('ArrowRight');await lab.getByRole('img',{name:'Sine wave with amplitude 1',exact:true}).waitFor();await checkWidth();
 await choose('Chemistry');const water=lab.getByRole('slider',{name:'Added pure water',exact:true});
 await water.focus();await water.press('End');await metric('Concentration','0.333 mol/L');await metric('Solute amount','0.100 mol');
 await lab.getByRole('img',{name:'Solution dilution, final volume 300 millilitres',exact:true}).waitFor();
 await water.press('Home');await metric('Concentration','1.000 mol/L');await reset();await metric('Concentration','0.500 mol/L');await checkWidth();
 await choose('Biology');const parent=lab.getByRole('combobox',{name:'Parent 2 genotype',exact:true});
 await metric('Recessive phenotype','25%');await metric('Dominant phenotype','75%');
 await parent.selectOption('AA');await metric('Recessive phenotype','0%');await metric('Dominant phenotype','100%');
 await parent.selectOption('aa');await metric('Recessive phenotype','50%');await metric('Dominant phenotype','50%');
 await reset();await metric('Recessive phenotype','25%');await checkWidth();
 const ecosystem=page.getByRole('region',{name:'Different learning journeys. One philosophy.',exact:true});
 await ecosystem.getByRole('heading',{name:'Tiny Steps Learning',exact:true}).waitFor();
 await ecosystem.getByRole('heading',{name:'Tiny Steps Academy',exact:true}).waitFor();
 assert.equal(await ecosystem.getByRole('link',{name:'Explore English programmes',exact:true}).getAttribute('href'),'https://tinystepslearning.com/');
 assert.equal(await ecosystem.getByRole('link',{name:'Explore Academy programmes',exact:true}).getAttribute('href'),'#academy-programmes');
 await checkWidth();await choose('Physics');
}
