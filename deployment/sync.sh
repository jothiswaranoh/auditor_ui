#!/bin/bash

# ==========================================
# AUDITHUB - APACHE SYNC & DEPLOYMENT
# ==========================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DIST_DIR="$PROJECT_DIR/frontend/dist"
SOURCE_CONF="$SCRIPT_DIR/audithub.conf"
APACHE_CONF="/etc/apache2/sites-available/audithub.conf"

echo "======================================"
echo "      AUDITHUB APACHE SYNC"
echo "======================================"

# Check root permissions
if [ "$EUID" -ne 0 ]; then
    echo "Please run using sudo:"
    echo "sudo ./deployment/sync.sh"
    exit 1
fi

# Check configuration file
if [ ! -f "$SOURCE_CONF" ]; then
    echo "ERROR: audithub.conf not found at $SOURCE_CONF!"
    exit 1
fi

# Warn if frontend build output is missing
if [ ! -d "$DIST_DIR" ]; then
    echo "WARNING: Build directory not found at $DIST_DIR"
    echo "Run 'cd $PROJECT_DIR/frontend && pnpm install && pnpm build' before serving."
fi

# Copy configuration with resolved DocumentRoot
echo "[1/5] Copying audithub.conf..."
sed -e "s|DocumentRoot .*|DocumentRoot $DIST_DIR|" \
    -e "s|<Directory .*>|<Directory $DIST_DIR>|" \
    "$SOURCE_CONF" > "$APACHE_CONF"

# Enable required Apache modules
echo "[2/5] Enabling Apache modules..."
a2enmod rewrite
a2enmod deflate
a2enmod expires

# Enable website
echo "[3/5] Enabling AuditHub site..."
a2ensite audithub.conf

# Validate Apache configuration
echo "[4/5] Testing Apache configuration..."
apache2ctl configtest

# Restart Apache service
echo "[5/5] Restarting Apache service..."
service apache2 restart

echo "======================================"
echo "      DEPLOYMENT SUCCESSFUL!"
echo "======================================"
echo "Website:      https://audithub.selfmade.buzz"
echo "DocumentRoot: $DIST_DIR"
echo "Config:       $APACHE_CONF"
echo "======================================"

