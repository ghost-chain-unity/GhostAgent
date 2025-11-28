# LLM & Text Generation Inference (TGI) Setup Guide

Complete guide to deploy and configure Large Language Models for Ghost Agent using Text Generation Inference (TGI).

---

## 🤖 Overview

Ghost Agent supports multiple LLM models through **Text Generation Inference (TGI)**, a production-ready inference server by Hugging Face.

**Supported Models:**
- **DeepSeek Coder 33B** - Best for code generation (recommended)
- **Qwen 2.5 Coder 32B** - High context window (131K)
- **StarCoder 2 7B** - Lightweight, fast
- **CodeLlama 13B** - Facebook's code model
- **SQLCoder 7B** - SQL generation specialist

---

## 🚀 Option 1: Deploy TGI on Railway (Recommended for Production)

### Prerequisites
- Railway account with GPU credits
- SSH access to Railway VM (optional, for debugging)

### Step 1: Create Railway Service

1. Go to https://railway.app → Your Project
2. Click **New** → **Service** → **Docker Image**
3. Use Docker image: `ghcr.io/huggingface/text-generation-inference:latest`

### Step 2: Configure Railway Service

```bash
# In Railway Dashboard → Variables

# Model Selection (pick ONE)
MODEL_ID=deepseek-ai/deepseek-coder-33b-instruct
# OR
MODEL_ID=Qwen/Qwen2.5-Coder-32B-Instruct
# OR
MODEL_ID=bigcode/starcoder2-7b

# API Configuration
PORT=8080
HUGGING_FACE_TOKEN=${{ secret.HF_TOKEN }}

# Performance Tuning
MAX_BATCH_PREFILL_TOKENS=4096
MAX_TOTAL_TOKENS=8192
NUM_SHARD=1  # Adjust based on GPU count
CUDA_GRAPHS=1

# Memory Management
QUANTIZE=bitsandbytes-nf4  # Optional: reduce memory usage 50%
```

### Step 3: Configure GPU

1. Click **Settings** → **Plan**
2. Select **GPU**: `A100` (recommended) or `V100`
3. Select **Size**: 40GB for 33B models, 20GB for smaller models
4. Click **Deploy**

**GPU Options:**
- **A100 40GB**: ~$4.50/hr - Best performance
- **V100 32GB**: ~$2.50/hr - Good value
- **L40 48GB**: ~$1.00/hr - Cheap, adequate

### Step 4: Wait for Deployment

- Docker image pull: ~5-10 minutes
- Model download: ~30-60 minutes (depends on model size)
- Startup: ~5-10 minutes

Total: ~45-80 minutes for first deployment

### Step 5: Get TGI Endpoint

1. Go to Railway dashboard
2. Find TGI service → **Networking** tab
3. Copy **Public URL** (e.g., `https://tgi-prod-xxxx.railway.app`)
4. Test endpoint:

```bash
curl https://tgi-prod-xxxx.railway.app/health

# Should return: {"status":"ok"}
```

### Step 6: Configure Ghost Agent Backend

Add to Railway API environment variables:

```bash
LLM_ENDPOINT=https://tgi-prod-xxxx.railway.app
MODEL_IDS=deepseek-coder-33b,qwen-32b,starcoder-7b
HUGGING_FACE_HUB_TOKEN=hf_xxxxx
```

---

## 🌐 Option 2: Deploy TGI on Modal.com (Serverless, Cost-Effective)

### Prerequisites
- Modal account (free tier available)
- API token from Modal

### Step 1: Create Modal Function

1. Create file `tgi_modal.py`:

```python
import modal
import subprocess
import os

app = modal.App("ghost-agent-tgi")

# Use Modal's container image with CUDA support
image = modal.Image.debian_slim(
    python_version="3.11"
).pip_install(
    "text-generation",
    "torch",
    "transformers",
)

@app.cls(
    gpu="A100",  # Options: "A100", "A40", "L40"
    timeout=3600,
    container_idle_timeout=300,  # Auto-scale down
)
class TextGenerationService:
    def __enter__(self):
        # Download model on container startup
        model_id = os.getenv(
            "MODEL_ID", 
            "deepseek-ai/deepseek-coder-33b-instruct"
        )
        subprocess.run([
            "text-generation-launcher",
            "--model-id", model_id,
            "--port", "8000",
        ], check=True)
    
    @modal.web_endpoint(method="POST")
    def generate(self, request: dict):
        # Forward requests to TGI
        import httpx
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "http://localhost:8000/generate",
                json=request,
            )
        return response.json()

@app.function()
@modal.web_endpoint()
def health():
    return {"status": "ok"}
```

2. Deploy to Modal:

```bash
modal deploy tgi_modal.py

# Get endpoint URL from output
# https://username--ghost-agent-tgi-textgenerationservice.modal.run
```

### Step 2: Configure Ghost Agent

Add to backend environment:

```bash
LLM_ENDPOINT=https://username--ghost-agent-tgi-textgenerationservice.modal.run
MODAL_API_TOKEN=your-modal-api-token
```

### Advantages:
- ✅ No upfront infrastructure costs
- ✅ Auto-scales based on traffic
- ✅ Cheaper than Railway for low traffic (~$0.10/request)
- ✅ 300s idle timeout (scales to zero)

### Disadvantages:
- ⚠️ Cold start penalty (~10-30s first request)
- ⚠️ More expensive for consistent high traffic

---

## 🔧 Option 3: Local TGI Setup (Development Only)

### Step 1: Install TGI

```bash
# Clone TGI repository
git clone https://github.com/huggingface/text-generation-inference.git
cd text-generation-inference

# Build from source (requires Rust + CUDA)
cargo build --release
```

### Step 2: Run Locally

```bash
# Start TGI server
./target/release/text-generation-launcher \
  --model-id deepseek-ai/deepseek-coder-33b-instruct \
  --port 8080 \
  --quantize bitsandbytes-nf4

# Server runs at http://localhost:8080
```

### Step 3: Configure Ghost Agent (Dev)

```bash
LLM_ENDPOINT=http://localhost:8080
HUGGING_FACE_HUB_TOKEN=hf_xxxxx
```

---

## 📊 Testing TGI Endpoint

### Health Check

```bash
curl https://your-tgi-endpoint.com/health
# Expected: {"status":"ok"}
```

### Generate Code

```bash
curl -X POST https://your-tgi-endpoint.com/generate \
  -H "Content-Type: application/json" \
  -d '{
    "inputs": "def hello_world():",
    "parameters": {
      "max_new_tokens": 100,
      "temperature": 0.7,
      "top_p": 0.95
    }
  }'
```

### Expected Response

```json
[
  {
    "generated_text": "def hello_world():\n    print('Hello, World!')\n\nhello_world()"
  }
]
```

---

## 🔐 Security Best Practices

### 1. API Token Management

```bash
# NEVER commit tokens to Git
# Use Railway/Vercel secrets management

# In Railway:
HUGGING_FACE_HUB_TOKEN=${{ secret.HF_TOKEN }}

# In Vercel:
NEXT_PUBLIC_HF_TOKEN=*** (never expose this)
```

### 2. TGI Access Control

```bash
# Option: Add authentication to TGI
# Add to Railway TGI service env vars:
AUTHORIZATION_TOKEN=your-secure-token

# Then include in requests:
curl -H "Authorization: Bearer your-secure-token" \
  https://your-tgi-endpoint.com/generate
```

### 3. Rate Limiting

```bash
# Configure in Ghost Agent API
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Prevents abuse of expensive LLM inference
```

---

## 💰 Cost Analysis

### Monthly Costs (Approximate)

| Option | Model | Cost | Notes |
|--------|-------|------|-------|
| **Railway A100** | 33B | $3,240/month | Always-on, best performance |
| **Railway V100** | 33B | $1,800/month | Always-on, good value |
| **Modal** | 33B | $0.10-0.20/req | Pay-per-use, scales to zero |
| **Local (your PC)** | Any | $0 | GPU cost only |

**Recommendation:**
- **Development**: Local or Modal ($0-50/month)
- **MVP**: Modal ($100-500/month depending on usage)
- **Production**: Railway A100 ($3,240/month) or Modal auto-scaling

---

## 🚨 Troubleshooting

### Issue: TGI Service Won't Start

**Solution:**
1. Check Railway logs: `Service Logs` tab
2. Verify GPU available
3. Increase timeout (some models need 5-10 minutes to load)
4. Restart service

### Issue: Out of Memory (OOM)

**Solutions:**
- Enable quantization: `QUANTIZE=bitsandbytes-nf4`
- Use smaller model: StarCoder 7B instead of 33B
- Increase GPU memory: A100 40GB instead of V100 32GB
- Set `MAX_BATCH_PREFILL_TOKENS=2048`

### Issue: Slow Generation Speed

**Solutions:**
- Check GPU utilization: `nvidia-smi`
- Increase batch size: `MAX_BATCH_PREFILL_TOKENS=8192`
- Use quantization for speed tradeoff
- Switch from V100 to A100

### Issue: 504 Gateway Timeout

**Causes:**
- Model too large for GPU memory
- Inference taking too long
- Network timeout

**Solutions:**
```bash
# In Ghost Agent API, add timeout handling
GENERATION_TIMEOUT=120  # seconds
GENERATION_RETRIES=3
```

---

## ✅ Production Checklist

- [ ] TGI service deployed (Railway or Modal)
- [ ] Endpoint tested and responding
- [ ] `LLM_ENDPOINT` configured in Railway env vars
- [ ] `HUGGING_FACE_HUB_TOKEN` set as secret
- [ ] Multiple models configured in `MODEL_IDS`
- [ ] Rate limiting configured
- [ ] Monitoring/alerting set up
- [ ] Cost optimization reviewed
- [ ] Disaster recovery plan (model failover)
- [ ] Load testing completed

---

## 📚 References

- [Text Generation Inference Docs](https://huggingface.co/docs/text-generation-inference/)
- [Railway GPU Pricing](https://railway.app/pricing)
- [Modal.com Pricing](https://modal.com/pricing)
- [Hugging Face Models](https://huggingface.co/models?pipeline_tag=text-generation)
- [DeepSeek Coder Model Card](https://huggingface.co/deepseek-ai/deepseek-coder-33b-instruct)
