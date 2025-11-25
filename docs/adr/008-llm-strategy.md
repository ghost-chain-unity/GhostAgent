# ADR-008: LLM Strategy - Text Generation Inference (TGI) + Multi-Model

## Status
Proposed

## Date
2025-11-24

## Context

Ghost Agent's core value proposition is AI-powered code generation. LLM requirements:
- **Code generation**: Generate full projects from prompts
- **Code fixing**: Auto-fix bugs and errors
- **Multi-language**: Support JS, Python, Go, Rust, etc
- **Performance**: < 5s for simple projects, < 30s for complex
- **Cost-effective**: Minimize inference costs
- **Flexibility**: Support multiple models for different use cases

Model requirements:
- Strong code generation capabilities
- Large context window (32K+ tokens)
- Fast inference (low latency)
- Open-source (no API vendor lock-in)
- Self-hostable or affordable API

Use cases by model:
- **Simple projects**: Small, fast models (StarCoder 2)
- **Complex projects**: Large models (DeepSeek Coder, Qwen 2.5)
- **Code fixing**: Specialized models (CodeLlama)
- **Explanations**: Instruction-tuned models

## Decision

**We will use Text Generation Inference (TGI) with a multi-model strategy.**

### Primary Infrastructure: TGI
- **Server**: HuggingFace Text Generation Inference (TGI)
- **Deployment**: Railway with GPU instances (or Modal for serverless)
- **Protocol**: HTTP/gRPC API
- **Features**: Streaming, batching, quantization, continuous batching

### Model Selection

#### **Tier 1: Fast Models** (< 10B params)
- **StarCoder 2-7B**: Fast, good for simple projects
- **CodeQwen 1.5-7B**: Excellent code completion
- **Use case**: Quick prototypes, templates, simple apps

#### **Tier 2: Quality Models** (10-30B params)
- **DeepSeek Coder-33B**: Best open-source code model
- **Qwen 2.5 Coder-32B**: State-of-the-art multilingual
- **Use case**: Complex projects, production-quality code

#### **Tier 3: Specialized Models**
- **CodeLlama-13B-Instruct**: Code explanations, fixes
- **SQLCoder-7B**: Database schema generation
- **Use case**: Bug fixing, code review, specialized tasks

### Model Selection Logic
```python
def select_model(complexity: str, language: str):
    if complexity == 'simple':
        return 'starcoder2-7b'
    elif complexity == 'complex':
        if language in ['python', 'javascript']:
            return 'deepseek-coder-33b'
        else:
            return 'qwen2.5-coder-32b'
    elif complexity == 'fix':
        return 'codellama-13b-instruct'
```

## Consequences

### Positive
- **Cost Control**: Self-hosted = no API fees
- **Flexibility**: Switch models per use case
- **Performance**: TGI optimized for inference (vLLM-level speed)
- **Privacy**: No data sent to third-party APIs
- **Scalability**: Horizontal scaling with multiple TGI instances
- **Open Source**: No vendor lock-in
- **Customization**: Can fine-tune models if needed
- **Streaming**: Real-time token generation (better UX)

### Negative
- **Infrastructure Cost**: GPU instances expensive ($100-500/month)
- **Ops Complexity**: Need to manage TGI deployment
- **Cold Start**: First request slower (mitigated by keep-alive)
- **Model Management**: Need to download/update models
- **VRAM Requirements**: 33B models need 24GB+ GPU
- **Expertise Required**: Team needs to understand model deployment

### Neutral
- Need to implement model routing logic
- Requires prompt engineering for each model
- Cache frequently generated projects (Dragonfly)
- Monitor model performance and costs

## Alternatives Considered

### Alternative 1: OpenAI API (GPT-4)
- **Pros**:
  - Best code generation quality
  - No infrastructure management
  - Fast, reliable API
  - Excellent documentation
- **Cons**:
  - Expensive ($0.01-0.06 per 1K tokens)
  - Vendor lock-in
  - API rate limits
  - Privacy concerns (data sent to OpenAI)
  - Unpredictable pricing changes
- **Why rejected**: 
  - Cost prohibitive at scale
  - Vendor lock-in unacceptable
  - Open-source models now competitive

### Alternative 2: Anthropic Claude
- **Pros**:
  - Excellent code generation
  - Large context (100K+ tokens)
  - Good at following instructions
  - Reliable API
- **Cons**:
  - Expensive (similar to GPT-4)
  - Vendor lock-in
  - No self-hosting option
  - Rate limits
- **Why rejected**: 
  - Same cost concerns as OpenAI
  - No self-hosting flexibility

### Alternative 3: Together.ai / Replicate
- **Pros**:
  - Managed open-source models
  - No infrastructure management
  - Pay-per-use pricing
  - Access to many models
- **Cons**:
  - Still vendor dependency
  - Costs add up ($0.20-1/M tokens)
  - Less control than self-hosting
  - Latency (external API)
- **Why rejected**: 
  - Self-hosting more cost-effective long-term
  - More control over infrastructure

### Alternative 4: vLLM (self-hosted)
- **Pros**:
  - Faster than TGI (PagedAttention)
  - Excellent throughput
  - Open-source
  - Active development
- **Cons**:
  - Python-only (harder to integrate)
  - Less mature than TGI
  - More complex setup
  - Fewer production deployments
- **Why rejected**: 
  - TGI more mature, battle-tested
  - HuggingFace backing (better support)

### Alternative 5: Ollama (local)
- **Pros**:
  - Super easy setup
  - Great for development
  - Local inference
- **Cons**:
  - Not production-ready
  - Single-machine only
  - No horizontal scaling
  - Slower than TGI
- **Why rejected**: 
  - Not suitable for multi-user production
  - TGI better for cloud deployment

## Implementation

### TGI Deployment (Railway)

```dockerfile
# Dockerfile for TGI
FROM ghcr.io/huggingface/text-generation-inference:latest

ENV MODEL_ID=deepseek-ai/deepseek-coder-33b-instruct
ENV HUGGING_FACE_HUB_TOKEN=your_token
ENV MAX_INPUT_LENGTH=8192
ENV MAX_TOTAL_TOKENS=16384
ENV QUANTIZE=bitsandbytes-nf4

CMD ["--model-id", "$MODEL_ID", "--port", "8080"]
```

### Fastify LLM Client

```typescript
// services/llm.ts
import { fetch } from 'undici'

interface GenerateOptions {
  model: string
  prompt: string
  maxTokens?: number
  temperature?: number
  stream?: boolean
}

export class LLMClient {
  private endpoint: string

  constructor(endpoint: string = process.env.LLM_ENDPOINT!) {
    this.endpoint = endpoint
  }

  async generate({
    model,
    prompt,
    maxTokens = 4096,
    temperature = 0.2,
    stream = false
  }: GenerateOptions) {
    const response = await fetch(`${this.endpoint}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: maxTokens,
          temperature,
          do_sample: temperature > 0,
          stop: ['</code>', '<|endoftext|>']
        }
      })
    })

    if (!response.ok) {
      throw new Error(`LLM error: ${response.statusText}`)
    }

    const data = await response.json()
    return data.generated_text
  }

  async generateStream(options: GenerateOptions) {
    // Streaming implementation for real-time updates
    const response = await fetch(`${this.endpoint}/generate_stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inputs: options.prompt,
        parameters: {
          max_new_tokens: options.maxTokens,
          temperature: options.temperature
        }
      })
    })

    return response.body // Return stream
  }
}
```

### Model Router

```typescript
// services/model-router.ts
export function selectModel(
  complexity: 'simple' | 'complex' | 'fix',
  language: string
): string {
  const models = {
    simple: 'starcoder2-7b',
    complex: language === 'python' || language === 'javascript' 
      ? 'deepseek-coder-33b' 
      : 'qwen2.5-coder-32b',
    fix: 'codellama-13b-instruct'
  }

  return models[complexity]
}
```

### Prompt Template System

```typescript
// prompts/generate-project.ts
export const PROJECT_GENERATION_PROMPT = `
You are an expert software engineer. Generate a complete, production-ready project based on this description:

{description}

Requirements:
- Language: {language}
- Framework: {framework}
- Include all necessary files (code, config, README)
- Follow best practices and modern conventions
- Add helpful comments
- Ensure code is runnable

Generate the project structure as JSON:
{
  "files": [
    {"path": "src/index.js", "content": "..."},
    {"path": "package.json", "content": "..."}
  ]
}
`

export function buildPrompt(template: string, vars: Record<string, string>) {
  return Object.entries(vars).reduce(
    (prompt, [key, value]) => prompt.replace(`{${key}}`, value),
    template
  )
}
```

### Response Caching

```typescript
// Cache LLM responses in Dragonfly
import { dragonfly } from '@/lib/dragonfly'

async function generateWithCache(prompt: string, model: string) {
  const cacheKey = `llm:${model}:${hashPrompt(prompt)}`
  
  // Check cache
  const cached = await dragonfly.get(cacheKey)
  if (cached) return JSON.parse(cached)
  
  // Generate
  const result = await llm.generate({ model, prompt })
  
  // Cache for 7 days
  await dragonfly.setex(cacheKey, 7 * 24 * 60 * 60, JSON.stringify(result))
  
  return result
}
```

## Model Hosting Options

### Option A: Railway GPU (Recommended for MVP)
- **Cost**: ~$200-300/month for A10G GPU
- **Pros**: Managed, easy deployment, auto-scaling
- **Cons**: Higher cost than bare metal

### Option B: Modal Serverless
- **Cost**: Pay-per-second GPU usage (~$1-2/hour when running)
- **Pros**: True serverless, zero cost when idle
- **Cons**: Cold start latency (10-30s)

### Option C: Bare Metal (RunPod, Lambda Labs)
- **Cost**: ~$0.50-1/hour for A100 GPU
- **Pros**: Cheapest for consistent usage
- **Cons**: More ops work, less managed

**Decision for MVP**: Railway GPU → Migrate to Modal for cost optimization

## Performance Optimization

### Inference Speed
- Use quantization (bitsandbytes-nf4) to reduce VRAM
- Enable continuous batching in TGI
- Implement request queuing for burst traffic
- Use smaller models for simple tasks

### Cost Optimization
- Cache common generations (templates, boilerplate)
- Route simple requests to small models
- Implement user quotas (5 projects/day free)
- Scale down GPU instances during low traffic

### Monitoring
- Track tokens per request (cost)
- Monitor inference latency (p50, p95, p99)
- Alert on error rates
- Log model performance (quality feedback)

## Success Metrics

- [ ] TGI deployed with at least one model
- [ ] Model router working (selects appropriate model)
- [ ] Streaming generation working on frontend
- [ ] Response caching reduces costs by 50%+
- [ ] p95 latency < 10s for simple projects
- [ ] p95 latency < 30s for complex projects
- [ ] Error rate < 1%

## References

- [TGI Documentation](https://huggingface.co/docs/text-generation-inference/)
- [DeepSeek Coder](https://github.com/deepseek-ai/DeepSeek-Coder)
- [Qwen 2.5 Coder](https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct)
- [StarCoder 2](https://huggingface.co/bigcode/starcoder2-7b)

## Related ADRs

- [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify LLM client
- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Response caching
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - TGI deployment
