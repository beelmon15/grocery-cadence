#!/bin/bash
export PATH="$HOME/local/node/bin:$PATH"
cd "$(dirname "$0")"
exec npx expo start --web --port 8081
