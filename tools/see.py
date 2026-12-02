#!/usr/bin/env python3
"""Ask a vision model what a frame of the game actually looks like.

This is QA eyes, not grading: the model is shown a real screenshot and asked for an honest,
specific description plus layout faults. Usage:
  python3 tools/see.py <image.png> [prompt]
"""
import base64
import json
import os
import sys
import urllib.request

MODEL = os.environ.get('VISION_MODEL', 'alibaba/qwen3-vl-235b-a22b-instruct')
ENDPOINT = 'https://api.sandbase.ai/v1/chat/completions'
KEY_FILE = os.path.expanduser('~/.vision_key')

DEFAULT_PROMPT = (
    'You are looking at a screenshot of a browser game about gardening. '
    'Describe what you actually see, concretely and in order: the layout (what is where), '
    'the interface elements and whether their text is legible, the plants and whether you can '
    'tell different growth stages apart, the character and whether they hold a watering can, '
    'the palette and lighting. Then list every visual fault you can see: overlapping elements, '
    'text running off a panel, shapes that look broken, empty areas, muddy contrast, anything '
    'that looks unfinished. Be blunt and specific about positions (left/centre/right, top/bottom). '
    'Finish with a one-line verdict on whether this looks like a finished, attractive game.'
)


def main():
    path = sys.argv[1]
    prompt = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_PROMPT
    key = open(KEY_FILE).read().strip()
    b64 = base64.b64encode(open(path, 'rb').read()).decode()
    body = {
        'model': MODEL,
        'temperature': 0.2,
        'max_tokens': 1200,
        'messages': [{
            'role': 'user',
            'content': [
                {'type': 'text', 'text': prompt},
                {'type': 'image_url', 'image_url': {'url': 'data:image/png;base64,' + b64}},
            ],
        }],
    }
    req = urllib.request.Request(ENDPOINT, data=json.dumps(body).encode(),
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    try:
        data = json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as err:
        print('HTTP', err.code, err.read().decode()[:400])
        return 1
    print(data['choices'][0]['message']['content'])
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
