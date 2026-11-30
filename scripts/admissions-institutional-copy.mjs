// Institutional editorial voice for the final Sri Raama public HTML only.
// Internal source evidence, attribution data, URLs and publication holds remain unchanged.
import assert from 'node:assert/strict';
const pairs=Object.freeze([
  [
    "Every outcome has a story. Read the published evidence.",
    "Celebrating our students and their achievements."
  ],
  [
    "Explore historical results, not predictions of future performance.",
    "Explore our students’ academic milestones and higher-education journeys."
  ],
  [
    "Published result panels",
    "Student achievements"
  ],
  [
    "Published exam scores",
    "Selected IPE scores"
  ],
  [
    "PUBLISHED STUDENT OUTCOMES",
    "OUR STUDENT ACHIEVEMENTS"
  ],
  [
    "Published academic journeys",
    "Our students’ academic journeys"
  ],
  [
    "Published brochure outcomes",
    "Intermediate achievements"
  ],
  [
    "View published outcomes",
    "View achievements"
  ],
  [
    "individual exam score records published in Sri Raama’s 2024 Intermediate Public Examination (IPE) results.",
    "selected individual scores from our 2024 Intermediate Public Examination (IPE) results."
  ],
  [
    "Source: 2025 institutional prospectus (2024 IPE results). These are selected published scores, not all students’ results.",
    "2024 IPE results · Selected scores, not the complete student cohort."
  ],
  [
    "Explore the published score distribution",
    "Explore the score distribution"
  ],
  [
    "Explore earlier published score entries",
    "Explore earlier examination scores"
  ],
  [
    "Reported student destinations in engineering and medicine, including IITs, NIT and government medical colleges.",
    "Our students’ higher-education destinations include IITs, NIT and government medical colleges."
  ],
  [
    "Selected reported destinations from the 2023 and 2025 institutional publications; not verified unique admission totals or an exhaustive list.",
    "Selected destinations from earlier academic years; not a complete list or a count of individual admissions."
  ],
  [
    "Sources and result definitions",
    "Understanding our results"
  ],
  [
    "View original sources and how the results are counted",
    "How to read these results"
  ],
  [
    "Historical results do not guarantee future performance. These are Sri Raama institutional outcomes, not Tiny Steps Academy online course results.",
    "Past academic achievements do not guarantee future examination outcomes."
  ],
  [
    "Historical outcomes reported in Sri Raama institutional brochures, not results of Tiny Steps Academy online courses or guarantees of future performance.",
    "Celebrate our students’ academic achievements. These selected historical results do not guarantee future performance."
  ],
  [
    "Reported institution destination",
    "Engineering destination"
  ],
  [
    "Reported medical institution destination",
    "Medical-related destination"
  ],
  [
    "Selected historical brochure example; no rank or admission count inferred",
    "Selected historical destination"
  ],
  [
    "Selected historical brochure example; no NEET score or MBBS seat count inferred",
    "Selected historical destination; no NEET score or MBBS seat count inferred"
  ],
  [
    "Explore the institution’s published approach to teaching and preparation.",
    "Discover our approach to teaching and examination preparation."
  ],
  [
    "Explore documented student journeys from Sri Raama’s historical brochures, including engineering, medical and intermediate outcomes.",
    "Celebrate our students’ achievements in engineering, medicine and intermediate examinations."
  ],
  [
    "Read the original published results in context; historical examples are not a guarantee of future outcomes.",
    "Explore our students’ academic journeys and achievements across programmes."
  ],
  [
    "Explore the published approach and a suggested study progression.",
    "Discover our academic approach and recommended study progression."
  ],
  [
    "Historical brochure descriptions of subject resources and online assessments.",
    "Explore our approach to digital resources and online assessment."
  ],
  [
    "Compare published residential features and study formats.",
    "Explore our residential facilities and study formats."
  ],
  [
    "Compare the published pathways and historical specialist formats.",
    "Explore our integrated pathways and specialist study formats."
  ],
  [
    "Read the institution’s published material in digital form.",
    "Explore our academic prospectuses."
  ],
  [
    "Celebrate the journeys recorded in Sri Raama’s historical academic brochures.",
    "Celebrate our students’ academic achievements."
  ],
  [
    "Sri Raama’s published academic approach combines subject teaching with digital resources and online examination practice.",
    "Our academic approach combines subject teaching with digital resources and online examination practice."
  ],
  [
    "Suggested study habits based on the published learning approach:",
    "Build effective study habits:"
  ],
  [
    "Specialist batches described in the 2023 brochure",
    "Specialist batch formats (2023)"
  ],
  [
    "Entrance coaching durations in the 2025 brochure",
    "Entrance coaching formats (2025)"
  ],
  [
    "Published coaching formats",
    "Coaching formats"
  ],
  [
    "Residential features described in the 2023 brochure",
    "Residential support and student wellbeing"
  ],
  [
    "The brochure emphasises tasty, hygienic meals, snacks, mineral water and hot water.",
    "Our residential approach emphasises hygienic meals, snacks, drinking water and hot water. Confirm current arrangements with your campus."
  ],
  [
    "Read the original institutional brochures",
    "Our academic prospectuses"
  ],
  [
    "The following digital summaries cover both pages of each available edition. They preserve the original academic themes and historical context, while the website presents student outcomes without personal identifiers.",
    "Explore our academic prospectuses for programme information, student life and academic achievements."
  ],
  [
    "Academic strengths highlighted in the 2025 brochure",
    "Our academic strengths"
  ],
  [
    "Leadership biographies and educational philosophy are based on the institution’s published profile.",
    "Meet the leaders who guide our educational mission."
  ],
  [
    "The founder’s published message values families’ sacrifices and the effort of every student.",
    "Our founder values families’ sacrifices and the effort of every student."
  ],
  [
    "Sri Raama’s published profile describes K. Hari Prasad’s journey from intermediate education in Hyderabad to IIT Mumbai in 1998 and postgraduate study at IIM Lucknow, completed in 2002. It credits him with over two decades of teaching and mentoring experience across India and the United States.",
    "Our academic director, K. Hari Prasad, pursued his studies at IIT Mumbai in 1998 and completed postgraduate study at IIM Lucknow in 2002. His institutional profile describes over two decades of teaching and mentoring experience across India and the United States."
  ],
  [
    "The institutional profile also describes mentoring across",
    "His teaching and mentoring journey includes"
  ],
  [
    "The published JEE approach emphasises strong conceptual foundations.",
    "Our JEE preparation emphasises strong conceptual foundations."
  ],
  [
    "Explore the principles described in Sri Raama’s academic materials.",
    "Explore the principles behind our teaching."
  ],
  [
    "Read the institution’s academic information",
    "Explore our academic approach"
  ],
  [
    "The published approach prioritises",
    "Our academic approach prioritises"
  ],
  [
    "The institution’s published historical brochures record examples of academic progress and higher-education admissions across engineering, medical and intermediate pathways.",
    "We celebrate our students’ academic progress and higher-education journeys across engineering, medical and intermediate pathways."
  ],
  [
    "Academic results documented in our brochures",
    "Our academic achievements"
  ],
  [
    "Explore the published record of engineering, medical-related and intermediate achievements.",
    "Explore our engineering, medical-related and intermediate achievements."
  ],
  [
    "Earlier published academic achievements",
    "Earlier academic achievements"
  ],
  [
    "Highest shown",
    "Selected highest mark"
  ],
  [
    "selected highest displayed marks",
    "selected highest marks"
  ],
  [
    "Selected highest marks in the 2023 prospectus",
    "Selected earlier academic marks (2023 prospectus)"
  ],
  [
    "The published profiles include day, semi-residential and residential formats.",
    "Our campus options include day, semi-residential and residential formats."
  ],
  [
    "Use the published campus contacts",
    "Contact our campus team"
  ],
  [
    "Call published campus contact",
    "Call our campus"
  ],
  [
    "Review the published ",
    "Explore the "
  ],
  [
    "The institution’s contact page contains a shared or conflicting Maps listing. Use the published address as a search, and confirm the correct entrance by phone.",
    "Please call our admissions team to confirm the correct campus entrance before travelling; map details are being confirmed."
  ],
  [
    "Open the Google Maps listing linked by the institution.",
    "Find our campus on Google Maps."
  ],
  [
    "Published address:",
    "Campus address (confirm before visiting):"
  ],
  [
    "published SBI Colony address",
    "SBI Colony campus address"
  ],
  [
    "the published map identifies the correct entrance",
    "the map identifies the correct entrance"
  ],
  [
    "The published Nizampet profile lists both formats.",
    "Our Nizampet campus lists both formats."
  ],
  [
    "Compare published Hyderabad locations",
    "Explore our Hyderabad campuses"
  ],
  [
    "Campus contact details on the institution website",
    "Campus contact information"
  ],
  [
    "Programme information on the Sri Raama website",
    "More programme information"
  ],
  [
    "Institution contact page",
    "Contact information"
  ],
  [
    "Official contact page",
    "Contact details"
  ],
  [
    "the institutional brochure describes MEC with CA and CEC with CLAT",
    "our integrated pathways also include MEC with CA and CEC with CLAT"
  ],
  [
    "Do the published Sri Raama examination results represent every student?",
    "Do the achievements shown cover every student?"
  ],
  [
    "The achievements page presents selected historical examination records from institutional brochures. The selected records demonstrate reported individual outcomes, but they do not provide the total cohort or a college-wide success rate. Compare the original evidence and request current cohort-level information if available.",
    "Our achievements page celebrates selected historical examination results, not the entire cohort or a college-wide success rate. Contact admissions for more information about current results."
  ],
  [
    "Inspect the original evidence",
    "Explore our prospectuses"
  ],
  [
    "Use dated prospectuses as evidence of what the institution previously published.",
    "Our dated prospectuses give an overview of earlier academic years."
  ],
  [
    "How can parents compare published academic results from different colleges fairly?",
    "How can families compare academic results fairly?"
  ],
  [
    "Read the dated institutional sources",
    "Explore our academic prospectuses"
  ],
  [
    "Distinguish published qualifications and experience from general promotional claims.",
    "Consider academic qualifications and teaching experience."
  ],
  [
    "The 2023 brochure describes more than two lakh question bits in PDF resources for student practice. This is a historical published library claim, not a verified current count or a count of unique questions.",
    "Our 2023 prospectus described a practice library of more than two lakh question bits in PDF resources. Ask admissions about current resource access; the historical figure is not a current or unique-question count."
  ],
  [
    "The brochure describes website-based questions and answers at three difficulty levels",
    "Our academic approach includes website-based questions and answers at three difficulty levels"
  ],
  [
    "The 2025 brochure again describes tablet-based coaching for online competitive examinations as a reason to choose Sri Raama.",
    "Our 2025 academic approach highlights tablet-based coaching for online competitive examinations."
  ],
  [
    "The founding message in the 2025 brochure describes prior experience in established colleges and a commitment to help ordinary students as well as high achievers succeed.",
    "Our founding vision draws on experience in established colleges and a commitment to helping every learner succeed."
  ],
  [
    "Explore selected ranks and academic results from Sri Raama’s historical brochures.",
    "Celebrating our students’ ranks and academic achievements."
  ],
  [
    "Explore reported ranks and higher-education destinations.",
    "Explore our students’ ranks and higher-education destinations."
  ],
  [
    "Explore medical and related college destinations from the institutional brochures.",
    "Explore our students’ medical and related college destinations."
  ],
  [
    "Historical institutional brochure material; not Tiny Steps Academy course outcomes or guarantees. Published with institutional permission. Select a panel to enlarge.",
    "Our academic achievements across earlier years. Select a panel to enlarge. Past results do not guarantee future performance."
  ],
  [
    "Explore Sri Raama’s published tablet-based",
    "Explore our tablet-based"
  ],
  [
    "Discover Sri Raama’s published integrated",
    "Discover our integrated"
  ],
  [
    "Explore the institution’s published residential",
    "Explore our residential"
  ],
  [
    "Explore the institution’s published historical student outcomes",
    "Explore our students’ academic achievements"
  ],
  [
    "Read the published ",
    "Read the "
  ],
  [
    "published score entries",
    "examination scores"
  ],
  [
    "published result",
    "academic result"
  ],
  [
    "published campus",
    "campus"
  ],
  [
    "published academic",
    "academic"
  ],
  [
    "published programme",
    "programme"
  ],
  [
    "published catalogue",
    "academic catalogue"
  ],
  [
    "published catalogs",
    "academic prospectuses"
  ],
  [
    "published catalogues",
    "academic prospectuses"
  ],
  [
    "published results",
    "academic results"
  ],
  [
    "published scores",
    "selected scores"
  ],
  [
    "published information",
    "information"
  ],
  [
    "published approach",
    "academic approach"
  ],
  [
    "published profile",
    "institutional profile"
  ],
  [
    "published contact",
    "campus contact"
  ],
  [
    "published address",
    "campus address"
  ],
  [
    "published pathways",
    "academic pathways"
  ],
  [
    "published residential",
    "residential"
  ],
  [
    "published material",
    "academic material"
  ],
  [
    "published evidence",
    "academic achievements"
  ],
  [
    "published record",
    "academic record"
  ],
  [
    "published brochure",
    "academic prospectus"
  ],
  [
    "published outcomes",
    "academic achievements"
  ]
]);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const extraPairs=[['Explore the institution’s published historical student outcomes in intermediate examinations, engineering and medical admissions.','From strong foundations to ambitious futures. Celebrate our students’ academic achievements and journeys into higher education.'],['Explore our students’ academic achievements in intermediate examinations, engineering and medical admissions.','From strong foundations to ambitious futures. Celebrate our students’ achievements across intermediate, engineering and medical pathways.'],['Contact the institutional office','Contact our admissions team'],['Historical results do not guarantee future performance.','Past achievements are not a guarantee of future outcomes.'],['Our academic achievements across earlier years. Select a panel to enlarge. Past results do not guarantee future performance.','Explore our students’ milestones across earlier years. Select an image to enlarge.'],['Selected historical destination; no NEET score or MBBS seat count inferred','Selected medical-related destination'],['JEE 2023 — reported All India Rank 55','JEE 2023 — All India Rank 55'],['2023 brochure · historical rank','2023 · All India Rank'],['2025 brochure · 2024 panel','2024 academic achievements'],['Photographed IPE 2025 panel · senior totals require confirmation','2025 IPE · senior totals require confirmation'],['Historical brochure · not a separate verified annual cohort','2023 prospectus · selected destinations'],['Historical brochure · examination year not separately confirmed','2023 prospectus · examination year not confirmed'],['Photographed brochure · some labels unclear; year/state not confirmed','Earlier achievements · year/state not confirmed'],['EAPCET — reported State Rank 174','EAPCET — State Rank 174'],['Photographed brochure · year and state not confirmed','Year and state not confirmed']];
const rules=[...pairs,...extraPairs].flatMap(([a,b])=>[[a,b],[esc(a),esc(b)]]).sort((a,b)=>b[0].length-a[0].length);
const apply=(s,hits)=>{for(const [a,b] of rules){if(s.includes(a)){hits[a]=(hits[a]??0)+s.split(a).length-1;s=s.replaceAll(a,b);}}return s;};
export function institutionalCopy(path,html){const hits={};if(!path.startsWith('/sri-rama/'))return {html,hits};
 // Retain partnership attribution in the footer, not in the main institutional hero.
 html=html.replace('<p class="partnership">In partnership with Tiny Steps Learning</p>','<p class="partnership">Intermediate education · Competitive examination preparation</p>');
 // Keep the existing href, IDs, JSON-LD evidence and scripts byte-for-byte. Edit only human-facing text and meta descriptions.
 html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>|[^<]+/gi,t=>{if(/^<(?:script|style)\b/i.test(t))return t;if(t.startsWith('<')){if(/^<meta\b/i.test(t)&&/name="description"|property="og:description"|name="twitter:description"/i.test(t))return t.replace(/content="([^"]*)"/,(m,v)=>'content="'+apply(v,hits)+'"');return t;}return apply(t,hits);});
 return {html,hits};}
export function institutionalCopyAudit(path,html){assert.ok(path.startsWith('/sri-rama/'));const visible=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>/gi,' ');const blocked=/\bpublished (?:results|catalog(?:ue)?s?|exam scores|student outcomes|result panels|brochure outcomes|evidence)\b|not (?:results of )?Tiny Steps Academy|Published with institutional permission|Local review only|Historical results do not guarantee future performance/i;assert.doesNotMatch(visible,blocked,path+' third-party editorial framing');return {path,remainingSourceLanguage:[...new Set(visible.match(/[^.!?\n]{0,90}\b(?:published|reported|brochure|prospectus|source)\b[^.!?\n]{0,90}/gi)??[])].map(x=>x.trim()).filter(Boolean)};}
