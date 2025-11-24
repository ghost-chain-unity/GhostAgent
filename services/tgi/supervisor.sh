#!/bin/bash
# Simple supervisor script to launch multiple models (one at a time) or pass model-id env
if [ -z "$MODEL_ID" ]; then
  echo "No MODEL_ID set. Use MODEL_ID env to set active model."
fi
exec text-generation-launcher --model-id "${MODEL_ID}" --host 0.0.0.0 --port 8080
