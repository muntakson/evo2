#!/bin/bash
# Setup script for tutorial examples
#
# This script:
# 1. Recreates the database with the prompts table
# 2. Populates tutorial examples
# 3. Restarts the backend service

set -e

echo "=== EVO2 Tutorial Setup ==="
echo ""

# Navigate to backend directory
cd "$(dirname "$0")"

echo "1. Backing up existing database..."
if [ -f "evo2_portal.db" ]; then
    cp evo2_portal.db "evo2_portal.db.backup_$(date +%Y%m%d_%H%M%S)"
    echo "   ✓ Database backed up"
fi

echo ""
echo "2. Recreating database with new schema..."
rm -f evo2_portal.db
sqlite3 evo2_portal.db < schema.sql
echo "   ✓ Database recreated"

echo ""
echo "3. Populating tutorial prompts..."
source venv/bin/activate
python populate_prompts.py
echo "   ✓ Tutorials populated"

echo ""
echo "4. Restarting backend service..."
cd ..
./start_app.sh backend restart
echo "   ✓ Backend restarted"

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Tutorial examples are now available at:"
echo "  http://localhost/examples"
echo ""
echo "API documentation:"
echo "  http://localhost:5536/api/docs"
echo ""
