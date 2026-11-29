import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

function toBase64Url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(str) {
  const padded = String(str).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Buffer.from(padded, "base64");
}

function createVapidJwkFromRaw(publicRaw, privateRaw) {
  // Uncompressed P-256 point: 0x04 || X (32 bytes) || Y (32 bytes)
  const x = publicRaw.subarray(1, 33);
  const y = publicRaw.subarray(33, 65);
  return crypto.createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      x: toBase64Url(x),
      y: toBase64Url(y),
      d: toBase64Url(privateRaw),
    },
    format: "jwk",
  });
}

/**
 * Loads VAPID keys from environment variables or persists a generated dev keypair
 * in server/data/vapid.json. Private keys stay strictly on the server.
 */
export function getVapidKeys(projectRoot) {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:admin@mysocialspark.com";

  if (envPublic && envPrivate) {
    return {
      publicKey: envPublic,
      privateKey: envPrivate,
      subject,
    };
  }

  const vapidPath = path.join(projectRoot, "server", "data", "vapid.json");
  if (fs.existsSync(vapidPath)) {
    try {
      const saved = JSON.parse(fs.readFileSync(vapidPath, "utf8"));
      if (saved.publicKey && saved.privateKey) {
        return { publicKey: saved.publicKey, privateKey: saved.privateKey, subject };
      }
    } catch {
      // regenerate below
    }
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pubJwk = publicKey.export({ format: "jwk" });
  const privJwk = privateKey.export({ format: "jwk" });

  const rawPub = Buffer.concat([
    Buffer.from([0x04]),
    fromBase64Url(pubJwk.x),
    fromBase64Url(pubJwk.y),
  ]);
  const generated = {
    publicKey: toBase64Url(rawPub),
    privateKey: privJwk.d,
    subject,
  };

  fs.mkdirSync(path.dirname(vapidPath), { recursive: true });
  fs.writeFileSync(vapidPath, JSON.stringify(generated, null, 2), "utf8");
  return generated;
}

function buildVapidAuthorization(endpointUrl, vapid) {
  const origin = new URL(endpointUrl).origin;
  const header = toBase64Url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = toBase64Url(
    JSON.stringify({
      aud: origin,
      exp: Math.floor(Date.now() / 1000) + 12 * 3600,
      sub: vapid.subject,
    }),
  );
  const signingInput = `${header}.${claims}`;
  const privateKeyObj = createVapidJwkFromRaw(fromBase64Url(vapid.publicKey), fromBase64Url(vapid.privateKey));
  const signature = crypto.sign("sha256", Buffer.from(signingInput), {
    key: privateKeyObj,
    dsaEncoding: "ieee-p1363",
  });
  return `vapid t=${signingInput}.${toBase64Url(signature)}, k=${vapid.publicKey}`;
}

function encryptWebPushPayload(subscription, payloadString) {
  const uaPublic = fromBase64Url(subscription.keys.p256dh);
  const authSecret = fromBase64Url(subscription.keys.auth);

  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey(); // 65 bytes uncompressed
  const ecdhSecret = ecdh.computeSecret(uaPublic);

  const salt = crypto.randomBytes(16);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\x00", "utf8"), uaPublic, asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", ecdhSecret, authSecret, keyInfo, 32));

  const cek = Buffer.from(
    crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\x00", "utf8"), 16),
  );
  const nonce = Buffer.from(
    crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\x00", "utf8"), 12),
  );

  const plaintext = Buffer.concat([Buffer.from(payloadString, "utf8"), Buffer.from([0x02])]);
  const cipher = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const rsBuf = Buffer.alloc(4);
  rsBuf.writeUInt32BE(4096, 0);
  const idLenBuf = Buffer.from([asPublic.length]);

  return Buffer.concat([salt, rsBuf, idLenBuf, asPublic, encrypted, tag]);
}

export async function sendWebPushNotification(subscription, payloadObj, vapid) {
  const body = encryptWebPushPayload(subscription, JSON.stringify(payloadObj));
  const authHeader = buildVapidAuthorization(subscription.endpoint, vapid);

  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high",
    },
    body,
  });

  return {
    ok: response.ok,
    status: response.status,
    expired: response.status === 404 || response.status === 410,
  };
}
