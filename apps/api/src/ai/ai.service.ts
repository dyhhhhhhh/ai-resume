import OpenAI from 'openai';
import { HttpStatus, Injectable } from '@nestjs/common';
import type { JobDescriptionDto } from '@ai-resume/shared';
import { ApiError } from '../common/api-error';
import type { ExtractedProfile, ScoreDraft } from './ai.types';

function parseJsonObject<T>(content: string): T {
  try {
    return JSON.parse(content) as T;
  } catch {
    throw new ApiError('AI_EXTRACT_FAILED', 'AI 返回内容无法解析为 JSON');
  }
}

function toOpenAiBusinessError(error: unknown, fallbackCode: 'AI_EXTRACT_FAILED' | 'AI_SCORE_FAILED') {
  if (error instanceof ApiError) return error;

  const openAiError = error as { status?: number; code?: string; type?: string };

  if (openAiError.status === 401 || openAiError.code === 'invalid_api_key') {
    return new ApiError('AI_SERVICE_UNAVAILABLE', 'OpenAI API Key 无效，AI 服务暂不可用', HttpStatus.SERVICE_UNAVAILABLE);
  }

  if (openAiError.status === 429) {
    const message =
      openAiError.code === 'insufficient_quota' || openAiError.type === 'insufficient_quota'
        ? 'OpenAI 额度不足，AI 服务暂不可用'
        : 'OpenAI 请求频率受限，请稍后重试';
    return new ApiError('AI_SERVICE_UNAVAILABLE', message, HttpStatus.SERVICE_UNAVAILABLE);
  }

  if (typeof openAiError.status === 'number' && openAiError.status >= 500) {
    return new ApiError('AI_SERVICE_UNAVAILABLE', 'OpenAI 服务暂时不可用，请稍后重试', HttpStatus.SERVICE_UNAVAILABLE);
  }

  return new ApiError(fallbackCode, fallbackCode === 'AI_EXTRACT_FAILED' ? 'AI 信息提取失败' : 'AI 评分失败');
}

@Injectable()
export class AiService {
  private client: OpenAI | null = null;

  private get model() {
    return process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
  }

  private getClient() {
    if (process.env.NODE_ENV === 'test') {
      return null;
    }

    if (!process.env.OPENAI_API_KEY) {
      throw new ApiError('AI_SERVICE_UNAVAILABLE', '缺少 OPENAI_API_KEY，AI 服务暂不可用');
    }

    if (!this.client) {
      this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    return this.client;
  }

  async extractProfile(cleanedText: string): Promise<ExtractedProfile> {
    if (process.env.NODE_ENV === 'test') {
      return {
        name: '测试候选人',
        phone: '13800000000',
        email: 'candidate@example.com',
        city: '杭州',
        education: [{ school: '测试大学', major: '计算机科学', degree: '本科', graduationTime: '2020' }],
        workExperiences: [
          { company: '测试科技', title: 'Frontend Engineer', period: '2020-2024', summary: '负责 React 项目' },
        ],
        skills: ['React', 'TypeScript', 'Node.js'],
        projects: [
          { name: '招聘系统', techStack: ['React', 'NestJS'], role: '核心开发', highlights: '完成端到端链路' },
        ],
        status: 'pending',
        manualEdited: false,
      };
    }

    const client = this.getClient();
    if (!client) {
      throw new ApiError('AI_SERVICE_UNAVAILABLE', 'AI 服务暂不可用');
    }
    let completion;
    try {
      completion = await client.chat.completions.create({
        model: this.model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              '你是招聘场景的简历结构化助手。只输出 JSON，不要编造信息，无法识别的字段用空字符串或空数组。',
          },
          {
            role: 'user',
            content: `从以下简历文本提取 JSON：{
  "name": "",
  "phone": "",
  "email": "",
  "city": "",
  "education": [{"school":"","major":"","degree":"","graduationTime":""}],
  "workExperiences": [{"company":"","title":"","period":"","summary":""}],
  "skills": [],
  "projects": [{"name":"","techStack":[],"role":"","highlights":""}],
  "status": "pending",
  "manualEdited": false
}

简历文本：
${cleanedText.slice(0, 20000)}`,
          },
        ],
      });
    } catch (error) {
      throw toOpenAiBusinessError(error, 'AI_EXTRACT_FAILED');
    }

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new ApiError('AI_EXTRACT_FAILED', 'AI 未返回简历提取结果');
    }

    return parseJsonObject<ExtractedProfile>(content);
  }

  async scoreCandidate(profile: unknown, job: JobDescriptionDto): Promise<ScoreDraft> {
    if (process.env.NODE_ENV === 'test') {
      return {
        overallScore: 86,
        skillScore: 88,
        experienceScore: 84,
        educationScore: 80,
        aiComment: '候选人与岗位要求整体匹配，React 和 TypeScript 经验突出。',
        strengths: ['前端工程经验匹配', '技术栈覆盖核心要求'],
        weaknesses: ['科学计算领域经验需要进一步确认'],
      };
    }

    const client = this.getClient();
    if (!client) {
      throw new ApiError('AI_SERVICE_UNAVAILABLE', 'AI 服务暂不可用');
    }
    let completion;
    try {
      completion = await client.chat.completions.create({
        model: this.model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              '你是招聘匹配评分助手。只输出 JSON，分数必须是 0-100 的整数，评语简洁具体。',
          },
          {
            role: 'user',
            content: `请基于候选人结构化信息和 JD 输出 JSON：
{
  "overallScore": 0,
  "skillScore": 0,
  "experienceScore": 0,
  "educationScore": 0,
  "aiComment": "",
  "strengths": [],
  "weaknesses": []
}

候选人：
${JSON.stringify(profile)}

JD：
${JSON.stringify(job)}`,
          },
        ],
      });
    } catch (error) {
      throw toOpenAiBusinessError(error, 'AI_SCORE_FAILED');
    }

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new ApiError('AI_SCORE_FAILED', 'AI 未返回评分结果');
    }

    return parseJsonObject<ScoreDraft>(content);
  }
}
