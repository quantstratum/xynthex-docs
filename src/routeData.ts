// What each page says about itself in <head>. The pages generated from the
// OpenAPI documents come with the same description, and their overviews with
// the same title; here each one takes its own from the document. Every page
// also gets its structured data.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import account from '../public/openapi/xynthex-auth.json';
import trading from '../public/openapi/xynthex.json';

const SITE = 'https://xynthex-docs.quantstratum.com';
const SUFFIX = ' | Xynthex API';

interface Page {
	title: string;
	description: string;
	/** The H1, when the generated one does not name the page. */
	heading?: string;
}

interface Document {
	info: { description: string };
	tags: { name: string; description: string }[];
	paths: Record<string, Record<string, { operationId: string; summary: string; description: string }>>;
}

/** Markdown to plain text, cut at a word near `max` characters. */
function plain(markdown: string, max = 160): string {
	const text = markdown
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[`*]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	if (text.length <= max) return text;
	return `${text.slice(0, text.lastIndexOf(' ', max - 1)).replace(/[\s,;:.(]+$/, '')}…`;
}

function pagesOf(base: string, name: string, document: Document): [string, Page][] {
	const pages: [string, Page][] = [
		[base, { title: `${name}, OpenAPI reference`, heading: name, description: plain(document.info.description) }],
	];
	for (const tag of document.tags) {
		const operations = Object.values(document.paths)
			.flatMap((methods) => Object.values(methods))
			.filter((operation) => (operation as { tags?: string[] }).tags?.includes(tag.name));
		pages.push([
			`${base}/operations/tags/${tag.name.toLowerCase().replaceAll(' ', '-')}`,
			{
				title: `${tag.name} endpoints, ${name}`,
				heading: `${tag.name} endpoints`,
				description: plain(
					`${tag.description} ${operations.map((operation) => operation.summary).join('. ')}.`,
				),
			},
		]);
	}
	for (const [path, methods] of Object.entries(document.paths)) {
		for (const [method, operation] of Object.entries(methods)) {
			pages.push([
				`${base}/operations/${operation.operationId.toLowerCase()}`,
				{
					title: `${method.toUpperCase()} ${path}`,
					description: plain(`${operation.summary}. ${operation.description}`),
				},
			]);
		}
	}
	return pages;
}

const GENERATED = new Map([
	...pagesOf('rest/openapi', 'REST API', trading as unknown as Document),
	...pagesOf('rest/openapi-account', 'Account API', account as unknown as Document),
]);

export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const path = context.url.pathname.replace(/^\/|\/$/g, '');
	if (path === '404') return;

	const generated = GENERATED.get(path);
	if (!generated && path.startsWith('rest/openapi')) {
		throw new Error(`no title for the generated page /${path}/ in src/routeData.ts`);
	}
	if (generated) {
		if (generated.heading) route.entry.data.title = generated.heading;
		for (const tag of route.head) {
			const name = tag.attrs?.property ?? tag.attrs?.name;
			if (tag.tag === 'title') tag.content = generated.title + SUFFIX;
			else if (name === 'og:title') tag.attrs!.content = generated.title;
			else if (name === 'description' || name === 'og:description') tag.attrs!.content = generated.description;
		}
	}

	const description = route.head.find((tag) => tag.attrs?.name === 'description')?.attrs?.content;
	const website = { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Xynthex API documentation', url: `${SITE}/` };
	const publisher = { '@type': 'Organization', name: 'QuantStratum', url: 'https://quantstratum.com' };
	const url = path === '' ? `${SITE}/` : `${SITE}/${path}/`;
	const data =
		path === ''
			? { ...website, description, publisher, inLanguage: 'en' }
			: {
					'@type': 'TechArticle',
					headline: generated?.title ?? route.entry.data.title,
					description,
					url,
					isPartOf: website,
					publisher,
					inLanguage: 'en',
					...(route.lastUpdated && { dateModified: route.lastUpdated.toISOString() }),
				};
	route.head.push({
		tag: 'script',
		attrs: { type: 'application/ld+json' },
		content: JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c'),
	});
});
