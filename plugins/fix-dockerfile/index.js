/**
 * Example plugin implementation (runs on server-side)
 * It receives workspace path and should return list of files to modify.
 */
module.exports = async function run(ctx){
  const { workspace } = ctx;
  // naive example: replace 'latest' tags
  const dockerfile = require('fs').readFileSync(require('path').join(workspace,'Dockerfile'),'utf8');
  const updated = dockerfile.replace(/:latest/g, ':stable');
  return [{ path: 'Dockerfile', content: updated }, { path: 'fix-report.md', content: 'Replaced latest tags' }];
}
