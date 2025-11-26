import { eq, and, like, sql } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import multipart from '@fastify/multipart';
// @ts-expect-error - uuid has no type declarations
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';
import {
  FILE_UPLOAD_LIMITS,
  BLOCKED_FILE_EXTENSIONS,
  CreateFileSchema,
  UpdateFileSchema,
  FileListQuerySchema,
  type CreateFileInput,
  type UpdateFileInput,
  type FileListQuery,
} from '../types/validation.js';
import {
  getFileExtension,
  isBlockedFile,
  calculateChecksum,
  detectLanguage,
  sanitizePath,
  getMimeType,
  isTextFile,
  parseRangeHeader,
  formatFileSize,
} from '../utils/files.js';
import { generateZipStream, sanitizeProjectNameForZip } from '../utils/zip.js';

interface FileParams {
  projectId: string;
  fileId?: string;
}

interface FileListQuerystring {
  limit?: string;
  offset?: string;
  path?: string;
  language?: string;
}

export async function fileRoutes(app: FastifyInstance) {
  await app.register(multipart, {
    limits: {
      fileSize: FILE_UPLOAD_LIMITS.MAX_FILE_SIZE,
      files: FILE_UPLOAD_LIMITS.MAX_FILES_PER_UPLOAD,
    },
  });

  async function getProject(projectId: string) {
    const db = getDb();
    const project = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    return project[0] || null;
  }

  async function getProjectTotalSize(projectId: string): Promise<number> {
    const db = getDb();
    const result = await db
      .select({ totalSize: sql<number>`COALESCE(SUM(${projectFiles.size}), 0)` })
      .from(projectFiles)
      .where(eq(projectFiles.projectId, projectId));
    return Number(result[0]?.totalSize || 0);
  }

  app.post<{ Params: { projectId: string }; Body: CreateFileInput }>(
    '/api/v1/projects/:projectId/files',
    async (request: FastifyRequest<{ Params: { projectId: string }; Body: CreateFileInput }>, reply: FastifyReply) => {
      try {
        const { projectId } = request.params;
        const project = await getProject(projectId);
        
        if (!project) {
          return reply.code(404).send({
            error: {
              code: 'PROJECT_NOT_FOUND',
              message: 'Project not found',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const contentType = request.headers['content-type'] || '';
        
        if (contentType.includes('multipart/form-data')) {
          return handleMultipartUpload(request, reply, projectId);
        }
        
        const validated = CreateFileSchema.parse(request.body);
        const sanitizedPath = sanitizePath(validated.path);
        
        if (isBlockedFile(sanitizedPath)) {
          return reply.code(400).send({
            error: {
              code: 'BLOCKED_FILE_TYPE',
              message: 'This file type is not allowed',
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const contentSize = Buffer.byteLength(validated.content, 'utf-8');
        if (contentSize > FILE_UPLOAD_LIMITS.MAX_FILE_SIZE) {
          return reply.code(400).send({
            error: {
              code: 'FILE_TOO_LARGE',
              message: `File exceeds maximum size of ${formatFileSize(FILE_UPLOAD_LIMITS.MAX_FILE_SIZE)}`,
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const currentSize = await getProjectTotalSize(projectId);
        if (currentSize + contentSize > FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE) {
          return reply.code(400).send({
            error: {
              code: 'PROJECT_SIZE_LIMIT_EXCEEDED',
              message: `Project would exceed maximum size of ${formatFileSize(FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE)}`,
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const db = getDb();
        const fileId = uuidv4();
        const checksum = calculateChecksum(validated.content);
        const language = validated.language || detectLanguage(sanitizedPath);

        await db.insert(projectFiles).values({
          id: fileId,
          projectId,
          path: sanitizedPath,
          content: validated.content,
          language,
          size: BigInt(contentSize),
          checksum,
        });

        const created = await db
          .select()
          .from(projectFiles)
          .where(eq(projectFiles.id, fileId))
          .limit(1);

        return reply.code(201).send({
          ...created[0],
          size: Number(created[0].size),
        });
      } catch (error: any) {
        if (error.name === 'ZodError') {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: error.errors?.[0]?.message || 'Validation failed',
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }
        throw error;
      }
    }
  );

  async function handleMultipartUpload(
    request: FastifyRequest<{ Params: { projectId: string } }>,
    reply: FastifyReply,
    projectId: string
  ) {
    const db = getDb();
    const uploadedFiles: any[] = [];
    const errors: any[] = [];
    
    let currentProjectSize = await getProjectTotalSize(projectId);
    
    try {
      const parts = request.parts();
      
      for await (const part of parts) {
        if (part.type === 'file') {
          const filename = part.filename;
          
          if (!filename) {
            errors.push({ error: 'Missing filename' });
            continue;
          }
          
          if (isBlockedFile(filename)) {
            errors.push({ 
              filename,
              error: 'Blocked file type' 
            });
            continue;
          }
          
          const chunks: Buffer[] = [];
          for await (const chunk of part.file) {
            chunks.push(chunk);
          }
          const buffer = Buffer.concat(chunks);
          
          if (buffer.length > FILE_UPLOAD_LIMITS.MAX_FILE_SIZE) {
            errors.push({
              filename,
              error: `File exceeds maximum size of ${formatFileSize(FILE_UPLOAD_LIMITS.MAX_FILE_SIZE)}`,
            });
            continue;
          }
          
          if (currentProjectSize + buffer.length > FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE) {
            errors.push({
              filename,
              error: `Would exceed project size limit of ${formatFileSize(FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE)}`,
            });
            continue;
          }
          
          const sanitizedPath = sanitizePath(filename);
          const content = buffer.toString('utf-8');
          const fileId = uuidv4();
          const checksum = calculateChecksum(content);
          const language = detectLanguage(sanitizedPath);
          
          await db.insert(projectFiles).values({
            id: fileId,
            projectId,
            path: sanitizedPath,
            content,
            language,
            size: BigInt(buffer.length),
            checksum,
          });
          
          currentProjectSize += buffer.length;
          
          uploadedFiles.push({
            id: fileId,
            path: sanitizedPath,
            size: buffer.length,
            language,
          });
        }
      }
      
      return reply.code(201).send({
        uploaded: uploadedFiles,
        errors: errors.length > 0 ? errors : undefined,
        projectSize: currentProjectSize,
        projectSizeLimit: FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE,
      });
    } catch (error: any) {
      return reply.code(400).send({
        error: {
          code: 'UPLOAD_ERROR',
          message: error.message || 'File upload failed',
          statusCode: 400,
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }
  }

  app.get<{ Params: { projectId: string }; Querystring: FileListQuerystring }>(
    '/api/v1/projects/:projectId/files',
    async (request: FastifyRequest<{ Params: { projectId: string }; Querystring: FileListQuerystring }>, reply: FastifyReply) => {
      const { projectId } = request.params;
      
      const project = await getProject(projectId);
      if (!project) {
        return reply.code(404).send({
          error: {
            code: 'PROJECT_NOT_FOUND',
            message: 'Project not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const queryParams = FileListQuerySchema.parse({
        limit: request.query.limit,
        offset: request.query.offset,
        path: request.query.path,
        language: request.query.language,
      });

      const db = getDb();
      
      let conditions = [eq(projectFiles.projectId, projectId)];
      
      if (queryParams.path) {
        conditions.push(like(projectFiles.path, `%${queryParams.path}%`));
      }
      
      if (queryParams.language) {
        conditions.push(eq(projectFiles.language, queryParams.language));
      }

      const files = await db
        .select({
          id: projectFiles.id,
          path: projectFiles.path,
          language: projectFiles.language,
          size: projectFiles.size,
          checksum: projectFiles.checksum,
        })
        .from(projectFiles)
        .where(and(...conditions))
        .limit(queryParams.limit)
        .offset(queryParams.offset);

      const countResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(projectFiles)
        .where(and(...conditions));

      const totalSize = await getProjectTotalSize(projectId);

      return {
        total: Number(countResult[0]?.count || 0),
        limit: queryParams.limit,
        offset: queryParams.offset,
        projectSize: totalSize,
        projectSizeLimit: FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE,
        files: files.map((f: typeof files[number]) => ({ ...f, size: Number(f.size) })),
      };
    }
  );

  app.get<{ Params: FileParams }>(
    '/api/v1/projects/:projectId/files/:fileId',
    async (request: FastifyRequest<{ Params: FileParams }>, reply: FastifyReply) => {
      const { projectId, fileId } = request.params;

      const project = await getProject(projectId);
      if (!project) {
        return reply.code(404).send({
          error: {
            code: 'PROJECT_NOT_FOUND',
            message: 'Project not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const db = getDb();
      const file = await db
        .select()
        .from(projectFiles)
        .where(and(
          eq(projectFiles.id, fileId!),
          eq(projectFiles.projectId, projectId)
        ))
        .limit(1);

      if (file.length === 0) {
        return reply.code(404).send({
          error: {
            code: 'FILE_NOT_FOUND',
            message: 'File not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const rangeHeader = request.headers.range;
      if (rangeHeader) {
        const fileSize = Number(file[0].size);
        const range = parseRangeHeader(rangeHeader, fileSize);
        
        if (!range) {
          return reply.code(416).send({
            error: {
              code: 'RANGE_NOT_SATISFIABLE',
              message: 'Requested range not satisfiable',
              statusCode: 416,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const content = file[0].content.slice(range.start, range.end + 1);
        
        return reply
          .code(206)
          .header('Content-Range', `bytes ${range.start}-${range.end}/${fileSize}`)
          .header('Accept-Ranges', 'bytes')
          .header('Content-Length', content.length)
          .send({
            ...file[0],
            content,
            size: Number(file[0].size),
          });
      }

      return {
        ...file[0],
        size: Number(file[0].size),
      };
    }
  );

  app.get<{ Params: FileParams }>(
    '/api/v1/projects/:projectId/files/:fileId/preview',
    async (request: FastifyRequest<{ Params: FileParams }>, reply: FastifyReply) => {
      const { projectId, fileId } = request.params;

      const project = await getProject(projectId);
      if (!project) {
        return reply.code(404).send({
          error: {
            code: 'PROJECT_NOT_FOUND',
            message: 'Project not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const db = getDb();
      const file = await db
        .select()
        .from(projectFiles)
        .where(and(
          eq(projectFiles.id, fileId!),
          eq(projectFiles.projectId, projectId)
        ))
        .limit(1);

      if (file.length === 0) {
        return reply.code(404).send({
          error: {
            code: 'FILE_NOT_FOUND',
            message: 'File not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const mimeType = getMimeType(file[0].path);
      const isText = isTextFile(file[0].path);

      if (isText) {
        return reply
          .header('Content-Type', `${mimeType}; charset=utf-8`)
          .header('Content-Disposition', `inline; filename="${file[0].path.split('/').pop()}"`)
          .header('Cache-Control', 'no-cache')
          .send(file[0].content);
      }

      return reply
        .header('Content-Type', mimeType)
        .header('Content-Disposition', `inline; filename="${file[0].path.split('/').pop()}"`)
        .header('Cache-Control', 'no-cache')
        .send(file[0].content);
    }
  );

  app.patch<{ Params: FileParams; Body: UpdateFileInput }>(
    '/api/v1/projects/:projectId/files/:fileId',
    async (request: FastifyRequest<{ Params: FileParams; Body: UpdateFileInput }>, reply: FastifyReply) => {
      try {
        const { projectId, fileId } = request.params;

        const project = await getProject(projectId);
        if (!project) {
          return reply.code(404).send({
            error: {
              code: 'PROJECT_NOT_FOUND',
              message: 'Project not found',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const db = getDb();
        const existing = await db
          .select()
          .from(projectFiles)
          .where(and(
            eq(projectFiles.id, fileId!),
            eq(projectFiles.projectId, projectId)
          ))
          .limit(1);

        if (existing.length === 0) {
          return reply.code(404).send({
            error: {
              code: 'FILE_NOT_FOUND',
              message: 'File not found',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const validated = UpdateFileSchema.parse(request.body);
        
        const updateData: any = {};
        
        if (validated.path) {
          const sanitizedPath = sanitizePath(validated.path);
          if (isBlockedFile(sanitizedPath)) {
            return reply.code(400).send({
              error: {
                code: 'BLOCKED_FILE_TYPE',
                message: 'This file type is not allowed',
                statusCode: 400,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          updateData.path = sanitizedPath;
          updateData.language = detectLanguage(sanitizedPath);
        }

        if (validated.content !== undefined) {
          const contentSize = Buffer.byteLength(validated.content, 'utf-8');
          
          if (contentSize > FILE_UPLOAD_LIMITS.MAX_FILE_SIZE) {
            return reply.code(400).send({
              error: {
                code: 'FILE_TOO_LARGE',
                message: `File exceeds maximum size of ${formatFileSize(FILE_UPLOAD_LIMITS.MAX_FILE_SIZE)}`,
                statusCode: 400,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }

          const currentSize = await getProjectTotalSize(projectId);
          const existingFileSize = Number(existing[0].size);
          const sizeDelta = contentSize - existingFileSize;
          
          if (currentSize + sizeDelta > FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE) {
            return reply.code(400).send({
              error: {
                code: 'PROJECT_SIZE_LIMIT_EXCEEDED',
                message: `Project would exceed maximum size of ${formatFileSize(FILE_UPLOAD_LIMITS.MAX_PROJECT_SIZE)}`,
                statusCode: 400,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }

          updateData.content = validated.content;
          updateData.size = BigInt(contentSize);
          updateData.checksum = calculateChecksum(validated.content);
        }

        if (Object.keys(updateData).length === 0) {
          return reply.code(400).send({
            error: {
              code: 'NO_UPDATES',
              message: 'No valid updates provided',
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        await db
          .update(projectFiles)
          .set(updateData)
          .where(eq(projectFiles.id, fileId!));

        const updated = await db
          .select()
          .from(projectFiles)
          .where(eq(projectFiles.id, fileId!))
          .limit(1);

        return {
          ...updated[0],
          size: Number(updated[0].size),
        };
      } catch (error: any) {
        if (error.name === 'ZodError') {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: error.errors?.[0]?.message || 'Validation failed',
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }
        throw error;
      }
    }
  );

  app.delete<{ Params: FileParams }>(
    '/api/v1/projects/:projectId/files/:fileId',
    async (request: FastifyRequest<{ Params: FileParams }>, reply: FastifyReply) => {
      const { projectId, fileId } = request.params;

      const project = await getProject(projectId);
      if (!project) {
        return reply.code(404).send({
          error: {
            code: 'PROJECT_NOT_FOUND',
            message: 'Project not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const db = getDb();
      const existing = await db
        .select()
        .from(projectFiles)
        .where(and(
          eq(projectFiles.id, fileId!),
          eq(projectFiles.projectId, projectId)
        ))
        .limit(1);

      if (existing.length === 0) {
        return reply.code(404).send({
          error: {
            code: 'FILE_NOT_FOUND',
            message: 'File not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      await db
        .delete(projectFiles)
        .where(eq(projectFiles.id, fileId!));

      return reply.code(204).send();
    }
  );

  app.get<{ Params: { projectId: string } }>(
    '/api/v1/projects/:projectId/download',
    async (request: FastifyRequest<{ Params: { projectId: string } }>, reply: FastifyReply) => {
      const { projectId } = request.params;

      const project = await getProject(projectId);
      if (!project) {
        return reply.code(404).send({
          error: {
            code: 'PROJECT_NOT_FOUND',
            message: 'Project not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const db = getDb();
      const files = await db
        .select()
        .from(projectFiles)
        .where(eq(projectFiles.projectId, projectId));

      if (files.length === 0) {
        return reply.code(404).send({
          error: {
            code: 'NO_FILES',
            message: 'Project has no files to download',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const projectName = sanitizeProjectNameForZip(project.name);
      const zipFiles = files.map((f: typeof files[number]) => ({
        path: f.path,
        content: f.content,
      }));

      const { stream, promise } = generateZipStream(zipFiles, projectName);

      reply
        .header('Content-Type', 'application/zip')
        .header('Content-Disposition', `attachment; filename="${projectName}.zip"`)
        .header('Cache-Control', 'no-cache');

      promise.catch((err) => {
        request.log.error(err, 'Error generating zip file');
      });

      return reply.send(stream);
    }
  );
}
