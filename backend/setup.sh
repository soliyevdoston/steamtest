#!/bin/bash
# SteamTest backend setup — VPS da bir marta ishga tushiring

echo "📦 Node dependencies..."
npm install

echo "🐍 Python dependencies (PDF parser)..."
pip3 install pymupdf pymupdf4llm 2>/dev/null || pip install pymupdf pymupdf4llm

echo "✅ Tayyor!"
