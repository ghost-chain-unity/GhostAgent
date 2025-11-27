import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  ipfsService,
  isStorageConfigured,
  runCleanupJob,
  type UploadOptions,
  type CleanupOptions,
} from '../services/storage/index.js';

interface UploadFileBody {
  content: string;
  fileName?: string;
  contentType?: string;
  projectId?: string;
  encoding?: 'utf-8' | 'base64';
}

interface UploadDirectoryBody {
  files: Array<{ path: string; content: string }>;
  directoryName?: string;
  projectId?: string;
  encoding?: 'utf-8' | 'base64';
}

interface UnpinParams {
  cid: string;
}

interface GetContentParams {
  cid: string;
}

interface GetContentQuery {
  fileName?: string;
}

interface CleanupBody {
  dryRun?: boolean;
  olderThanDays?: number;
  excludeProjectIds?: string[];
}

export async function storageRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    const configured = isStorageConfigured();
    
    if (!configured) {
      return reply.status(503).send({
        status: 'unavailable',
        message: 'IPFS storage not configured',
        configured: false,
      });
    }

    const connected = await ipfsService.testConnection();
    
    return reply.send({
      status: connected ? 'healthy' : 'degraded',
      configured: true,
      connected,
    });
  });

  fastify.get('/stats', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const stats = await ipfsService.getStorageStats();
      return reply.send(stats);
    } catch (error: any) {
      return reply.status(500).send({
        error: 'Failed to get storage stats',
        message: error.message,
      });
    }
  });

  fastify.post('/upload', async (request: FastifyRequest<{ Body: UploadFileBody }>, reply: FastifyReply) => {
    const { content, fileName, contentType, projectId, encoding = 'utf-8' } = request.body;

    if (!content) {
      return reply.status(400).send({
        error: 'Missing content',
        message: 'File content is required',
      });
    }

    try {
      const buffer = encoding === 'base64' 
        ? Buffer.from(content, 'base64') 
        : Buffer.from(content, 'utf-8');

      const options: UploadOptions = {
        fileName,
        contentType,
        projectId,
        pinToIPFS: true,
      };

      const result = await ipfsService.uploadFile(buffer, options);

      return reply.status(201).send({
        success: true,
        data: result,
      });
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return reply.status(statusCode).send({
        error: 'Upload failed',
        message: error.message,
        code: error.code,
      });
    }
  });

  fastify.post('/upload/directory', async (request: FastifyRequest<{ Body: UploadDirectoryBody }>, reply: FastifyReply) => {
    const { files, directoryName, projectId, encoding = 'utf-8' } = request.body;

    if (!files || !Array.isArray(files) || files.length === 0) {
      return reply.status(400).send({
        error: 'Missing files',
        message: 'At least one file is required',
      });
    }

    try {
      const fileEntries = files.map(file => ({
        path: file.path,
        content: encoding === 'base64'
          ? Buffer.from(file.content, 'base64')
          : Buffer.from(file.content, 'utf-8'),
      }));

      const result = await ipfsService.uploadDirectory(fileEntries, {
        directoryName,
        projectId,
      });

      return reply.status(201).send({
        success: true,
        data: result,
      });
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return reply.status(statusCode).send({
        error: 'Directory upload failed',
        message: error.message,
        code: error.code,
      });
    }
  });

  fastify.get('/content/:cid', async (request: FastifyRequest<{ Params: GetContentParams; Querystring: GetContentQuery }>, reply: FastifyReply) => {
    const { cid } = request.params;
    const { fileName } = request.query;

    try {
      const record = await ipfsService.getContentRecord(cid);

      if (!record) {
        return reply.status(404).send({
          error: 'Not found',
          message: `Content with CID ${cid} not found`,
        });
      }

      const gatewayUrl = ipfsService.getGatewayUrl(cid, fileName);

      return reply.send({
        success: true,
        data: {
          ...record,
          gatewayUrl,
        },
      });
    } catch (error: any) {
      return reply.status(500).send({
        error: 'Failed to get content',
        message: error.message,
      });
    }
  });

  fastify.get('/content/:cid/download', async (request: FastifyRequest<{ Params: GetContentParams; Querystring: GetContentQuery }>, reply: FastifyReply) => {
    const { cid } = request.params;
    const { fileName } = request.query;

    try {
      const buffer = await ipfsService.downloadFile(cid, fileName);

      const record = await ipfsService.getContentRecord(cid);
      const mimeType = record?.mimeType || 'application/octet-stream';
      const name = record?.fileName || fileName || cid;

      return reply
        .header('Content-Type', mimeType)
        .header('Content-Disposition', `attachment; filename="${name}"`)
        .header('Content-Length', buffer.length)
        .send(buffer);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return reply.status(statusCode).send({
        error: 'Download failed',
        message: error.message,
        code: error.code,
      });
    }
  });

  fastify.get('/project/:projectId', async (request: FastifyRequest<{ Params: { projectId: string } }>, reply: FastifyReply) => {
    const { projectId } = request.params;

    try {
      const content = await ipfsService.getContentByProject(projectId);

      return reply.send({
        success: true,
        data: {
          projectId,
          items: content,
          count: content.length,
        },
      });
    } catch (error: any) {
      return reply.status(500).send({
        error: 'Failed to get project content',
        message: error.message,
      });
    }
  });

  fastify.delete('/content/:cid', async (request: FastifyRequest<{ Params: UnpinParams }>, reply: FastifyReply) => {
    const { cid } = request.params;

    try {
      await ipfsService.unpin(cid);

      return reply.send({
        success: true,
        message: `Content ${cid} unpinned successfully`,
      });
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return reply.status(statusCode).send({
        error: 'Unpin failed',
        message: error.message,
        code: error.code,
      });
    }
  });

  fastify.post('/cleanup', async (request: FastifyRequest<{ Body: CleanupBody }>, reply: FastifyReply) => {
    const { dryRun = true, olderThanDays, excludeProjectIds } = request.body || {};

    try {
      const options: CleanupOptions = {
        dryRun,
        olderThanDays,
        excludeProjectIds,
      };

      const result = await runCleanupJob(options);

      return reply.send({
        success: true,
        dryRun,
        data: result,
      });
    } catch (error: any) {
      return reply.status(500).send({
        error: 'Cleanup failed',
        message: error.message,
      });
    }
  });
}
