// Publishes an uploaded Pages artifact, like actions/deploy-pages, but with a
// build label of its own for every run (commit, run, step). Pages ignores a
// publish whose label it has seen lately: deploy-pages labels with main's
// commit, so a preview-only republish (main unchanged) was dropped for about
// an hour while the run still said "success".
//   node tools/pages-deploy.mjs <artifact id> <step name>
// (In a job with `pages: write` and `id-token: write`.)
const [artifactId, step = 'site'] = process.argv.slice(2);
const {GITHUB_REPOSITORY: repo, GITHUB_SHA: sha, GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt = '1',
  GITHUB_TOKEN: token, ACTIONS_ID_TOKEN_REQUEST_URL: oidcUrl, ACTIONS_ID_TOKEN_REQUEST_TOKEN: oidcToken, GITHUB_OUTPUT: out} = process.env;
if (!artifactId || !token || !oidcUrl) { console.error('need an artifact id, GITHUB_TOKEN and id-token: write'); process.exit(1); }
const api = (path, init = {}) => fetch(`https://api.github.com/repos/${repo}${path}`, {...init, headers: {
  authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json'}})
  .then(async r => { const body = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${r.status} ${path}: ${JSON.stringify(body)}`); return body; });

const oidc = (await (await fetch(oidcUrl, {headers: {authorization: `Bearer ${oidcToken}`}})).json()).value;
const version = `${sha}-${run}.${attempt}-${step}`;
const dep = await api('/pages/deployments', {method: 'POST', body: JSON.stringify({artifact_id: +artifactId, pages_build_version: version, oidc_token: oidc})});
console.log(`publishing ${version} (deployment ${dep.id})`);
if (out && dep.page_url) (await import('node:fs')).appendFileSync(out, `page_url=${dep.page_url}\n`);
// Wait for it to go out (10 minutes at most), as deploy-pages does.
for (let i = 0; i < 120; i++) {
  await new Promise(r => setTimeout(r, 5000));
  const {status} = await api(`/pages/deployments/${encodeURIComponent(dep.id)}`);
  if (status === 'succeed') { console.log('published'); process.exit(0); }
  if (/fail|error|cancel|lost/.test(status)) { console.error(`Pages says: ${status}`); process.exit(1); }
}
console.error('timed out waiting for Pages'); process.exit(1);
