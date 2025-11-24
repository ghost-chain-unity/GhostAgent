import jwt from 'jsonwebtoken';
import axios from 'axios';

// Minimal GitHub App helpers: create JWT and get installation token
export async function createJWT() {
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = process.env.GITHUB_PRIVATE_KEY;
  if(!appId || !privateKey) throw new Error('GITHUB_APP_ID or key missing');
  const now = Math.floor(Date.now() / 1000);
  const payload = { iat: now - 60, exp: now + (10*60), iss: appId };
  const token = jwt.sign(payload, privateKey, { algorithm: 'RS256' });
  return token;
}

export async function createInstallationToken(installationId) {
  const jwtToken = await createJWT();
  const url = `https://api.github.com/app/installations/${installationId}/access_tokens`;
  const res = await axios.post(url, {}, { headers: { Authorization: `Bearer ${jwtToken}`, Accept: 'application/vnd.github+json' }});
  return res.data.token;
}

export async function commitFilesToRepo({ owner, repo, token, files }) {
  // This is a simplified implementation that creates blobs and commits via GitHub API.
  // In production, use git binary or octokit for robust operations.
  const api = axios.create({ baseURL: 'https://api.github.com', headers: { Authorization: `token ${token}`, Accept: 'application/vnd.github+json' }});
  // Create branch from default branch
  const repoRes = await api.get(`/repos/${owner}/${repo}`);
  const defaultBranch = repoRes.data.default_branch;
  const ref = await api.get(`/repos/${owner}/${repo}/git/ref/heads/${defaultBranch}`);
  const baseSha = ref.data.object.sha;
  // Create tree
  const tree = files.map(f => ({ path: f.path, mode: '100644', type: 'blob', content: f.content }));
  const treeRes = await api.post(`/repos/${owner}/${repo}/git/trees`, { tree, base_tree: baseSha });
  const commitRes = await api.post(`/repos/${owner}/${repo}/git/commits`, { message: 'Automated fixes by LLM', tree: treeRes.data.sha, parents: [baseSha] });
  // create new branch
  const branchName = `agent/fix/${Date.now()}`;
  await api.post(`/repos/${owner}/${repo}/git/refs`, { ref: `refs/heads/${branchName}`, sha: commitRes.data.sha });
  // create PR
  const pr = await api.post(`/repos/${owner}/${repo}/pulls`, { title: 'Automated fixes by LLM', head: branchName, base: defaultBranch, body: 'This PR was created by LLM agent' });
  return { pr: pr.data.html_url };
}
