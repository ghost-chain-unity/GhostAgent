/**
 * repo-fixer worker skeleton
 * - Accepts job payload with source: github|zip|paste
 * - Prepares workspace, calls LLM, writes patches, and optionally commits
 */
import fs from 'fs';
import path from 'path';
import AdmZip from 'adm-zip';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import simpleGit from 'simple-git';

const STORAGE = process.env.REPO_FIXER_STORAGE || path.join(process.cwd(),'./storage');

export async function prepareWorkspaceFromZip(zipBuffer, jobId){
  const dir = path.join(STORAGE, jobId);
  fs.mkdirSync(dir, { recursive: true });
  const zip = new AdmZip(zipBuffer);
  zip.extractAllTo(dir, true);
  return dir;
}

export async function prepareWorkspaceFromPaste(filename, content, jobId){
  const dir = path.join(STORAGE, jobId);
  fs.mkdirSync(dir, { recursive: true });
  const full = path.join(dir, filename);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  return dir;
}

export async function runLLMForPatch(prompt, modelEndpoint){
  const res = await axios.post(`${modelEndpoint}/generate`, { inputs: prompt });
  return res.data;
}

export async function commitToGit(dir, owner, repo, token, files){
  const git = simpleGit(dir);
  await git.init();
  await git.addRemote('origin', `https://x-access-token:${token}@github.com/${owner}/${repo}.git`);
  await git.checkoutLocalBranch(`agent/fix/${Date.now()}`);
  for(const f of files){
    const full = path.join(dir, f.path);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, f.content, 'utf8');
    await git.add(f.path);
  }
  await git.commit('Automated fixes by LLM agent');
  await git.push('origin', `agent/fix/${Date.now()}`);
  // Note: pushing with token; in production use GitHub Apps or better auth
  return true;
}
