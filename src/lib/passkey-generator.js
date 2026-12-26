/**
 * passkey-generator.js
 * 
 * Client-side generation and management of Passkey for PassHub
 * 
 * @copyright 2026 WWPass
 * @license MIT
 */



'use strict';

// Supported COSE algorithm identifiers and their WebCrypto parameters
const ALGORITHMS = {
    [-7]: { // ES256
        generate: { name: "ECDSA", namedCurve: "P-256" },
        import: { name: "ECDSA", namedCurve: "P-256" },
        sign: { name: "ECDSA", hash: "SHA-256" }
    },
    [-257]: { // RS256
        generate: {
            name: "RSASSA-PKCS1-v1_5",
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: "SHA-256"
        },
        import: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        sign: { name: "RSASSA-PKCS1-v1_5" }
    }
};

/**
 * Pick the first supported algorithm; pubKeyCredParams is ordered by the site's preference
 * @param {Array<{type: string, alg: number}>} [pubKeyCredParams]
 * @returns {number} COSE algorithm identifier
 */
function selectAlgorithm(pubKeyCredParams) {
    // WebAuthn: an empty list means ES256 or RS256
    if (!pubKeyCredParams?.length) return -7;

    const match = Array.from(pubKeyCredParams).find(
        parameter => parameter.type === 'public-key' && Object.hasOwn(ALGORITHMS, parameter.alg)
    );
    if (!match) {
        throw new DOMException("No supported passkey algorithm", "NotSupportedError");
    }
    return Number(match.alg);
}

// The algorithm of a stored passkey follows from the key type of its public JWK
const algorithmOfJwk = jwk => jwk.kty === 'RSA' ? -257 : -7;

/**
 * Generate a new key pair for the passkey
 * @param {number} alg - COSE algorithm identifier
 * @returns {Promise<CryptoKeyPair>}
 */
async function generateKeyPair(alg) {
    return await window.crypto.subtle.generateKey(
        ALGORITHMS[alg].generate,
        true,  // extractable
        ["sign", "verify"]
    );
}

/**
 * Export a key to JWK format
 * @param {CryptoKey} key
 * @returns {Promise<Object>}
 */
async function exportKeyToJwk(key) {
    return await window.crypto.subtle.exportKey("jwk", key);
}

/**
 * Serialize a private key as unencrypted PKCS#8 (DER), Base64URL encoded
 * @param {CryptoKey} privateKey - extractable private key
 * @returns {Promise<string>}
 */
async function serializePrivateKey(privateKey) {
    return arrayBufferToBase64Url(await window.crypto.subtle.exportKey("pkcs8", privateKey));
}

/**
 * Restore a signing key from the Base64URL PKCS#8 string
 * @param {string} serializedPrivateKey
 * @param {number} alg - COSE algorithm identifier
 * @returns {Promise<CryptoKey>}
 */
async function deserializePrivateKey(serializedPrivateKey, alg) {
    return await window.crypto.subtle.importKey(
        "pkcs8",
        base64UrlToArrayBuffer(serializedPrivateKey),
        ALGORITHMS[alg].import,
        false,
        ["sign"]
    );
}

/**
 * Generate a random byte array
 * @param {number} length
 * @returns {Uint8Array}
 */
function generateRandomBytes(length) {
    return window.crypto.getRandomValues(new Uint8Array(length));
}

/*
function arrayBufferToBase64Url_X(buffer) {
    return arrayBufferToBase64Url(buffer)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}
*/
function arrayBufferToBase64Url(arrayBuffer) {

    const uint8Array = new Uint8Array(arrayBuffer);
    return uint8Array.toBase64({ alphabet: "base64url", omitPadding: true });



    /*    
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
*/
}

function base64UrlToArrayBuffer(base64string) {

    return Uint8Array.fromBase64(base64string, { alphabet: "base64url" }).buffer;
    /*
    
        // Restore padding.
        base64 = base64.replace(/-/g, '+').replace(/_/g, '/');
        while (base64.length % 4 !== 0) {
          base64 += '=';
        }
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    */
}

/*
 * WebAuthn PRF extension (https://w3c.github.io/webauthn/#prf-extension)
 *
 * Each passkey has its own random 32-byte secret, passkey.prfSecret (the CTAP2 hmac-secret "CredRandom").
 * PassHub acts as client and authenticator at once, so both steps are done here:
 *   client:        salt   = SHA-256("WebAuthn PRF" || 0x00 || input)
 *   authenticator: output = HMAC-SHA-256(prfSecret, salt)
 * PassHub always reports the user as verified, so a single secret is enough (no separate UV/non-UV secrets).
 * Inputs and outputs travel as base64url strings; the extension converts them to ArrayBuffers for the site.
 */
const PRF_SECRET_LENGTH = 32;
const PRF_SALT_PREFIX = new TextEncoder().encode("WebAuthn PRF\x00");

function generatePrfSecret() {
    return arrayBufferToBase64Url(generateRandomBytes(PRF_SECRET_LENGTH));
}

async function evaluatePrf(hmacKey, inputBase64Url) {
    const input = new Uint8Array(base64UrlToArrayBuffer(inputBase64Url));
    const salt = await crypto.subtle.digest("SHA-256", new Uint8Array([...PRF_SALT_PREFIX, ...input]));
    return arrayBufferToBase64Url(await crypto.subtle.sign("HMAC", hmacKey, salt));
}

/**
 * @param {string} prfSecret - base64url
 * @param {{first: string, second?: string}} values - base64url PRF inputs
 * @returns {Promise<{first: string, second?: string}>} base64url PRF outputs
 */
async function evaluatePrfValues(prfSecret, values) {
    const hmacKey = await crypto.subtle.importKey(
        "raw",
        base64UrlToArrayBuffer(prfSecret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const results = { first: await evaluatePrf(hmacKey, values.first) };
    if (values.second != null) {
        results.second = await evaluatePrf(hmacKey, values.second);
    }
    return results;
}

const isPrfValues = values => typeof values?.first === "string";

/**
 * Checks the prf input of a "passkey-get" request, as the WebAuthn client has to.
 * @param {Object} publicKey - serialized PublicKeyCredentialRequestOptions
 * @throws {DOMException} NotSupportedError or SyntaxError
 */
function validatePrfRequest(publicKey) {
    const evalByCredential = publicKey.extensions?.prf?.evalByCredential;
    if (!evalByCredential || Object.keys(evalByCredential).length === 0) return;

    const allowed = new Set((publicKey.allowCredentials || []).map(c => normalizeBase64Url(c.id)));
    if (allowed.size === 0) {
        throw new DOMException("prf.evalByCredential requires allowCredentials", "NotSupportedError");
    }
    for (const id of Object.keys(evalByCredential)) {
        if (!/^[A-Za-z0-9_-]+$/.test(id) || !allowed.has(id)) {
            throw new DOMException("prf.evalByCredential key is not in allowCredentials", "SyntaxError");
        }
    }
}

/**
 * The PRF inputs that apply to this credential, or null.
 * @param {Object} prfInput - extensions.prf of the request
 * @param {string} credentialId - base64url
 */
function selectPrfValues(prfInput, credentialId) {
    const byCredential = prfInput?.evalByCredential?.[normalizeBase64Url(credentialId)];
    if (isPrfValues(byCredential)) return byCredential;
    return isPrfValues(prfInput?.eval) ? prfInput.eval : null;
}

const isPrfRequested = publicKey => Boolean(publicKey?.extensions?.prf);

function normalizeBase64Url(base64) {
    return String(base64 || '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}


/**
 * Create a new Passkey
 * @param {Object} message - "passkey-create" request
 * @param {string} message.id - Message type, "passkey-create"
 * @param {string} message.requestId - Request UUID
//  * @param {string} message.url - URL of the requesting page
 * @param {Object} message.options
 * @param {string} message.origin - Origin of the requesting page
 * @param {Object} message.options.publicKey - PublicKeyCredentialCreationOptions, binary fields as Base64 strings
 * @param {string} message.options.publicKey.challenge - URL-safe alphabet, may be padded
 * @param {{id: string, name: string}} message.options.publicKey.rp
 * @param {{id: string, name: string, displayName: string}} message.options.publicKey.user - id is the user handle, may be padded
 * @param {Array<{type: string, alg: number}>} message.options.publicKey.pubKeyCredParams - e.g. -7 (ES256), -257 (RS256)
 * @param {Array<{type: string, id: string, transports?: string[]}>} message.options.publicKey.excludeCredentials
 * @param {Object} message.options.publicKey.authenticatorSelection - requireResidentKey, residentKey, userVerification
 * @param {string} message.options.publicKey.attestation - e.g. "none"
 * @param {number} message.options.publicKey.timeout - Milliseconds
 * @returns {Promise<Array>} [item for storage ({rpName, userDisplayName, url, passkey}), credential response for the site]
 */
async function createPasskey(message) {

    // console.log('createPasskey', message);

    const publicKey = message.options.publicKey;

    const userHandle = publicKey.user?.id; // ? arrayBufferToBase64Url(publicKey.user.id) : null;
    if (!userHandle) {
        throw new Error("Passkey user handle is required");
    }

    const rpId = publicKey.rp?.id || message.origin; // window.location.hostname;

    const rpName = publicKey.rp?.name || rpId;
    const userDisplayName = publicKey.user?.displayName || '';

    const alg = selectAlgorithm(publicKey.pubKeyCredParams);

    // todo, not used at  the moment

    const excludeCredentials = Array.from(publicKey.excludeCredentials || [], descriptor => ({
        type: descriptor.type,
        id: base64UrlToArrayBuffer(descriptor.id),
        transports: Array.from(descriptor.transports || [])
    }));

    // Generate a key pair
    const keyPair = await generateKeyPair(alg);

    // Public key as JWK, private key as plain PKCS#8 (the passkey item itself is encrypted by PassHub)
    const publicKeyJwk = await exportKeyToJwk(keyPair.publicKey);

    // Generate credential ID (16 bytes)
    const credentialId = generateRandomBytes(16);

    //    return 3;

    const serializedPrivateKey = await serializePrivateKey(keyPair.privateKey);

    // Form the passkey structure
    const passkeyData = {
        credentialId: arrayBufferToBase64Url(credentialId),
        privateKey: serializedPrivateKey,
        publicKey: JSON.stringify(publicKeyJwk),
        userHandle: userHandle,
        rpId: rpId,
        counter: 0,
        // every new passkey can serve the PRF extension, also when the site asks for it only later
        prfSecret: generatePrfSecret()
    };

    //    return 4;


    const passkeyCreateResponce = await createPasskeyCreateResponse(passkeyData, message);

    const origin = message?.origin;

    return [{
        rpName,
        userDisplayName,
        origin,
        passkey: passkeyData
    }, passkeyCreateResponce];
}


async function getAssertion(message, passkey) {
    const publicKey = message.options.publicKey;

    const challengeBase64url = normalizeBase64Url(publicKey.challenge);
    const challenge = base64UrlToArrayBuffer(challengeBase64url);
    const assertion = await usePasskey(passkey, challenge,
        {
            origin: message.origin,
            rpId: publicKey.rpId, // falls back to passkey.rpId
            userVerification: publicKey.userVerification,
        }
    );

    if (isPrfRequested(publicKey)) {
        if (!passkey.prfSecret) {
            throw new Error("Passkey has no PRF secret");
        }
        const values = selectPrfValues(publicKey.extensions.prf, passkey.credentialId);
        assertion.clientExtensionResults = {
            prf: values ? { results: await evaluatePrfValues(passkey.prfSecret, values) } : {}
        };
    }
    return assertion;
}


/**
 * Use an existing passkey for authentication
 * @param {Object} passkey - Passkey structure from PassHub; passkey.counter is the (already incremented and saved) sign counter to use
 * @param {ArrayBuffer} challenge - Challenge from the server
 * @param {options} object of type {origin: message.origin,  rpId: publicKey.rpId || rpId, userVerification: publicKey.userVerification,} 
 * 
 * @returns {Promise<Object>} Assertion to send to the server
 */
async function usePasskey(passkey, challenge, options = {}) {
    const publicKeyJwk = JSON.parse(passkey.publicKey);
    const alg = algorithmOfJwk(publicKeyJwk);
    const privateKey = await deserializePrivateKey(passkey.privateKey, alg);

    // rpId may have been stored as a full URL (create without rp.id); the hash must use the bare host
    let rpIdForHash = options.rpId || passkey.rpId;
    if (rpIdForHash.includes('://')) {
        rpIdForHash = new URL(rpIdForHash).hostname;
    }

    // Create authenticatorData
    const rpIdHash = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(rpIdForHash)
    );

    // Flags: User Present (0x01) + User Verified (0x04) = 0x05
    const flags = new Uint8Array([0x05]);

    // Counter (4 bytes, big-endian)
    const counter = new Uint8Array(4);
    new DataView(counter.buffer).setUint32(0, passkey.counter, false);

    // Assemble authenticatorData
    const authenticatorData = new Uint8Array([
        ...new Uint8Array(rpIdHash),
        ...flags,
        ...counter
    ]);

    // Create clientDataJSON

    //const normalizedChallenge = normalizeBase64Url(challenge);
    const clientData = {
        type: 'webauthn.get',
        challenge: arrayBufferToBase64Url(challenge).replace(/=+$/, ''), // unpadded base64url
        origin: options.origin || '', // window.location.origin, //????????
        crossOrigin: false
    };
    const clientDataJSON = new TextEncoder().encode(JSON.stringify(clientData));

    // Create data to sign
    const clientDataHash = await crypto.subtle.digest('SHA-256', clientDataJSON);
    const dataToSign = new Uint8Array([
        ...authenticatorData,
        ...new Uint8Array(clientDataHash)
    ]);

    // Sign
    const signature = await crypto.subtle.sign(
        ALGORITHMS[alg].sign,
        privateKey,
        dataToSign
    );
    const verificationKey = await crypto.subtle.importKey(
        'jwk',
        publicKeyJwk,
        ALGORITHMS[alg].import,
        false,
        ['verify']
    );
    const signatureSelfVerified = await crypto.subtle.verify(
        ALGORITHMS[alg].sign,
        verificationKey,
        signature,
        dataToSign
    );
    if (!signatureSelfVerified) {
        throw new Error('Passkey signature self-verification failed');
    }
    // WebAuthn wants ECDSA signatures DER encoded; RSA signatures are used as they are
    const encodedSignature = alg === -7 ? ecdsaSignatureToDer(signature) : signature;
    const userHandleLength = passkey.userHandle
        ? base64UrlToArrayBuffer(passkey.userHandle).byteLength
        : 0;


    return {
        credentialId: passkey.credentialId,
        authenticatorData: arrayBufferToBase64Url(authenticatorData),
        clientDataJSON: arrayBufferToBase64Url(clientDataJSON),
        signature: arrayBufferToBase64Url(encodedSignature),
        userHandle: passkey.userHandle
    };
}

function ecdsaSignatureToDer(signature) {
    const bytes = new Uint8Array(signature);
    if (bytes.length !== 64) return signature;

    const encodeInteger = value => {
        let offset = 0;
        while (offset < value.length - 1 && value[offset] === 0) offset++;
        const trimmed = value.slice(offset);
        return trimmed[0] & 0x80
            ? new Uint8Array([0, ...trimmed])
            : trimmed;
    };
    const r = encodeInteger(bytes.slice(0, 32));
    const s = encodeInteger(bytes.slice(32));

    return new Uint8Array([
        0x30, 4 + r.length + s.length,
        0x02, r.length, ...r,
        0x02, s.length, ...s
    ]).buffer;
}

async function createPasskeyCreateResponse(passkey, message) {
    // Create authenticatorData for attestation

    const options = message.options;
    // Counter (4 bytes, big-endian)
    const counter = new Uint8Array(4);

    // AAGUID (16 zeros for software authenticator)
    const aaguid = new Uint8Array(16);

    // Credential ID length (2 bytes)
    const credIdBytes = base64UrlToArrayBuffer(passkey.credentialId);
    const credIdLength = new Uint8Array(2);
    new DataView(credIdLength.buffer).setUint16(0, credIdBytes.byteLength, false);

    // Public key (COSE format)
    const publicKeyJwk = JSON.parse(passkey.publicKey);
    const coseKey = jwkToCose(publicKeyJwk);

    // Assemble attestedCredentialData
    const attestedCredentialData = new Uint8Array([
        ...aaguid,
        ...credIdLength,
        ...new Uint8Array(credIdBytes),
        ...coseKey
    ]);

    // convert rpId string to array and calc hash
    const rpIdHash = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(passkey.rpId)
    );

    // Flags: UserPresent (0x01) + UserVerified (0x04) + AttestedData (0x40) = 0x45
    const flags = new Uint8Array([0x45]);

    // Assemble the full authenticatorData
    const authenticatorData = new Uint8Array([
        ...new Uint8Array(rpIdHash),
        ...flags,
        ...counter,
        ...attestedCredentialData
    ]);
    // Create clientDataJSON

    const normalizedChallenge = normalizeBase64Url(options.publicKey.challenge); // till extension version 2.1.2
    const clientData = {
        type: 'webauthn.create',
        //        challenge: options.publicKey.challenge,
        challenge: normalizedChallenge,
        origin: message.origin,
        crossOrigin: false
    };
    const clientDataJSON = new TextEncoder().encode(JSON.stringify(clientData));

    const result = {
        id: passkey.credentialId,
        rawId: passkey.credentialId,
        response: {
            attestationObject: createAttestationObject(authenticatorData),
            clientDataJSON: arrayBufferToBase64Url(clientDataJSON)
        },
        type: 'public-key'
    };

    // PRF at registration: report support and, if the site already sent inputs, evaluate them
    if (isPrfRequested(options.publicKey)) {
        const prf = { enabled: true };
        const values = options.publicKey.extensions.prf.eval;
        if (isPrfValues(values)) {
            prf.results = await evaluatePrfValues(passkey.prfSecret, values);
        }
        result.clientExtensionResults = { prf };
    }
    return result;
}

/**
 * Convert JWK to COSE format for ES256 or RS256
 * COSE_Key format (RFC 8152, RFC 8230)
 * @param {Object} jwk
 * @returns {Uint8Array}
 */
function jwkToCose(jwk) {
    const alg = algorithmOfJwk(jwk);
    const coseKey = new Map();
    const bytes = value => new Uint8Array(base64UrlToArrayBuffer(value));

    // Key type: RSA (3) or EC2 (2)
    coseKey.set(1, alg === -257 ? 3 : 2);

    // Algorithm
    coseKey.set(3, alg);

    if (alg === -257) {
        coseKey.set(-1, bytes(jwk.n)); // modulus
        coseKey.set(-2, bytes(jwk.e)); // public exponent
    } else {
        coseKey.set(-1, 1); // curve: P-256
        coseKey.set(-2, bytes(jwk.x));
        coseKey.set(-3, bytes(jwk.y));
    }

    // Encode as CBOR
    return cborEncodeMap(coseKey);
}


/**
 * Simple CBOR encoding for Map
 * @param {Map} map
 * @returns {Uint8Array}
 */
function cborEncodeMap(map) {
    const items = [];

    // Major type 5 (map) + count
    items.push(0xa0 + map.size);

    for (const [key, value] of map.entries()) {
        // Encode key
        items.push(...cborEncodeValue(key));

        // Encode value
        items.push(...cborEncodeValue(value));
    }

    return new Uint8Array(items);
}

/**
 * CBOR initial byte(s): major type and argument (value or length) up to 65535
 * @param {number} majorType
 * @param {number} argument
 * @returns {Array<number>}
 */
function cborHead(majorType, argument) {
    const type = majorType << 5;
    if (argument < 24) return [type | argument];
    if (argument < 0x100) return [type | 24, argument];
    if (argument < 0x10000) return [type | 25, argument >> 8, argument & 0xff];
    throw new Error("CBOR value is too large");
}

/**
 * CBOR encode value
 * @param {*} value
 * @returns {Array<number>}
 */
function cborEncodeValue(value) {
    if (typeof value === 'number') {
        return value >= 0 ? cborHead(0, value) : cborHead(1, -1 - value);
    }
    if (value instanceof Uint8Array) {
        // Byte string
        return [...cborHead(2, value.length), ...value];
    }
    return [0xf6]; // null
}

/**
 * Create attestation object in CBOR format
 * @param {Uint8Array} authenticatorData
 * @returns {string}
 */
function createAttestationObject(authenticatorData) {
    // CBOR Map for attestation object
    const attestationMap = new Map();

    // fmt: "none" (for self-attestation)
    attestationMap.set('fmt', 'none');

    // attStmt: {} (empty map)
    attestationMap.set('attStmt', new Map());

    // authData: authenticatorData
    attestationMap.set('authData', authenticatorData);

    const cbor = cborEncodeAttestationObject(attestationMap);
    return arrayBufferToBase64Url(cbor.buffer);
}

/**
 * CBOR encode attestation object
 * @param {Map} map
 * @returns {Uint8Array}
 */
function cborEncodeAttestationObject(map) {
    const items = [];

    // Major type 5 (map) with 3 items
    items.push(0xa3);

    // "fmt": "none"
    items.push(0x63); // text string of length 3
    items.push(...Array.from(new TextEncoder().encode('fmt')));
    items.push(0x64); // text string of length 4
    items.push(...Array.from(new TextEncoder().encode('none')));

    // "attStmt": {}
    items.push(0x67); // text string of length 7
    items.push(...Array.from(new TextEncoder().encode('attStmt')));
    items.push(0xa0); // empty map

    // "authData": <bytes>
    items.push(0x68); // text string of length 8
    items.push(...Array.from(new TextEncoder().encode('authData')));

    const authData = map.get('authData');
    items.push(...cborEncodeValue(authData));

    return new Uint8Array(items);
}

export default { createPasskey, getAssertion, generatePrfSecret, isPrfRequested, validatePrfRequest };