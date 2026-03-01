import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";

export interface StorageProviderInterface {
  ensureProjectStructure(projectId: number): Promise<string>;
  saveSubmissionFile(params: {
    projectId: number;
    itemId: number;
    fileName: string;
    buffer: Buffer;
    mimeType?: string;
  }): Promise<{ storageKey: string; fileSize: number; checksumSha256: string }>;
  getSubmissionFile(storageKey: string): Promise<Buffer>;
}

const UPLOAD_BASE = path.join(process.cwd(), "uploads");

export class DiskStorageProvider implements StorageProviderInterface {
  async ensureProjectStructure(projectId: number): Promise<string> {
    const dir = path.join(UPLOAD_BASE, String(projectId));
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  async saveSubmissionFile(params: {
    projectId: number;
    itemId: number;
    fileName: string;
    buffer: Buffer;
    mimeType?: string;
  }): Promise<{ storageKey: string; fileSize: number; checksumSha256: string }> {
    const baseDir = await this.ensureProjectStructure(params.projectId);
    const itemDir = path.join(baseDir, String(params.itemId));
    if (!fs.existsSync(itemDir)) {
      fs.mkdirSync(itemDir, { recursive: true });
    }

    const timestamp = Date.now();
    const safeFileName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storageKey = path.join(
      String(params.projectId),
      String(params.itemId),
      `${timestamp}_${safeFileName}`
    );
    const fullPath = path.join(UPLOAD_BASE, storageKey);

    const checksumSha256 = crypto
      .createHash("sha256")
      .update(params.buffer)
      .digest("hex");

    fs.writeFileSync(fullPath, params.buffer);

    return {
      storageKey,
      fileSize: params.buffer.length,
      checksumSha256,
    };
  }

  async getSubmissionFile(storageKey: string): Promise<Buffer> {
    const fullPath = path.join(UPLOAD_BASE, storageKey);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`File not found: ${storageKey}`);
    }
    return fs.readFileSync(fullPath);
  }
}

export const storageProvider = new DiskStorageProvider();
