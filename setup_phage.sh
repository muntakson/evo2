#!/bin/bash
# Phage Genome Designer - Setup Script
# Run this script to initialize the phage designer application

set -e

echo "==============================================="
echo "Phage Genome Designer - Setup"
echo "==============================================="
echo ""

# Check if we're in the right directory
if [ ! -f "backend/main.py" ]; then
    echo "Error: Please run this script from /var/www/evo2"
    exit 1
fi

# Backend setup
echo "1. Setting up backend..."
cd backend

if [ ! -d "venv" ]; then
    echo "   Creating Python virtual environment..."
    python3 -m venv venv
fi

echo "   Activating virtual environment..."
source venv/bin/activate

echo "   Installing Python dependencies..."
pip install -q --upgrade pip
pip install -q aiosqlite fastapi uvicorn pydantic python-multipart

echo "   ✓ Backend setup complete"
echo ""

# Frontend setup
echo "2. Setting up frontend..."
cd ../frontend

if [ ! -d "node_modules" ]; then
    echo "   Installing npm dependencies..."
    npm install --silent
fi

echo "   Installing Radix UI components..."
npm install --silent @radix-ui/react-slider @radix-ui/react-checkbox @radix-ui/react-progress

echo "   ✓ Frontend setup complete"
echo ""

# Database initialization
echo "3. Initializing database..."
cd ../backend
source venv/bin/activate

python3 << EOF
import asyncio
from database import init_database

async def main():
    await init_database()
    print("   ✓ Database initialized successfully")

asyncio.run(main())
EOF

echo ""

echo "==============================================="
echo "Setup Complete!"
echo "==============================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Start the backend:"
echo "   cd /var/www/evo2/backend"
echo "   source venv/bin/activate"
echo "   python -m uvicorn main:app --reload --port 5536"
echo ""
echo "2. In a new terminal, start the frontend:"
echo "   cd /var/www/evo2/frontend"
echo "   npm run dev"
echo ""
echo "3. Open your browser:"
echo "   http://localhost:3000/phage-designer"
echo ""
echo "Note: The application will run in MOCK MODE without GPU."
echo "To use the actual Evo2 model, ensure CUDA is available"
echo "and install: pip install evo2"
echo ""
