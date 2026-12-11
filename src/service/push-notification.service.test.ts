import assert from "node:assert/strict";
import { test } from "node:test";
import * as webpush from "web-push";

import { PushNotificationService } from "./push-notification.service.js";

test("derives the valid public key when the configured public key is truncated", () => {
  const keys = webpush.generateVAPIDKeys();
  const originalPublicKey = process.env.WEB_PUSH_VAPID_PUBLIC_KEY;
  const originalPrivateKey = process.env.WEB_PUSH_VAPID_PRIVATE_KEY;
  const originalSubject = process.env.WEB_PUSH_VAPID_SUBJECT;
  const originalWarn = console.warn;
  const warnings: string[] = [];

  process.env.WEB_PUSH_VAPID_PUBLIC_KEY = keys.publicKey.slice(0, -4);
  process.env.WEB_PUSH_VAPID_PRIVATE_KEY = keys.privateKey;
  process.env.WEB_PUSH_VAPID_SUBJECT = "mailto:admin@example.com";
  console.warn = (message?: unknown) => warnings.push(String(message));

  try {
    const service = new PushNotificationService();
    const publicKey = service.getPublicKey();

    assert.equal(publicKey, keys.publicKey);
    assert.equal(Buffer.from(publicKey, "base64url").length, 65);
    assert.match(publicKey, /^[A-Za-z0-9_-]+$/);
    assert.equal(warnings.length, 1);
    webpush.setVapidDetails(
      "mailto:admin@example.com",
      publicKey,
      keys.privateKey,
    );
  } finally {
    console.warn = originalWarn;
    if (originalPublicKey === undefined) {
      delete process.env.WEB_PUSH_VAPID_PUBLIC_KEY;
    } else {
      process.env.WEB_PUSH_VAPID_PUBLIC_KEY = originalPublicKey;
    }
    if (originalPrivateKey === undefined) {
      delete process.env.WEB_PUSH_VAPID_PRIVATE_KEY;
    } else {
      process.env.WEB_PUSH_VAPID_PRIVATE_KEY = originalPrivateKey;
    }
    if (originalSubject === undefined) {
      delete process.env.WEB_PUSH_VAPID_SUBJECT;
    } else {
      process.env.WEB_PUSH_VAPID_SUBJECT = originalSubject;
    }
  }
});
