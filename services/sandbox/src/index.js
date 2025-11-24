/**
 * Sandbox runner (lightweight)
 * - Accepts job to run commands in ephemeral directory
 * - Spawns processes with timeouts and returns stdout/stderr
 *
 * Note: This is a lightweight runner for demonstration. For production,
 * use Firecracker, gVisor, or dedicated sandboxing with strict resource limits.
 */
import express from 'express';
import bodyParser from 'body-parser';
import { tmpdir } from 'os';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { execa } from 'execa';

const app = express();
app.use(bodyParser.json({limit: '25mb'}));

const STORAGE = process.env.SANDBOX_STORAGE || path.join(process.cwd(),'workspaces');
if(!fs.existsSync(STORAGE)) fs.mkdirSync(STORAGE, { recursive: true });

app.post('/run', async (req, res) => {
  const { files = [], cmd = [], timeout = 20000 } = req.body;
  const id = uuidv4();
  const dir = path.join(STORAGE, id);
  fs.mkdirSync(dir, { recursive: true });
  // write files
  for(const f of files){
    const full = path.join(dir, f.path);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, f.content, 'utf8');
  }
  try {
    const result = await execa(cmd[0], cmd.slice(1), { cwd: dir, timeout });
    res.json({ id, stdout: result.stdout, stderr: result.stderr, ok: true });
  } catch(e){
    res.json({ id, stdout: e.stdout || '', stderr: e.stderr || e.message, ok: false });
  } finally {
    // note: keep workspace for debug; cleanup policy can be applied
  }
});

const port = process.env.PORT || 4002;
app.listen(port, ()=> console.log('Sandbox runner listening on', port));
