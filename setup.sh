#!/bin/bash

# RAG Pipeline Project Setup Script
# This script helps set up the development environment

echo "🚀 RAG Pipeline Project Setup"
echo "=============================="

# Check for required tools
echo "Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi
echo "✅ Node.js $(node -v)"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed."
    exit 1
fi
echo "✅ npm $(npm -v)"

# Check for Cloudflare Wrangler
if ! command -v wrangler &> /dev/null; then
    echo "📦 Installing Cloudflare Wrangler..."
    npm install -g wrangler
fi
echo "✅ Wrangler installed"

# Install dependencies
echo ""
echo "Installing dependencies..."
npm install

# Create .env.local from example
if [ ! -f .env.local ]; then
    echo ""
    echo "Creating .env.local file..."
    cp .env.example .env.local
    echo "✅ Created .env.local - Please update with your credentials"
else
    echo "✅ .env.local already exists"
fi

# Setup Supabase
echo ""
echo "Setting up Supabase..."
echo "Please ensure you have:"
echo "1. Created a Supabase project"
echo "2. Enabled pgvector extension"
echo "3. Updated .env.local with your Supabase credentials"
echo ""
read -p "Have you completed these steps? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Running database migrations..."
    # Note: You'll need to run these migrations in Supabase SQL editor
    echo "Please run the following migrations in your Supabase SQL editor:"
    echo "1. packages/database/migrations/001_initial_schema.sql"
    echo "2. packages/database/migrations/002_vector_search_functions.sql"
fi

# Setup Cloudflare Workers
echo ""
echo "Setting up Cloudflare Workers..."
echo "Please ensure you have:"
echo "1. A Cloudflare account"
echo "2. Created KV namespaces for your workers"
echo "3. Updated wrangler.toml files with your account details"
echo ""
read -p "Have you completed these steps? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Authenticating with Cloudflare..."
    wrangler login
fi

# Create necessary directories if they don't exist
echo ""
echo "Creating directory structure..."
mkdir -p apps/web
mkdir -p apps/workers/insights
mkdir -p packages/shared
mkdir -p packages/ai-context
mkdir -p infrastructure/cloudflare
mkdir -p infrastructure/supabase
mkdir -p docs

echo "✅ Directory structure created"

# Final instructions
echo ""
echo "========================================="
echo "✅ Setup Complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Update .env.local with your API keys and credentials"
echo "2. Run database migrations in Supabase"
echo "3. Deploy workers: npm run deploy:workers"
echo "4. Start development: npm run dev"
echo ""
echo "For detailed instructions, see README.md"
echo ""
echo "Happy coding! 🚀"
