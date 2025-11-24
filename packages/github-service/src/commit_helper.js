import axios from 'axios';
export async function createPRWithFiles({ owner, repo, token, files, title }){
  const api = axios.create({ baseURL: 'https://api.github.com', headers: { Authorization: `token ${token}` }});
  const repoRes = await api.get(`/repos/${owner}/${repo}`);
  const defaultBranch = repoRes.data.default_branch;
  const ref = await api.get(`/repos/${owner}/${repo}/git/ref/heads/${defaultBranch}`);
  const baseSha = ref.data.object.sha;
  const tree = files.map(f => ({ path: f.path, mode: '100644', type: 'blob', content: f.content }));
  const treeRes = await api.post(`/repos/${owner}/${repo}/git/trees`, { tree, base_tree: baseSha });
  const commitRes = await api.post(`/repos/${owner}/${repo}/git/commits`, { message: title || 'Automated fixes by LLM', tree: treeRes.data.sha, parents: [baseSha] });
  const branchName = `agent/fix/${Date.now()}`;
  await api.post(`/repos/${owner}/${repo}/git/refs`, { ref: `refs/heads/${branchName}`, sha: commitRes.data.sha });
  const pr = await api.post(`/repos/${owner}/${repo}/pulls`, { title, head: branchName, base: defaultBranch, body: 'Automated PR by LLM agent' });
  return pr.data.html_url;
}
