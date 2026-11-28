import { createRoot } from 'react-dom/client';
import { Foundation, Capability } from '../../../packages/design-system/Foundation';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');
createRoot(root).render(
  <Foundation division="Admissions" eyebrow="Institutional admissions" headline="Find the right academic pathway." description="A planned admissions and counselling experience for verified institutional partners.">
    <Capability title="Programme discovery">Explore academic streams and pathways.</Capability>
    <Capability title="Campus information">Verified institution and campus profiles.</Capability>
    <Capability title="Admission guidance">Planned counselling and referral workflows.</Capability>
  </Foundation>
);
