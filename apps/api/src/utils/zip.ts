import archiver from 'archiver';
import { Readable, PassThrough } from 'stream';

export interface ZipFileEntry {
  path: string;
  content: string | Buffer;
}

export interface ZipGenerationResult {
  stream: PassThrough;
  promise: Promise<void>;
}

export function generateZipStream(files: ZipFileEntry[], projectName: string): ZipGenerationResult {
  const archive = archiver('zip', {
    zlib: { level: 9 },
  });
  
  const passThrough = new PassThrough();
  archive.pipe(passThrough);
  
  const promise = new Promise<void>((resolve, reject) => {
    archive.on('error', (err) => {
      reject(err);
    });
    
    archive.on('end', () => {
      resolve();
    });
  });
  
  for (const file of files) {
    const normalizedPath = file.path.replace(/^\/+/, '');
    const fullPath = `${projectName}/${normalizedPath}`;
    
    if (typeof file.content === 'string') {
      archive.append(file.content, { name: fullPath });
    } else {
      archive.append(file.content, { name: fullPath });
    }
  }
  
  archive.finalize();
  
  return { stream: passThrough, promise };
}

export async function generateZipBuffer(files: ZipFileEntry[], projectName: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', {
      zlib: { level: 9 },
    });
    
    const chunks: Buffer[] = [];
    
    archive.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });
    
    archive.on('error', (err) => {
      reject(err);
    });
    
    archive.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    
    for (const file of files) {
      const normalizedPath = file.path.replace(/^\/+/, '');
      const fullPath = `${projectName}/${normalizedPath}`;
      
      if (typeof file.content === 'string') {
        archive.append(file.content, { name: fullPath });
      } else {
        archive.append(file.content, { name: fullPath });
      }
    }
    
    archive.finalize();
  });
}

export function estimateZipSize(files: ZipFileEntry[]): number {
  const totalUncompressed = files.reduce((sum, file) => {
    const size = typeof file.content === 'string' 
      ? Buffer.byteLength(file.content, 'utf-8')
      : file.content.length;
    return sum + size;
  }, 0);
  
  return Math.ceil(totalUncompressed * 0.7);
}

export function sanitizeProjectNameForZip(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100) || 'project';
}
