// Sätteri hast plugin: wraps every Markdown table in a scrollable, focusable region and tags the
// columns the design colours by role (field, type, required, tag) from the header text.
// Look only: no cell text changes.

/** @param {string} label @param {number} index */
const roleOf = (label, index) => {
  const l = label.trim().toLowerCase();
  if (l === 'type') return 'col-type';
  if (l === 'required' || l === 'req' || l === 'req.') return 'col-req';
  if (l === 'tag') return 'col-tag';
  if (l === 'http') return 'col-http';
  if (index === 0) return 'col-key';
  return undefined;
};

const isEl = (n, ...tags) => n?.type === 'element' && tags.includes(n.tagName);
const kids = (n) => (n?.children ?? []);
const rowsOf = (table) =>
  kids(table).flatMap((n) => (isEl(n, 'tr') ? [n] : isEl(n, 'thead', 'tbody', 'tfoot') ? kids(n).filter((r) => isEl(r, 'tr')) : []));
const cellsOf = (tr) => kids(tr).filter((c) => isEl(c, 'td', 'th'));
const classesOf = (node) => {
  const c = node.properties?.className;
  return Array.isArray(c) ? [...c] : typeof c === 'string' ? c.split(/\s+/).filter(Boolean) : [];
};

export const tablesPlugin = {
  name: 'xynthex-tables',
  element: {
    filter: ['table'],
    visit(table, ctx) {
      const rows = rowsOf(table);
      if (rows.length > 0) {
        const roles = cellsOf(rows[0]).map((th, i) => roleOf(ctx.textContent(th), i));
        for (const tr of rows.slice(1)) {
          cellsOf(tr).forEach((td, i) => {
            const role = roles[i];
            if (!role) return;
            const add = [role];
            if (role === 'col-req') {
              const v = ctx.textContent(td).trim().toLowerCase();
              if (v === 'yes' || v === 'required' || v === 'y') add.push('is-required');
              else if (v === 'no' || v === 'optional' || v === 'n') add.push('is-optional');
              else if (v === 'c' || v === 'cond' || v === 'conditional') add.push('is-cond');
              else if (v) add.push('is-conditional');
            }
            if (role === 'col-http') {
              const code = ctx.textContent(td).trim();
              if (/^2\d\d$/.test(code)) add.push('is-http-2xx');
              else if (/^4\d\d$/.test(code)) add.push('is-http-4xx');
              else if (/^5\d\d$/.test(code)) add.push('is-http-5xx');
            }
            ctx.setProperty(td, 'className', [...classesOf(td), ...add]);
          });
        }
      }
      ctx.wrapNode(table, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-wrap'], tabIndex: 0, role: 'region', ariaLabel: 'Table' },
        children: [],
      });
    },
  },
};

/** Astro integration: adds the plugin to the Sätteri processor Starlight also extends. */
export default function xynthexTables() {
  return {
    name: 'xynthex-tables',
    hooks: {
      'astro:config:setup': ({ config }) => {
        const processor = config.markdown?.processor;
        if (!Array.isArray(processor?.options?.hastPlugins)) {
          throw new Error('xynthex-tables: expected the Sätteri Markdown processor (markdown.processor)');
        }
        processor.options.hastPlugins.push(tablesPlugin);
      },
    },
  };
}
