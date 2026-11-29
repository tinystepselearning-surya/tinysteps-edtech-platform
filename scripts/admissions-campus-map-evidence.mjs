// Source snapshot: https://sriraama.in/contact-us/ — 2026-11-29.
// Redirect destinations are evidence of source links, not independent campus verification.
import assert from 'node:assert/strict';
import {campusContacts,heldLocations} from './admissions-public-content.mjs';
const rows={
 'kukatpally':['UAsdoXLsqQjVLSJq8','Sri Raama Educational Institutions in Kukatpally, Hyderabad','MATCHING_SOURCE_LISTING',[17.4823111,78.4133776]],
 'nizampet':['UMpcJsjVjeWwSDYY8','Sri Raama Educational Institutions, Plot No 197, Mitra Hills, High Tension Line Road, Nizampet, Hyderabad','MATCHING_SOURCE_LISTING',[17.5064941,78.3809307]],
 'mehdipatnam':['6jQEz1aLzXmeTkFj8','Sri Raama Educational Institutions, H.No. 12-2-830/7/A/1, opposite Mehdipatnam Bus Depot, Hyderabad','MATCHING_SOURCE_LISTING',[17.3915935,78.4422607]],
 'miyapur-ac':['Wq2xB8zwn8rXJ5yM6','Sri Raama Educational Institutions, plots 130,131, Mathrusree Nagar, Miyapur, Hyderabad','CONFLICT_GIRLS_LABEL_ON_BOYS_ENTRY',null],
 'gokul-non-ac':['kjA9Kih7KkRgEnNUA','Sri Raama Educational Institutions, 5/614, Venkata Ramana Colony, Kukatpally, Hyderabad','SHARED_LINK_HAFEEZPET_LISTING',null],
 'gokul-ac':['kjA9Kih7KkRgEnNUA','Sri Raama Educational Institutions, 5/614, Venkata Ramana Colony, Kukatpally, Hyderabad','SHARED_LINK_HAFEEZPET_LISTING',null],
 'gokul-semi-ac':['kjA9Kih7KkRgEnNUA','Sri Raama Educational Institutions, 5/614, Venkata Ramana Colony, Kukatpally, Hyderabad','SHARED_LINK_HAFEEZPET_LISTING',null],
 'miyapur-girls':['Wq2xB8zwn8rXJ5yM6','Sri Raama Educational Institutions, Gate 3, plots 966,967, Road 7, Calvary Road, Miyapur, Hyderabad','SHARED_LINK_DIFFERENT_PUBLISHED_ADDRESS',null],
 'gudimalkapur':['wov2UioFYAw6kAHa9','Sri Raama Educational Institutions, 12-2-417/6/B, SBI Colony, Gudimalkapur, Hyderabad','MATCHING_SOURCE_LISTING',[17.3837546,78.4399455]]
};
export const campusMaps=Object.freeze(Object.fromEntries(Object.entries(rows).map(([slug,[short,query,status,coordinates]])=>{
 const held=heldLocations.includes(slug),sourceLink='https://maps.app.goo.gl/'+short,address=campusContacts[slug].address;
 assert.equal(held,status!=='MATCHING_SOURCE_LISTING');
 if(!held)assert.equal(sourceLink,campusContacts[slug].map);
 return [slug,{slug,sourcePage:'https://sriraama.in/contact-us/',capturedOn:'2026-11-29',sourceLink,sourceMapQuery:query,status,coordinatesFromRedirect:coordinates,held,publicMapLink:held?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address):sourceLink,publicLabel:held?'Search published address':'Open Google Maps'}];
})));
assert.equal(Object.keys(campusMaps).length,9);
assert.equal(new Set(Object.values(campusMaps).map(x=>x.sourceLink)).size,6);
