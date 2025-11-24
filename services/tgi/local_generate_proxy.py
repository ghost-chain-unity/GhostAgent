# Minimal Flask proxy to normalize TGI responses for the agent.
from flask import Flask, request, jsonify
import os, requests, json

app = Flask(__name__)
TGI_URL = os.environ.get('TGI_URL', 'http://localhost:8080')

@app.route('/generate', methods=['POST'])
def generate():
    data = request.json
    prompt = data.get('prompt') or data.get('inputs') or ''
    payload = { "inputs": prompt, "max_new_tokens": 512 }
    r = requests.post(TGI_URL + '/generate', json=payload)
    try:
        return jsonify(r.json())
    except Exception:
        return jsonify({ "error": "failed", "raw": r.text })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8081)
