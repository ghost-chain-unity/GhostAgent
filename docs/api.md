# API Reference (brief)

POST /generate/project
- body: { template, name }
- returns: { jobId, download }

POST /repo/fix
- body: { owner, repo, installationId, files }
- returns: { ok, result }

POST /sandbox/run
- body: { files, cmd }
- returns: { id, stdout, stderr }

POST /upload/fix
- body: multipart/form-data: file=zip
- returns: { jobId }
