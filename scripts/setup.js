#!/usr/bin/env node

/**
 * First-time Setup Script for Ghost Agent
 * Sets up environment variables and dependencies
 * Usage: pnpm setup
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const servicePaths = {
  api: 'apps/api',
  studio: 'apps/studio',
  sandbox: 'services/sandbox',
};

console.log('🚀 Ghost Agent - First-time Setup\n');

// Step 1: Create .env.local files from .env.example
console.log('📝 Creating .env.local files...');
Object.entries(servicePaths).forEach(([svc, dir]) => {
  const envPath = path.join(dir, '.env.local');
  const examplePath = path.join(dir, '.env.example');

  if (!fs.existsSync(envPath)) {
    if (fs.existsSync(examplePath)) {
      fs.copyFileSync(examplePath, envPath);
      console.log(`   ✅ Created ${envPath}`);
    } else {
      console.warn(`   ⚠️  ${examplePath} not found`);
    }
  } else {
    console.log(`   ℹ️  ${envPath} already exists`);
  }
});

// Step 2: Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  execSync('pnpm install', { stdio: 'inherit' });
  console.log('   ✅ Dependencies installed');
} catch (error) {
  console.error('   ❌ Failed to install dependencies');
  process.exit(1);
}

// Step 3: Generate NEXTAUTH_SECRET for studio
console.log('\n🔐 Generating secrets...');
try {
  const secret = execSync('openssl rand -base64 32').toString().trim();
  const studioEnvPath = path.join(servicePaths.studio, '.env.local');
  let studioEnv = fs.readFileSync(studioEnvPath, 'utf-8');
  studioEnv = studioEnv.replace(
    /NEXTAUTH_SECRET=.*/,
    `NEXTAUTH_SECRET=${secret}`
  );
  fs.writeFileSync(studioEnvPath, studioEnv);
  console.log('   ✅ Generated NEXTAUTH_SECRET');
} catch (error) {
  console.warn('   ⚠️  Could not generate NEXTAUTH_SECRET (openssl required)');
}

console.log('\n✨ Setup complete!\n');
console.log('📋 Next steps:');
console.log('   1. Update .env.local files with your credentials:');
Object.entries(servicePaths).forEach(([svc]) => {
  console.log(`      - ${servicePaths[svc]}/.env.local`);
});
console.log('\n   2. Start development servers:');
console.log('      pnpm dev:all     # All services');
console.log('      pnpm dev:studio  # Frontend only');
console.log('      pnpm dev:api     # Backend only');
console.log('\n   3. View documentation:');
console.log('      - CONTRIBUTING.md');
console.log('      - SECURITY.md');
console.log('      - docs/adr/ (Architecture Decision Records)\n');
