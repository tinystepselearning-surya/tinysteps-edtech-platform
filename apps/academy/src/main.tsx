import { createRoot } from 'react-dom/client';
import { Foundation, Capability } from '../../../packages/design-system/Foundation';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root');
createRoot(root).render(
  <Foundation division="Academy" eyebrow="School learning and entrance preparation" headline="Build stronger academic foundations." description="Planned programmes for mathematics, science and competitive examination preparation.">
    <Capability title="School STEM">Mathematics and science foundations.</Capability>
    <Capability title="Entrance preparation">Planned JEE, NEET and EAPCET pathways.</Capability>
    <Capability title="Learning experience">Concept learning, guided practice and assessments.</Capability>
  </Foundation>
);
