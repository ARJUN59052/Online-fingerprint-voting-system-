// WebAuthn utilities for biometric authentication
// This provides fingerprint/face authentication where supported by the device

export async function isWebAuthnSupported(): Promise<boolean> {
  return !!(
    window.PublicKeyCredential &&
    typeof window.PublicKeyCredential === 'function'
  );
}

export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!(await isWebAuthnSupported())) return false;
  
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

// Generate a random challenge for WebAuthn operations
function generateChallenge(): Uint8Array {
  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  return challenge;
}

// Convert ArrayBuffer to Base64 URL safe string
function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// Convert Base64 URL safe string to ArrayBuffer
function base64UrlToBuffer(base64Url: string): ArrayBuffer {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export interface BiometricCredential {
  credentialId: string;
  publicKey: string;
}

export async function enrollBiometric(
  userId: string,
  userName: string,
  userDisplayName: string
): Promise<BiometricCredential | null> {
  if (!(await isPlatformAuthenticatorAvailable())) {
    throw new Error('Biometric authentication is not available on this device');
  }

  try {
    const challenge = generateChallenge();
    const userIdBuffer = new TextEncoder().encode(userId);
    
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: challenge.buffer as ArrayBuffer,
        rp: {
          name: 'SecureVote',
          id: window.location.hostname,
        },
        user: {
          id: userIdBuffer.buffer as ArrayBuffer,
          name: userName,
          displayName: userDisplayName,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },   // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    }) as PublicKeyCredential;

    if (!credential) return null;

    const response = credential.response as AuthenticatorAttestationResponse;
    
    return {
      credentialId: bufferToBase64Url(credential.rawId),
      publicKey: bufferToBase64Url(response.getPublicKey?.() || new ArrayBuffer(0)),
    };
  } catch (error) {
    console.error('Biometric enrollment failed:', error);
    throw error;
  }
}

export async function verifyBiometric(credentialId: string): Promise<boolean> {
  if (!(await isPlatformAuthenticatorAvailable())) {
    throw new Error('Biometric authentication is not available on this device');
  }

  try {
    const challenge = generateChallenge();
    
    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: challenge.buffer as ArrayBuffer,
        allowCredentials: [
          {
            id: base64UrlToBuffer(credentialId) as ArrayBuffer,
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    }) as PublicKeyCredential;

    return !!credential;
  } catch (error) {
    console.error('Biometric verification failed:', error);
    return false;
  }
}

// Generate a vote hash for integrity verification
export async function generateVoteHash(
  electionId: string,
  candidateId: string,
  voterId: string,
  timestamp: number
): Promise<string> {
  const data = `${electionId}:${candidateId}:${voterId}:${timestamp}`;
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  return bufferToBase64Url(hashBuffer);
}
