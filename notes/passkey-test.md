{
    "publicKey": {
        "challenge": {},
        "rp": {
            "name": "Passkey Test Server",
            "id": "vysogorets.org"
        },
        "user": {
            "id": {},
            "name": "ann",
            "displayName": "ann"
        },
        "pubKeyCredParams": [
            {
                "type": "public-key",
                "alg": -7
            }
        ],
        "timeout": 60000,
        "excludeCredentials": [],
        "attestation": "none",
        "authenticatorSelection": {
            "residentKey": "preferred",
            "requireResidentKey": false,
            "userVerification": "preferred"
        }
    }
}


{
    "id": "cFdgjZnU7gP4p97AqJiTaw",
    "rawId": {},
    "type": "public-key",
    "authenticatorAttachment": "platform",
    "response": {
        "clientDataJSON": {},
        "attestationObject": {}
    }
}

ClientDataJson
{
    "type": "webauthn.create",
    "challenge": "ao6Myyz-RbKtO81EI8nY1fMsxNXQ8KgZbjN6B3N4i8E",
    "origin": "https://vysogorets.org",
    "crossOrigin": false
}

attestationObject
{
    "fmt": "none",
    "attStmt": {},
    "authData": {
        "rpIdHash": "fee0df59db40dea704794553d597913d836ab5bb6818b81f139dc640ed783810",
        "flags": {
            "raw": 69,
            "userPresent": true,
            "userVerified": true,
            "backupEligible": false,
            "backupState": false,
            "attestedCredentialData": true,
            "extensionData": false
        },
        "signCount": 0,
        "aaguid": "00000000000000000000000000000000",
        "credentialId": "7057608d99d4ee03f8a7dec0a898936b",
        "credentialPublicKey": {
            "1": 2,
            "3": -7,
            "-1": 1,
            "-2": {
                "0": 99,
                "1": 0,
                "2": 69,
                "3": 80,
                "4": 200,
                "5": 22,
                "6": 33,
                "7": 246,
                "8": 202,
                "9": 198,
                "10": 248,
                "11": 227,
                "12": 62,
                "13": 59,
                "14": 162,
                "15": 207,
                "16": 193,
                "17": 241,
                "18": 93,
                "19": 161,
                "20": 149,
                "21": 253,
                "22": 153,
                "23": 1,
                "24": 24,
                "25": 237,
                "26": 47,
                "27": 134,
                "28": 61,
                "29": 178,
                "30": 34,
                "31": 45
            },
            "-3": {
                "0": 157,
                "1": 235,
                "2": 182,
                "3": 248,
                "4": 140,
                "5": 220,
                "6": 142,
                "7": 227,
                "8": 54,
                "9": 204,
                "10": 46,
                "11": 62,
                "12": 250,
                "13": 156,
                "14": 105,
                "15": 182,
                "16": 50,
                "17": 161,
                "18": 123,
                "19": 46,
                "20": 204,
                "21": 224,
                "22": 83,
                "23": 228,
                "24": 14,
                "25": 22,
                "26": 18,
                "27": 113,
                "28": 19,
                "29": 139,
                "30": 12,
                "31": 17
            }
        }
    }
}



```json
{
    "id": "2voiNkprQAVqgWhj86qS3Q",
    "rawId": "2voiNkprQAVqgWhj86qS3Q",
    "type": "public-key",
    "authenticatorAttachment": "platform",
    "clientExtensionResults": {
        "credProps": {
            "rk": true
        }
    },
    "response": {
        "clientDataJSON": "eyJ0eXBlIjoid2ViYXV0aG4uY3JlYXRlIiwiY2hhbGxlbmdlIjoiTndFMm1LRUFndlJHNHFTRnpiUnpXZFBtR1A1Ni10elNSSzJsemZ5by1NOD0iLCJvcmlnaW4iOiJodHRwOi8vbG9jYWxob3N0OjgwMDAiLCJjcm9zc09yaWdpbiI6ZmFsc2V9",
        "attestationObject": "o2NmbXRkbm9uZWdhdHRTdG10oGhhdXRoRGF0YViUSZYN5YgOjGh0NBcPZHZgW4_krrmihjLHmVzzuoMdl2NFAAAAAAAAAAAAAAAAAAAAAAAAAAAAENr6IjZKa0AFaoFoY_Oqkt2lAQIDJiABIVggi0NMYvUWEvuMT-yHEv48wdl2MN4yVDO_TSAfbQmAYXMiWCDdpxtcVzhG0MuDFGeo54TcB27RPEATJHH-xaZW1ctp1Q",
        "transports": [
            "internal"
        ],
        "publicKeyAlgorithm": -7
    }
}
```

client data json decooded
```json
{
    "type": "webauthn.create",
    "challenge": "NwE2mKEAgvRG4qSFzbRzWdPmGP56-tzSRK2lzfyo-M8=",
    "origin": "http://localhost:8000",
    "crossOrigin": false
}
```

attestation object decoded 
```json
{
    "fmt": "none",
    "attStmt": {},
    "authData": {
        "rpIdHash": "49960de5880e8c687434170f6476605b8fe4aeb9a28632c7995cf3ba831d9763",
        "flags": {
            "raw": 69,
            "userPresent": true,
            "userVerified": true,
            "backupEligible": false,
            "backupState": false,
            "attestedCredentialData": true,
            "extensionData": false
        },
        "signCount": 0,
        "aaguid": "00000000000000000000000000000000",
        "credentialId": "dafa22364a6b40056a816863f3aa92dd",
        "credentialPublicKey": {
            "1": 2,
            "3": -7,
            "-1": 1,
            "-2": {
                "0": 139,
                "1": 67,
                "2": 76,
                "3": 98,
                "4": 245,
                "5": 22,
                "6": 18,
                "7": 251,
                "8": 140,
                "9": 79,
                "10": 236,
                "11": 135,
                "12": 18,
                "13": 254,
                "14": 60,
                "15": 193,
                "16": 217,
                "17": 118,
                "18": 48,
                "19": 222,
                "20": 50,
                "21": 84,
                "22": 51,
                "23": 191,
                "24": 77,
                "25": 32,
                "26": 31,
                "27": 109,
                "28": 9,
                "29": 128,
                "30": 97,
                "31": 115
            },
            "-3": {
                "0": 221,
                "1": 167,
                "2": 27,
                "3": 92,
                "4": 87,
                "5": 56,
                "6": 70,
                "7": 208,
                "8": 203,
                "9": 131,
                "10": 20,
                "11": 103,
                "12": 168,
                "13": 231,
                "14": 132,
                "15": 220,
                "16": 7,
                "17": 110,
                "18": 209,
                "19": 60,
                "20": 64,
                "21": 19,
                "22": 36,
                "23": 113,
                "24": 254,
                "25": 197,
                "26": 166,
                "27": 86,
                "28": 213,
                "29": 203,
                "30": 105,
                "31": 213
            }
        }
    }
}
```

