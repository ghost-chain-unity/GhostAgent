import jwt from 'jsonwebtoken';
import axios from 'axios';
import fs from 'fs';

export function createJWTFromKey(appId, privateKeyPem){
  const now = Math.floor(Date.now()/1000);
  const payload = { iat: now - 60, exp: now + (10*60), iss: appId };
  return jwt.sign(payload, privateKeyPem, { algorithm: 'RS256' });
}

export async function getInstallationToken(appId, privateKeyPem, installationId){
  const jwtToken = createJWTFromKey(appId, privateKeyPem);
  const url = `https://api.github.com/app/installations/${installationId}/access_tokens`;
  const res = await axios.post(url, {}, { headers: { Authorization: `Bearer ${jwtToken}`, Accept: 'application/vnd.github+json' } });
  return res.data.token;
}
