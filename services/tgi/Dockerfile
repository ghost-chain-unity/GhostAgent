FROM ghcr.io/huggingface/text-generation-inference:1.4
ENV PORT=8080
ENV MODEL_ID=${MODEL_ID}
CMD ["text-generation-launcher", "--model-id", "${MODEL_ID}", "--host", "0.0.0.0", "--port", "${PORT}"]
