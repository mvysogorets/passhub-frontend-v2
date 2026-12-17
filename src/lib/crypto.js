import * as WWPass from 'wwpass-frontend';
import { lastModified, serverLog } from './utils';
import forge from 'node-forge';


let WebCryptoPrivateKey = null;
let ForgePrivateKey = null;
let publicKeyPem = null;

const ab2str = buf => String.fromCharCode.apply(null, new Uint16Array(buf));
const uint82str = buf => String.fromCharCode.apply(null, new Uint8Array(buf));

const str2uint8 = (str) => {
  const bytes = new Uint8Array(str.length);
  for (let i = 0, strLen = str.length; i < strLen; i += 1) {
    bytes[i] = str.charCodeAt(i);
  }
  return bytes.buffer;
};

const fromHexString = (hexString) =>
  Uint8Array.from(hexString.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)));

const b64ToAb = (base64) => {
  const s = atob(base64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) {
    bytes[i] = s.charCodeAt(i);
  }
  return bytes.buffer;
};

const getSubtle = () => {
  const crypto = window.crypto || window.msCrypto;
  return crypto ? (crypto.webkitSubtle || crypto.subtle) : null;
};

const isIOS10 = () => navigator.userAgent.match('Version/10') && navigator.userAgent.match(/iPhone|iPod|iPad/i);

const pem2CryptoKey = (pem) => {
  const eol = pem.indexOf('\n');
  const pem1 = pem.slice(eol + 1, -2);
  const eof = pem1.lastIndexOf('\n');
  const pem2 = pem1.slice(0, eof);
  const pemBinary = atob(pem2);
  const pemAb = str2uint8(pemBinary);
  return getSubtle().importKey(
    'pkcs8',
    pemAb,
    {
      name: 'RSA-OAEP',
      hash: { name: 'SHA-1' },
    },
    false,
    ['decrypt'],
  )
    .then((key) => {
      // console.log('exiting pem2cryptokey');
      WebCryptoPrivateKey = key;
      return key;
    });
};

//---  create user
const str2ab = (str) => {
  const buf = new ArrayBuffer(str.length * 2); // 2 bytes for each char
  const bufView = new Uint16Array(buf);
  for (let i = 0, strLen = str.length; i < strLen; i += 1) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
};

const abToB64 = data => btoa(String.fromCharCode.apply(null, new Uint8Array(data)));

const encryptPrivateKey = (cPrivateKey, ticket) => {
  WebCryptoPrivateKey = cPrivateKey;
  return WWPass.cryptoPromise.getWWPassCrypto(ticket, 'AES-CBC')
    .then((thePromise) => {
      const iv = new Uint8Array([176, 178, 97, 142, 156, 31, 45, 30, 81, 210, 85, 14, 202, 203, 86, 240]);
      return getSubtle().encrypt(
        {
          name: 'AES-CBC',
          iv,
        },
        thePromise.clientKey,
        str2ab(cPrivateKey)
      ).then(abToB64);
    });
}
//end create user

// bind another WWPass key: the private key is encrypted with the client key of
// the current WWPass key, re-encrypt it with the client key of the new one
const reEncryptPrivateKey = (ePrivateKey, currentTicket, newTicket) => {
  const iv = new Uint8Array([176, 178, 97, 142, 156, 31, 45, 30, 81, 210, 85, 14, 202, 203, 86, 240]);
  return WWPass.cryptoPromise.getWWPassCrypto(currentTicket, 'AES-CBC')
    .then((currentCrypto) => getSubtle().decrypt(
      {
        name: 'AES-CBC',
        iv,
      },
      currentCrypto.clientKey,
      b64ToAb(ePrivateKey)
    ))
    .then((pemAb) => WWPass.cryptoPromise.getWWPassCrypto(newTicket, 'AES-CBC')
      .then((newCrypto) => getSubtle().encrypt(
        {
          name: 'AES-CBC',
          iv,
        },
        newCrypto.clientKey,
        pemAb
      )))
    .then(abToB64);
}


function getPrivateKey(data) {
  publicKeyPem = data.publicKeyPem;
  return WWPass.cryptoPromise
    .getWWPassCrypto(data.ticket, "AES-CBC")
    .then((thePromise) => {
      // console.log('after getWWPassCrypto');
      const iv = new Uint8Array([176, 178, 97, 142, 156, 31, 45, 30, 81, 210, 85, 14, 202, 203, 86, 240]);
      return getSubtle().decrypt(
        {
          name: 'AES-CBC',
          iv,
        },
        thePromise.clientKey,
        b64ToAb(data.ePrivateKey)
      ).then((ab) => {
        const pem = ab2str(ab);
        // console.log(pem)
        return pem2CryptoKey(pem).catch(() => { // try old keys, generated in forge
          serverLog('forge privateKey');
          ForgePrivateKey = forge.pki.privateKeyFromPem(pem);
          return ForgePrivateKey;
        });

      });
    });
}




function getPrivateKeyOld(ePrivateKey, ticket) {

  return WWPass.cryptoPromise.getWWPassCrypto(ticket, 'AES-CBC')
    .then((thePromise) => {
      // console.log('after getWWPassCrypto');
      const iv = new Uint8Array([176, 178, 97, 142, 156, 31, 45, 30, 81, 210, 85, 14, 202, 203, 86, 240]);
      return getSubtle().decrypt(
        {
          name: 'AES-CBC',
          iv,
        },
        thePromise.clientKey,
        b64ToAb(ePrivateKey)
      ).then(ab2str)
        .then((pem) => {
          if (isIOS10() /* || navigator.userAgent.match(/edge/i) */) {
            ForgePrivateKey = forge.pki.privateKeyFromPem(pem);
            return ForgePrivateKey;
          }
          // return pem2CryptoKey(pem);
          return pem2CryptoKey(pem).catch(() => { // try old keys, generated in forge
            serverLog('forge privateKey');
            ForgePrivateKey = forge.pki.privateKeyFromPem(pem);
            return ForgePrivateKey;
          });
        })
        .catch((error) => {
          // TODO: pop it up
          console.log('error88:')
          console.log(error);
        });
    });
}

const forgeDecryptAesKey = async (eKeyH) => {
  const eKey = forge.util.hexToBytes(eKeyH);
  return ForgePrivateKey.decrypt(eKey, 'RSA-OAEP');
};


const decryptAesKey = (eKey) => {
  if (ForgePrivateKey) {
    return forgeDecryptAesKey(eKey);
  }

  let u8Key = fromHexString(eKey);

  return getSubtle().decrypt(
    {
      name: 'RSA-OAEP',
      hash: { name: 'SHA-1' }, // Edge!
    },
    WebCryptoPrivateKey,
    u8Key
  ).then(abKey => uint82str(new Uint8Array(abKey))).catch((err) => console.log(err));
};

const encryptAesKey = (publicKey_Pem, pAesKey) => {
  const publicKey = forge.pki.publicKeyFromPem(publicKey_Pem);
  const encryptedAesKey = publicKey.encrypt(pAesKey, 'RSA-OAEP');
  const hexEncryptedAesKey = forge.util.bytesToHex(encryptedAesKey);
  return hexEncryptedAesKey;
}

function encryptSafeName(newName, aesKey) {
  const iv = forge.random.getBytesSync(12);
  const cipher = forge.cipher.createCipher('AES-GCM', aesKey);
  cipher.start({ iv });
  cipher.update(forge.util.createBuffer(newName, 'utf8')); // already joined by encode_item (
  const result = cipher.finish(); // check 'result' for true/false
  const eName = {
    iv: btoa(iv),
    data: btoa(cipher.output.data),
    tag: btoa(cipher.mode.tag.data),
  };
  // console.log(eName);
  return eName;
}


function createGroup(name) {
  const aesKey = forge.random.getBytesSync(32);
  const eName = encryptSafeName(name, aesKey);
  const hexEncryptedAesKey = encryptAesKey(publicKeyPem, aesKey);
  return { eName, aes_key: hexEncryptedAesKey, version: 3 };
};

function encryptGroupName(name, key) {  // rename group
  const eName = encryptSafeName(name, key);
  //  const hexEncryptedAesKey = encryptAesKey(publicKeyPem, aesKey);
  return eName;
};

function createSafe(name) {
  const aesKey = forge.random.getBytesSync(32);
  const eName = encryptSafeName(name, aesKey);
  /*
      const iv = forge.random.getBytesSync(12);
      const cipher = forge.cipher.createCipher('AES-GCM', aesKey);
      cipher.start({ iv });
      cipher.update(forge.util.createBuffer(name, 'utf8')); // already joined by encode_item (
      const result = cipher.finish(); // check 'result' for true/false
      const eName = {
        iv: btoa(iv),
        data: btoa(cipher.output.data),
        tag: btoa(cipher.mode.tag.data),
      };
      console.log(eName);
      */
  const hexEncryptedAesKey = encryptAesKey(publicKeyPem, aesKey);
  return { /*name, */ eName, aes_key: hexEncryptedAesKey, version: 3 };
};

function createSafeFromFolder(folder, needBinaryKey = false) {
  const aesKey = forge.random.getBytesSync(32);
  const hexEncryptedAesKey = encryptAesKey(publicKeyPem, aesKey);
  const result = {};
  result.key = hexEncryptedAesKey;
  //     result.name = folder.name;
  result.eName = encryptSafeName(folder.name, aesKey);
  result.version = 3;
  result.items = [];
  for (let e = 0; e < folder.items.length; e++) {
    result.items.push(encryptItem(folder.items[e].cleartext, aesKey, folder.items[e].options));
  }
  result.folders = [];
  if ('folders' in folder) {
    for (let f = 0; f < folder.folders.length; f++) {
      result.folders.push(encryptFolder(folder.folders[f], aesKey));
    }
  }
  if (!needBinaryKey) {
    return result;
  }
  return { safe: result, binaryKey: aesKey }
}

function convertFolderToSafe(folder, needBinaryKey = false) {
  const aesKey = forge.random.getBytesSync(32);
  const hexEncryptedAesKey = encryptAesKey(publicKeyPem, aesKey);
  const result = {};
  result.key = hexEncryptedAesKey;
  //     result.name = folder.name;
  result.eName = encryptSafeName(folder.name, aesKey);
  result.version = 3;
  result.items = [];
  for (let e = 0; e < folder.items.length; e++) {
    result.items.push(encryptItem(folder.items[e].cleartext, aesKey, folder.items[e].options));
  }
  result.folders = [];
  if ('folders' in folder) {
    for (let f = 0; f < folder.folders.length; f++) {
      result.folders.push(encryptFolder(folder.folders[f], aesKey));
    }
  }
  if (!needBinaryKey) {
    return result;
  }
  return { safe: result, binaryKey: aesKey }
}

function decryptSafeName(safe, aesKey) {
  if (("version" in safe) && (safe.version == 3)) {   //
    const decipher = forge.cipher.createDecipher('AES-GCM', aesKey);
    decipher.start({ iv: atob(safe.eName.iv), tag: atob(safe.eName.tag) });
    decipher.update(forge.util.createBuffer(atob(safe.eName.data)));
    const pass = decipher.finish();
    // let n = { name: pass ? decipher.output.toString('utf8').split('\0')[0] : ["<safe>"], decryptionError: !pass };
    return { name: pass ? decipher.output.toString('utf8').split('\0')[0] : "<safe>", decryptionError: !pass };
    // return decipher.output.toString('utf8').split('\0')[0];
  } else {
    return { name: safe.name };
  }
}

function decodeFolder(item, aesKey) {
  const decipher = forge.cipher.createDecipher('AES-GCM', aesKey);
  decipher.start({ iv: atob(item.iv), tag: atob(item.tag) });
  decipher.update(forge.util.createBuffer(atob(item.data)));
  const pass = decipher.finish();
  if (!pass) {
    // console.log({ pass });
  }
  //   return { decipher.output.toString('utf8').split('\0'), pass };
  return { cleartext: pass ? decipher.output.toString('utf8').split('\0') : ["<folder>"], decryptionError: !pass };

}


function encryptFolder(folder, aes_key) {
  const result = { items: [], folders: [] };
  if (folder.hasOwnProperty('name')) { // new, imported
    result.name = encryptFolderName(folder.name, aes_key);
  }
  if (folder.hasOwnProperty('_id')) { // merged, restore
    result._id = folder._id;
  }
  for (const item of folder.items) {
    let options = {}

    if (!("options" in item)) {  // who did it?
      if (item.note) {
        options["note"] = item.note;
      } else if (item.version === 5) {
        options["version"] = item.version;
      }
    } else {
      options = item.options;
    }

    if ("file" in item) { // only possible when moving Folder
      let newFileKey = moveFileKey(item, folder.safe.bstringKey, aes_key);
      const eItem = JSON.parse(encryptItem(item.cleartext, aes_key, {}));
      eItem.file = Object.assign({}, { ...item.file });
      eItem.file.key = btoa(newFileKey);
      result.items.push(JSON.stringify(eItem));
    } else {
      result.items.push(encryptItem(item.cleartext, aes_key, options));
    }
  }
  for (let f = 0; f < folder.folders.length; f++) {
    result.folders.push(encryptFolder(folder.folders[f], aes_key));
  }
  return result;
}

function decodeItemGCM(item, aesKey) {
  const decipher = forge.cipher.createDecipher('AES-GCM', aesKey);
  decipher.start({ iv: atob(item.iv), tag: atob(item.tag) });
  decipher.update(forge.util.createBuffer(atob(item.data)));
  const pass = decipher.finish();
  if (!pass) {
    //    console.log('pass', pass);
    return { cleartext: ["<error>", "", "", "", ""], error: !pass };
  }
  return { cleartext: decipher.output.toString('utf8').split('\0'), error: !pass };
}


// in-place adds cleartext to the item
function decodeItem(item, aesKey) {

  if (item.history) {
    if (item.history.length > 0) {
      for (const i of item.history) {
        //        i.cleartext = decodeItem(i, aesKey);
        decodeItem(i, aesKey);

      }
      //history.unshift(props.args.item);
    }
  }


  if ((item.version === 3) || (item.version === 4) || (item.version === 5) || (item.version === 6)) {
    const { cleartext, error } = decodeItemGCM(item, aesKey);
    item.cleartext = cleartext;
    if (error) {
      item.decryptionError = error;
      item.version = -2;
    }
    return;
    //    return decodeItemGCM(item, aesKey);
  }

  const decipher = forge.cipher.createDecipher('AES-ECB', aesKey);
  decipher.start({ iv: forge.random.getBytesSync(16) });

  if (item.version === 1) {
    const encryptedData = forge.util.hexToBytes(item.creds);
    decipher.update(forge.util.createBuffer(encryptedData));
    const result = decipher.finish(); // check 'result' for true/false
    const creds = decipher.output.toString('utf8').split('\0');
    item.cleartext = [item.title, creds[0], creds[1], item.url, item.notes];
    return;
  }
  if (item.version === 2) {
    const encryptedData = forge.util.hexToBytes(item.data);
    decipher.update(forge.util.createBuffer(encryptedData));
    const result = decipher.finish(); // check 'result' for true/false
    let cleartext = decipher.output.toString('utf8').split('\0');
    item.cleartext = cleartext;
    return;
  }
  item.version = -1;
  item.cleartext = ["Incompatible Item format"];
  //alert(`Error 450: cannot decode data version ${item.version}`); //  ??
  return;
}


function encryptFolderName(cleartextName, aesKey) {

  const iv = forge.random.getBytesSync(16);
  const cipher = forge.cipher.createCipher('AES-GCM', aesKey);
  cipher.start({ iv });
  cipher.update(forge.util.createBuffer(cleartextName, 'utf8')); // already joined by encode_item (
  const result = cipher.finish(); // check 'result' for true/false
  return JSON.stringify({
    iv: btoa(iv),
    data: btoa(cipher.output.data),
    tag: btoa(cipher.mode.tag.data),
    version: 3,
  });
}

function encryptClearText(cleartext, aesKey) {
  const cleartextData = cleartext.join('\0');
  const cipher = forge.cipher.createCipher('AES-GCM', aesKey);
  const iv = forge.random.getBytesSync(16);
  cipher.start({ iv });
  cipher.update(forge.util.createBuffer(cleartextData, 'utf8')); // already joined by encode_item (
  const result = cipher.finish(); // check 'result' for true/false

  const obj = {
    iv: btoa(iv),
    data: btoa(cipher.output.data),
    tag: btoa(cipher.mode.tag.data),
    version: 3,
  };

  return obj;

}

function encryptItemGCM(cleartext, aesKey, options, history) {

  const obj = encryptClearText(cleartext, aesKey);

  if ((typeof (options) == "object") && ("version" in options)) {
    obj.version = options.version;
  } else if (cleartext.length === 6) {
    obj.version = 4;
  }

  const history_out = [];
  if (history) {
    for (const historyItem of history) {

      // we decode history ad hoc: first, when in Item Modal; dialog, second, when drag&drop item to another
      // but.. we need source safe key
      // we could do it during decoding the user data, but the structure of the code is not suitable there.. 
      if (!historyItem.cleartext) {

      }

      const obj = encryptClearText(historyItem.cleartext, aesKey);
      if (historyItem.lastModified) {
        obj["lastModified"] = historyItem.lastModified;
      }
      if ("version" in historyItem) {
        obj.version = historyItem.version;
      } else if (historyItem.cleartext.length === 6) {
        obj.version = 4;
      }
      history_out.push(obj)
    }

  }
  if (history_out.length > 0) {
    obj["history"] = history_out;
  }


  if (typeof options !== 'undefined') {
    // Object.assign "polifill"
    for (let prop1 in options) {
      obj[prop1] = options[prop1];
    }
  }

  return JSON.stringify(obj);
}


function encryptItemGCMX(cleartextItem, aesKey, options, history) {
  const cleartextData = cleartextItem.join('\0');
  const cipher = forge.cipher.createCipher('AES-GCM', aesKey);
  const iv = forge.random.getBytesSync(16);
  cipher.start({ iv });
  cipher.update(forge.util.createBuffer(cleartextData, 'utf8')); // already joined by encode_item (
  const result = cipher.finish(); // check 'result' for true/false

  const obj = {
    iv: btoa(iv),
    data: btoa(cipher.output.data),
    tag: btoa(cipher.mode.tag.data),
    version: 3,
  };

  if ((typeof (options) == "object") && ("version" in options)) {
    obj.version = options.version;
  } else if (cleartextItem.length === 6) {
    obj.version = 4;
  }

  if (typeof options !== 'undefined') {
    // Object.assign "polifill"
    for (let prop1 in options) {
      obj[prop1] = options[prop1];
    }
  }
  return JSON.stringify(obj);
}


function encryptItem(item, aesKey, options, history) {
  return encryptItemGCM(item, aesKey, options, history);
}

function encryptFile(pFileContent, aesKey) {
  const fileArray = new Uint8Array(pFileContent);
  const fileAesKey = forge.random.getBytesSync(32);
  const fileCipher = forge.cipher.createCipher("AES-GCM", fileAesKey);
  const fileIV = forge.random.getBytesSync(12);
  fileCipher.start({ iv: fileIV });
  fileCipher.update(forge.util.createBuffer(fileArray));
  fileCipher.finish();
  const keyCipher = forge.cipher.createCipher(
    "AES-ECB",
    aesKey
  );
  const keyIV = forge.random.getBytesSync(16);
  keyCipher.start({ iv: keyIV });
  keyCipher.update(forge.util.createBuffer(fileAesKey));
  keyCipher.finish();
  return {
    fileInfo: JSON.stringify({
      version: 3,
      key: btoa(keyCipher.output.data),
      iv: btoa(fileIV),
      // data: btoa(fileCipher.output.data),
      tag: btoa(fileCipher.mode.tag.data),
    }),
    cFileContent: fileCipher.output.data
  }
}

const decryptFile = (fileObj, aesKey) => {
  const { cleartext } = decodeItemGCM(fileObj.filename, aesKey);
  const filename = cleartext[0];
  const keyDecipher = forge.cipher.createDecipher('AES-ECB', aesKey);
  keyDecipher.start({ iv: atob(fileObj.file.iv) });
  keyDecipher.update(forge.util.createBuffer(atob(fileObj.file.key)));
  keyDecipher.finish();
  const fileAesKey = keyDecipher.output.data;
  const decipher = forge.cipher.createDecipher('AES-GCM', fileAesKey);
  decipher.start({ iv: atob(fileObj.file.iv), tag: atob(fileObj.file.tag) });
  decipher.update(forge.util.createBuffer(atob(fileObj.file.data)));
  const pass = decipher.finish(); // got false actully, still decrypted ok????

  const { length } = decipher.output.data;
  const buf = new ArrayBuffer(length);
  const arr = new Uint8Array(buf);
  let i = -1;
  while (++i < length) {
    arr[i] = decipher.output.data.charCodeAt(i);
  }
  return { filename, buf, pass };
};

function moveFile1(item, srcSafe, dstSafe) {

  const keyDecipher = forge.cipher.createDecipher('AES-ECB', srcSafe.bstringKey);
  keyDecipher.start({ iv: atob(item.file.iv) }); // any iv goes: AES-ECB
  keyDecipher.update(forge.util.createBuffer(atob(item.file.key)));
  keyDecipher.finish();
  const fileAesKey = keyDecipher.output.data;

  const keyCipher = forge.cipher.createCipher('AES-ECB', dstSafe.bstringKey);
  const keyIV = forge.random.getBytesSync(16);
  keyCipher.start({ iv: keyIV });
  keyCipher.update(forge.util.createBuffer(fileAesKey));
  keyCipher.finish();

  const pItem = decodeItemGCM(item, srcSafe.bstringKey);
  const eItem = JSON.parse(encryptItem(pItem, dstSafe.bstringKey));

  eItem.file = Object.assign({}, { ...item.file });
  eItem.file.key = btoa(keyCipher.output.data);
  return eItem;
}


function moveFileKey(item, srcBinaryKey, dstBinaryKey) {
  const keyDecipher = forge.cipher.createDecipher('AES-ECB', srcBinaryKey);
  keyDecipher.start({ iv: atob(item.file.iv) }); // any iv goes: AES-ECB
  keyDecipher.update(forge.util.createBuffer(atob(item.file.key)));
  keyDecipher.finish();
  const fileAesKey = keyDecipher.output.data;

  const keyCipher = forge.cipher.createCipher('AES-ECB', dstBinaryKey);
  const keyIV = forge.random.getBytesSync(16);
  keyCipher.start({ iv: keyIV });
  keyCipher.update(forge.util.createBuffer(fileAesKey));
  keyCipher.finish();
  return keyCipher.output.data;

}

function moveFile(item, srcBinaryKey, dstBinaryKey) {
  let newFileKey = moveFileKey(item, srcBinaryKey, dstBinaryKey);
  /*    
      const keyDecipher = forge.cipher.createDecipher('AES-ECB', srcBinaryKey);
      keyDecipher.start({ iv: atob(item.file.iv) }); // any iv goes: AES-ECB
      keyDecipher.update(forge.util.createBuffer(atob(item.file.key)));
      keyDecipher.finish();
      const fileAesKey = keyDecipher.output.data;
    
      const keyCipher = forge.cipher.createCipher('AES-ECB', dstBinaryKey);
      const keyIV = forge.random.getBytesSync(16);
      keyCipher.start({ iv: keyIV });
      keyCipher.update(forge.util.createBuffer(fileAesKey));
      keyCipher.finish();
  */
  const pItem = decodeItemGCM(item, srcBinaryKey);
  const eItem = JSON.parse(encryptItem(pItem.cleartext, dstBinaryKey, {}));

  eItem.file = Object.assign({}, { ...item.file });
  eItem.file.key = btoa(newFileKey);
  return JSON.stringify(eItem);
}

function encryptSafeKey(safeKey, keyEncriptingKey) {  // for Group
  const cleartextData = safeKey;
  const cipher = forge.cipher.createCipher('AES-GCM', keyEncriptingKey);
  const iv = forge.random.getBytesSync(16);
  cipher.start({ iv });
  cipher.update(forge.util.createBuffer(cleartextData)); // already joined by encode_item (
  const result = cipher.finish(); // check 'result' for true/false

  const obj = {
    iv: btoa(iv),
    data: btoa(cipher.output.data),
    tag: btoa(cipher.mode.tag.data),
  };
  return obj;
}

function decryptSafeKey(encryptedSafeKey, keyEncriptingKey) {  // for Group
  const decipher = forge.cipher.createDecipher('AES-GCM', keyEncriptingKey);
  decipher.start({ iv: atob(encryptedSafeKey.iv), tag: atob(encryptedSafeKey.tag) });
  decipher.update(forge.util.createBuffer(atob(encryptedSafeKey.data)));
  const pass = decipher.finish();
  return decipher.output.data;
}

function setPublicKey(aKey) {
  publicKeyPem = aKey;
}


export {
  encryptPrivateKey, // create user
  setPublicKey,  // crteate user
  reEncryptPrivateKey, // bind another WWPass key
  getPrivateKey,
  decryptAesKey,
  encryptAesKey,
  decodeItem,
  decodeFolder,
  decryptSafeName,
  encryptSafeName,
  createGroup,
  encryptGroupName,
  createSafe,
  createSafeFromFolder,
  convertFolderToSafe,
  encryptFolderName,
  encryptFolder,
  encryptItem,
  encryptFile,
  decryptFile,
  str2uint8,
  moveFile,
  encryptSafeKey, // for groups
  decryptSafeKey,
  b64ToAb
};
