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

function requestIndex(spec) {
    const groups = new Map();
    const requestTypeOrder = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
    const collator = new Intl.Collator('en', { sensitivity: 'base' });

    for (const [path, methods] of Object.entries(spec.paths)) {
        for (const [method, operation] of Object.entries(methods)) {
            const requestType = method.toUpperCase();
            const entries = groups.get(requestType) ?? [];

            entries.push({
                description: operation.description || operation.summary || operation.operationId,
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
                    collator.compare(left.description, right.description) ||
                    left.description.localeCompare(right.description) ||
                    left.path.localeCompare(right.path),
            );

            const items = entries
                .map(
                    ({ description, method, operationId, path }) =>
                        `<li><button type="button" data-operation-id="${escapeHtml(operationId)}"><span>${escapeHtml(description)}</span><code>${method} ${escapeHtml(path)}</code></button></li>`,
                )
                .join('');

            return `<section><h2>${escapeHtml(requestType)}</h2><ul data-request-type="${escapeHtml(requestType)}">${items}</ul></section>`;
        })
        .join('');

    return `<details id="request-index" open><summary>Browse API requests by type</summary><div class="request-index-groups">${sections}</div></details><style>#request-index{font:14px/1.5 system-ui,sans-serif;margin:1rem auto;max-width:1200px;padding:0 1rem}#request-index>summary{cursor:pointer;font-size:1.2rem;font-weight:700}#request-index .request-index-groups{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin-top:1rem}#request-index section{min-width:0}#request-index h2{border-bottom:1px solid #ccc;font-size:1rem;margin:0;padding:.35rem 0}#request-index ul{list-style:none;margin:0;padding:0}#request-index li+li{border-top:1px solid #eee}#request-index button{background:transparent;border:0;color:inherit;cursor:pointer;display:flex;flex-direction:column;padding:.5rem;text-align:left;width:100%}#request-index button:hover{text-decoration:underline}#request-index code{color:#555;font-size:.8rem;margin-top:.2rem}</style><script>document.addEventListener('click',event=>{const button=event.target.closest('#request-index [data-operation-id]');if(!button)return;const id=button.dataset.operationId;const target=Array.from(document.querySelectorAll('#redoc a[href]')).find(link=>link.getAttribute('href')?.endsWith('/'+id));if(target)target.click()})</script>`;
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

    html = html.replace(bodyTag, (body) => `${body}${requestIndex(spec)}`);
    writeFileSync(join(output, 'index.html'), html);
    const proxyBytes = Buffer.byteLength(JSON.stringify({ statusCode: 200, headers: {}, body: html }));

    if (proxyBytes > 5_500_000) throw new Error(`API reference response is too large: ${proxyBytes} bytes.`);
}
