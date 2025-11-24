import Fastify from 'fastify';
import cors from '@fastify/cors';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import AdmZip from 'adm-zip';
import { v4 as uuidv4 } from 'uuid';
import { createInstallationToken, commitFilesToRepo } from '../../packages/github-service/src/github.js';

const app = Fastify({ logger: true });
app.register(cors, { origin: true });

const LLM_ENDPOINT = process.env.LLM_ENDPOINT || 'http://llm:8080';
const STORAGE_DIR = process.env.STORAGE_DIR || path.join(process.cwd(),'storage');
if(!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });

app.post('/generate/project', async (req, res) => {
  const { template, name } = req.body;
  const jobId = uuidv4();
  const projectDir = path.join(STORAGE_DIR, jobId);
  fs.mkdirSync(projectDir, { recursive: true });

  const prompt = `Generate a minimal project template ${template} named ${name} and return JSON: {"files": [{"path":"package.json","content":"{\"name\":\"${name}\"}"}]}`;
  const llmRes = await axios.post(`${LLM_ENDPOINT}/generate`, { inputs: prompt });
  const out = llmRes.data;

  // If model returns plain text, we'll attempt to JSON-parse first object
  let files = [];
  if (out && out[0] && out[0].generated_text) {
    try {
      const txt = out[0].generated_text;
      const parsed = JSON.parse(txt);
      files = parsed.files || [];
    } catch(e) {
      // fallback simple file
      files = [{ path: 'README.md', content: 'Generated project' }];
    }
  } else if (out && out.files) {
    files = out.files;
  } else {
    files = [{ path: 'README.md', content: 'Generated project' }];
  }

  for(const f of files){
    const full = path.join(projectDir, f.path);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, f.content, 'utf8');
  }

  const zip = new AdmZip();
  zip.addLocalFolder(projectDir);
  const zipPath = path.join(STORAGE_DIR, `${jobId}.zip`);
  zip.writeZip(zipPath);

  res.send({ jobId, download: `/download/${jobId}` });
});

app.get('/download/:id', (req, res) => {
  const id = req.params.id;
  const zipPath = path.join(STORAGE_DIR, `${id}.zip`);
  if(!fs.existsSync(zipPath)) return res.code(404).send('Not found');
  res.header('content-type','application/zip');
  res.send(fs.readFileSync(zipPath));
});

app.post('/repo/fix', async (req, res) => {
  // Simplified entrypoint: expects { owner, repo, installationId, files: [{path, content}] }
  const { owner, repo, installationId, files } = req.body;
  if(!owner || !repo || !installationId) return res.code(400).send({ error: 'missing params' });

  try {
    const token = await createInstallationToken(installationId);
    // commitFilesToRepo would use token to create branch and commit files (helper)
    const result = await commitFilesToRepo({ owner, repo, token, files });
    res.send({ ok: true, result });
  } catch(e) {
    req.log.error(e);
    res.code(500).send({ error: e.message });
  }
});

const port = process.env.PORT || 3001;
app.listen({ port, host: 'localhost' }, ()=> app.log.info(`Agent API listening on ${port}`));
