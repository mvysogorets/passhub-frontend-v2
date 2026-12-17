const PASSKEY_PAYLOAD_INDEX = 5;

function normalizeCredentialId(value) {
  return String(value || "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function encodePasskeyCleartext(displayFields, passkey) {

  try {
    /*    
        const result = [
          ...(displayFields || []).slice(0, PASSKEY_PAYLOAD_INDEX),
          JSON.stringify({ type: "passkey", passkey }),
        ];
    */
    const a = (displayFields || []).slice(0, PASSKEY_PAYLOAD_INDEX);
    const b = JSON.stringify({ type: "passkey", passkey });
    const result = [...a, b];
    // console.log(result)
    return result;

  } catch (e) {
    console.log('error 21 ', e);
    return "error 21";
  }

  /*
    return [
      ...(displayFields || []).slice(0, PASSKEY_PAYLOAD_INDEX),
      JSON.stringify({ type: "passkey", passkey }),
    ];
    */
}

function decodeEncryptedPasskey(item) {
  if (item?.version !== 6) return null;

  const payload = item.cleartext?.[PASSKEY_PAYLOAD_INDEX];
  if (payload) {
    try {
      const parsed = JSON.parse(payload);
      return parsed;
    } catch (_error) { }
  }

  return null;
}

/*

function hydratePasskeyItem(item) {
  const passkey = decodeEncryptedPasskey(item);
  if (!passkey) return item;

  item.type = "passkey";
  item.passkey = passkey;
  return item;
}
*/

function isDirectWritableSafe(safe) {
  return Boolean(
    safe?.bstringKey
    && !safe.group
    && (safe.user_role === "administrator" || safe.user_role === "editor")
  );
}

function hasExcludedPasskey(safes, rpId, excludeCredentials = []) {
  if (!Array.isArray(excludeCredentials)) {
    throw new TypeError("excludeCredentials must be an array");
  }

  const excludedIds = new Set(
    excludeCredentials
      .filter(descriptor => descriptor?.type === "public-key")
      .map(descriptor => normalizeCredentialId(descriptor.id))
      .filter(Boolean)
  );
  if (!excludedIds.size) return false;

  // read-only and shared safes count too: their passkeys can be used to sign in
  for (const safe of safes || []) {
    if (!safe.key) continue; // not confirmed

    for (const item of safe.rawItems || []) {
      const passkey = decodeEncryptedPasskey(item);
      if (!passkey) continue;
      // rpId may have been stored as a full URL (create without rp.id)
      let storedRpId = String(passkey.rpId || "");
      if (storedRpId.includes("://")) storedRpId = URL.parse(storedRpId)?.hostname;
      if (storedRpId !== rpId) continue;
      if (excludedIds.has(normalizeCredentialId(passkey.credentialId))) {
        return true;
      }
    }
  }

  return false;
}

export {
  encodePasskeyCleartext,
  decodeEncryptedPasskey,
  hasExcludedPasskey,
  //  hydratePasskeyItem,
  isDirectWritableSafe,
  normalizeCredentialId,
};
