'use strict';

const { copyFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');
const { createSpec } = require('./api-spec.cjs');

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
        const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

        return entities[character];
    });
}

function requestNavigation(spec) {
    const groups = new Map();
    const requestTypeOrder = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
    const collator = new Intl.Collator('en', { sensitivity: 'base' });

    for (const [path, methods] of Object.entries(spec.paths)) {
        for (const [method, operation] of Object.entries(methods)) {
            const requestType = method.toUpperCase();
            const entries = groups.get(requestType) ?? [];

            entries.push({
                summary: operation.summary || operation.description || operation.operationId,
                method: requestType,
                operationId: operation.operationId,
                path,
            });

            groups.set(requestType, entries);
        }
    }

    const orderedGroups = [...groups.entries()].sort(
        ([left], [right]) =>
            requestTypeOrder.indexOf(left) - requestTypeOrder.indexOf(right) || left.localeCompare(right),
    );

    const sections = orderedGroups
        .map(([requestType, entries]) => {
            entries.sort(
                (left, right) =>
                    collator.compare(left.summary, right.summary) ||
                    left.summary.localeCompare(right.summary) ||
                    left.path.localeCompare(right.path),
            );

            const items = entries
                .map(
                    ({ summary, method, operationId }) =>
                        `<li><a href="#/${method.toLowerCase()}/${escapeHtml(operationId)}"><span class="api-request-label">${escapeHtml(summary)}</span><span class="api-request-method" data-method="${method}">${method}</span></a></li>`,
                )
                .join('');

            return `<section aria-label="${escapeHtml(requestType)} requests"><h2>${escapeHtml(requestType)}</h2><ul>${items}</ul></section>`;
        })
        .join('');

    return `<nav id="api-request-nav" aria-label="API requests">${sections}</nav>`;
}

function requestNavigationEnhancement() {
    return `<style>
        #redoc ul[data-component-name="Menu/Menu"] > div.menu-item-type-group {
            display: none !important;
        }

        #redoc main [data-section-id="/get"],
        #redoc main [data-section-id="/post"],
        #redoc main [data-section-id="/put"],
        #redoc main [data-section-id="/patch"],
        #redoc main [data-section-id="/delete"],
        #redoc main [data-section-id="/options"],
        #redoc main [data-section-id="/head"] {
            display: none !important;
        }

        #redoc #api-request-nav {
            font: 14px/1.4 system-ui, sans-serif;
            overflow: auto;
            padding: 0 .5rem;
        }

        #redoc #api-request-nav h2 {
            border-bottom: 1px solid #ccc;
            font-size: 1rem;
            margin: .5rem 0 0;
            padding: .35rem 0;
        }

        #redoc #api-request-nav ul {
            list-style: none;
            margin: 0;
            padding: 0;
        }

        #redoc #api-request-nav li + li {
            border-top: 1px solid #eee;
        }

        #redoc #api-request-nav a {
            color: inherit;
            align-items: flex-start;
            display: flex;
            gap: .5rem;
            justify-content: space-between;
            padding: .45rem .7rem;
            text-decoration: none;
        }

        #redoc #api-request-nav a:hover {
            text-decoration: underline;
        }

        #redoc #api-request-nav .api-request-label {
            min-width: 0;
        }

        #redoc #api-request-nav .api-request-method {
            flex: 0 0 auto;
            font-size: .75rem;
            font-weight: 700;
            white-space: nowrap;
        }

        #redoc #api-request-nav [data-method="GET"] {
            color: #35bd8a;
        }

        #redoc #api-request-nav [data-method="POST"] {
            color: #82aaff;
        }

        #redoc #api-request-nav [data-method="PUT"],
        #redoc #api-request-nav [data-method="PATCH"] {
            color: #f0bf4c;
        }

        #redoc #api-request-nav [data-method="DELETE"] {
            color: #f07178;
        }
    </style>
    <script>
        (() => {
            const template = document.querySelector('#api-request-nav-template');
            const install = () => {
                const menu = document.querySelector('#redoc ul[data-component-name="Menu/Menu"]');

                if (!menu || !template || menu.querySelector(':scope > #api-request-nav')) return;

                menu.append(template.content.firstElementChild.cloneNode(true));
            };
            const start = () => {
                const root = document.querySelector('#redoc');

                if (!root) return;

                new MutationObserver(install).observe(root, { childList: true, subtree: true });
                install();
            };

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', start, { once: true });
            } else {
                start();
            }
        })();
    </script>`;
}

for (const environment of ['prod', 'dev']) {
    const output = join(__dirname, '../build/api-docs', environment);
    mkdirSync(output, { recursive: true });
    const spec = createSpec(environment);
    writeFileSync(join(output, 'openapi.json'), JSON.stringify(spec, null, 2) + '\n');
    copyFileSync(join(__dirname, 'api-docs-handler.cjs'), join(output, 'index.cjs'));
    execFileSync(
        process.execPath,
        [require.resolve('@redocly/cli/bin/cli.js'), 'lint', join(output, 'openapi.json')],
        { stdio: 'inherit' },
    );

    execFileSync(
        process.execPath,
        [
            require.resolve('@redocly/cli/bin/cli.js'),
            'build-docs',
            join(output, 'openapi.json'),
            '--output',
            join(output, 'index.html'),
            '--title',
            'Blockbuster Theatre API',
            '--inlineBundle',
        ],
        { stdio: 'inherit' },
    );

    // Lambda's synchronous response limit applies to the JSON proxy envelope, not just the HTML.
    let html = readFileSync(join(output, 'index.html'), 'utf8');
    const bodyTag = /<body\b[^>]*>/i;

    if (!bodyTag.test(html)) throw new Error('Generated API reference has no body element.');

    html = html.replace(
        bodyTag,
        (body) =>
            `${body}<template id="api-request-nav-template">${requestNavigation(spec)}</template>${requestNavigationEnhancement()}`,
    );

    writeFileSync(join(output, 'index.html'), html);
    const proxyBytes = Buffer.byteLength(JSON.stringify({ statusCode: 200, headers: {}, body: html }));

    if (proxyBytes > 5_500_000) throw new Error(`API reference response is too large: ${proxyBytes} bytes.`);
}
