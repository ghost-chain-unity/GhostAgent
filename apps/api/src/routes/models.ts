import type { FastifyInstance } from 'fastify';
import type { FastifyRequest, FastifyReply } from 'fastify';

export async function modelRoutes(app: FastifyInstance) {
  app.get('/api/v1/models', async (_request: FastifyRequest, _reply: FastifyReply) => {
    return {
      models: [
        {
          id: 'deepseek-coder-33b',
          name: 'DeepSeek Coder 33B',
          description: 'Best for complex projects',
          tier: 'complex',
          contextWindow: 32768,
          maxTokens: 8192,
          costPer1kTokens: 0.0045,
          averageSpeed: 'medium',
          languages: ['javascript', 'python', 'go', 'rust', 'typescript'],
        },
        {
          id: 'qwen-32b',
          name: 'Qwen 32B',
          description: 'Balanced performance',
          tier: 'balanced',
          contextWindow: 32768,
          maxTokens: 4096,
          costPer1kTokens: 0.003,
          averageSpeed: 'fast',
          languages: ['javascript', 'python', 'typescript'],
        },
        {
          id: 'starcoder-7b',
          name: 'StarCoder 7B',
          description: 'Fast and lightweight',
          tier: 'simple',
          contextWindow: 8192,
          maxTokens: 2048,
          costPer1kTokens: 0.001,
          averageSpeed: 'very-fast',
          languages: ['javascript', 'python'],
        },
      ],
      defaultModel: 'auto',
    };
  });
}
