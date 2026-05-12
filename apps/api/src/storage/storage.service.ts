import { Injectable } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { requireConfig } from '../common/validation';
import { ApiError } from '../common/api-error';

@Injectable()
export class StorageService {
  private client: SupabaseClient | null = null;

  private get bucket() {
    return requireConfig('SUPABASE_STORAGE_BUCKET', process.env.SUPABASE_STORAGE_BUCKET);
  }

  private getClient() {
    if (this.client) {
      return this.client;
    }

    const url = requireConfig('SUPABASE_URL', process.env.SUPABASE_URL);
    const serviceRoleKey = requireConfig(
      'SUPABASE_SERVICE_ROLE_KEY',
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    );
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return this.client;
  }

  async uploadResume(path: string, buffer: Buffer, contentType: string) {
    const { error } = await this.getClient().storage.from(this.bucket).upload(path, buffer, {
      contentType,
      upsert: true,
    });

    if (error) {
      throw new ApiError('UPLOAD_FAILED', 'PDF 上传到文件存储失败');
    }

    return path;
  }

  async createSignedUrl(path: string) {
    const { data, error } = await this.getClient().storage.from(this.bucket).createSignedUrl(path, 60);
    if (error || !data?.signedUrl) {
      throw new ApiError('UPLOAD_FAILED', '无法生成 PDF 预览地址');
    }
    return data.signedUrl;
  }
}
