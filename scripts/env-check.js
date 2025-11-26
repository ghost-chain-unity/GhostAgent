#!/usr/bin/env node

/**
 * Environment Variable Validation Script
 * Checks if required environment variables are set for each service
 * Usage: node scripts/env-check.js [service]
 * Services: api, studio, all (default)
 */

const fs = require('fs');
const path = require('path');

const service = process.argv[2] || 'all';

// Define required env vars for each service
const envRequirements = {
  api: [
    'DATABASE_URL',
    'PORT',
    'LOG_LEVEL',
    'JWT_SECRET',
  ],
  studio: [
    'NEXT_PUBLIC_AGENT_URL',
    'NEXTAUTH_SECRET',
    'NEXTAUTH_URL',
  ],
  sandbox: [
    'PORT',
    'NODE_ENV',
  ],
};

const servicePaths = {
  api: 'apps/api',
  studio: 'apps/studio',
  sandbox: 'services/sandbox',
};

function checkService(svc) {
  const envPath = path.join(servicePaths[svc], '.env.local');
  const examplePath = path.join(servicePaths[svc], '.env.example');

  if (!fs.existsSync(envPath)) {
    console.warn(`⚠️  Missing .env.local for ${svc} at ${envPath}`);
    console.log(`   Run: cp ${examplePath} ${envPath}`);
    return false;
  }

  const envContent = fs.readFileSync(envPath, 'utf-8');
  const required = envRequirements[svc] || [];
  const missing = [];

  required.forEach((varName) => {
    const regex = new RegExp(`^${varName}=`, 'm');
    if (!regex.test(envContent)) {
      missing.push(varName);
    }
  });

  if (missing.length > 0) {
    console.error(`❌ Missing required env vars in ${svc}:`);
    missing.forEach((v) => console.error(`   - ${v}`));
    return false;
  }

  console.log(`✅ ${svc} environment variables OK`);
  return true;
}

let allValid = true;

if (service === 'all') {
  Object.keys(envRequirements).forEach((svc) => {
    if (!checkService(svc)) allValid = false;
  });
} else if (envRequirements[service]) {
  if (!checkService(service)) allValid = false;
} else {
  console.error(`Unknown service: ${service}`);
  console.log(`Available services: ${Object.keys(envRequirements).join(', ')}`);
  process.exit(1);
}

if (!allValid) {
  process.exit(1);
}
