// The size study's models (step 31), fetched by its page once it is open: every other page does
// without them.
import study from '../../data/study.json';
import { hasStudy } from '../../components/study';

export async function getStaticPaths() {
  return (await hasStudy()) ? [{ params: { models: 'models' } }] : [];
}
export const GET = () => new Response(JSON.stringify(study), { headers: { 'content-type': 'application/json' } });
