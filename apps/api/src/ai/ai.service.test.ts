import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { AiService } from './ai.service';

const openAiMock = vi.hoisted(() => ({
  create: vi.fn(),
}));

vi.mock('openai', () => ({
  default: vi.fn(() => ({
    chat: {
      completions: {
        create: openAiMock.create,
      },
    },
  })),
}));

describe('AiService OpenAI errors', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalApiKey = process.env.OPENAI_API_KEY;

  beforeEach(() => {
    process.env.NODE_ENV = 'development';
    process.env.OPENAI_API_KEY = 'test-key';
    openAiMock.create.mockReset();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    process.env.OPENAI_API_KEY = originalApiKey;
  });

  it('maps insufficient quota errors to a clear service unavailable business error', async () => {
    openAiMock.create.mockRejectedValue(
      Object.assign(new Error('429 You exceeded your current quota'), {
        status: 429,
        code: 'insufficient_quota',
        type: 'insufficient_quota',
      }),
    );

    await expect(new AiService().extractProfile('姓名：测试候选人')).rejects.toMatchObject({
      code: 'AI_SERVICE_UNAVAILABLE',
      message: 'OpenAI 额度不足，AI 服务暂不可用',
    });
  });
});
