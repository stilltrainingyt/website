// What Pudge knows (step 40), fetched when a visitor first opens Pudge: every page does without it.
import { pudgeFacts } from '../components/pudge';

export async function getStaticPaths() {
  const facts = await pudgeFacts();
  return facts ? [{ params: { pudge: 'pudge' }, props: { facts } }] : [];
}
export const GET = ({ props }: { props: { facts: object } }) => new Response(JSON.stringify(props.facts), { headers: { 'content-type': 'application/json' } });
