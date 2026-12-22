// /llms.txt: the written pages of the site by section, with their descriptions.
import { getCollection } from 'astro:content';

const SITE = 'https://xynthex-docs.quantstratum.com';
const SECTIONS: [string, string][] = [
	['introduction', 'Introduction'],
	['concepts', 'Concepts'],
	['rest', 'REST API'],
	['websocket', 'WebSocket API'],
	['fix', 'FIX 4.4'],
	['sbe', 'SBE'],
	['guides', 'Client libraries and guides'],
];

export async function GET() {
	const docs = await getCollection('docs');
	const sections = SECTIONS.map(([directory, label]) => {
		const pages = docs
			.filter((page) => page.id.startsWith(`${directory}/`))
			.sort((a, b) => {
				const depth = a.id.split('/').length - b.id.split('/').length;
				const order = (a.data.sidebar?.order ?? 99) - (b.data.sidebar?.order ?? 99);
				return depth || order || a.id.localeCompare(b.id);
			})
			.map((page) => `- [${page.data.title}](${SITE}/${page.id}/)${page.data.description ? `: ${page.data.description}` : ''}`);
		return `## ${label}\n\n${pages.join('\n')}`;
	});
	const body = `# Xynthex API documentation

> Xynthex is a deterministic exchange simulator built by QuantStratum: spot, dated futures, a perpetual and options on one synthetic underlying, XYZ, settled in USDC. Balances are simulated and carry no value. This site documents its REST, WebSocket, FIX 4.4 and SBE APIs.

${sections.join('\n\n')}

## Machine readable

- [Trading API, OpenAPI 3.1](${SITE}/openapi/xynthex.json)
- [Account API, OpenAPI 3.1](${SITE}/openapi/xynthex-auth.json)

## Related

- [Xynthex, the exchange](https://xynthex.quantstratum.com/)
- [Source code](https://github.com/quantstratum/xynthex)
- [QuantStratum](https://quantstratum.com)
`;
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
