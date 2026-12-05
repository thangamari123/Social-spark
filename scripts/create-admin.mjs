#!/usr/bin/env node
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { loadEnv } from "../server/env.mjs";
import { getAdminAuth, getAdminFirestore, getFirebaseAdminStatus } from "../server/firebaseAdmin.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i += 1;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

async function main() {
  const projectRoot = path.resolve(process.cwd());
  loadEnv(projectRoot);

  const status = getFirebaseAdminStatus(projectRoot);
  if (!status.configured) {
    console.error(`[Error] ${status.error}`);
    console.error("Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.");
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  let email = args.email ? String(args.email).trim() : "";
  const password = args.password ? String(args.password) : "";
  let displayName = args.name ? String(args.name).trim() : "";

  if (!email) {
    const rl = readline.createInterface({ input, output });
    try {
      email = (await rl.question("Admin Email: ")).trim();
      if (!displayName) {
        displayName = (await rl.question("Display Name (optional, e.g. Social Spark Admin): ")).trim();
      }
    } finally {
      rl.close();
    }
  }

  if (!email || !email.includes("@")) {
    console.error("[Error] A valid email address is required.");
    process.exit(1);
  }

  const auth = getAdminAuth(projectRoot);
  const db = getAdminFirestore(projectRoot);

  let userRecord;
  let createdNew = false;

  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`Found existing Firebase Auth user: ${userRecord.uid} (${userRecord.email})`);

    const updates = { disabled: false };
    if (displayName) updates.displayName = displayName;
    if (password) {
      if (password.length < 8) {
        console.error("[Error] Password must be at least 8 characters.");
        process.exit(1);
      }
      updates.password = password;
    }
    userRecord = await auth.updateUser(userRecord.uid, updates);
  } catch (err) {
    if (err?.code !== "auth/user-not-found") throw err;

    let finalPassword = password;
    if (!finalPassword) {
      const rl = readline.createInterface({ input, output });
      try {
        finalPassword = (await rl.question("New user password (min 8 chars): ")).trim();
      } finally {
        rl.close();
      }
    }
    if (!finalPassword || finalPassword.length < 8) {
      console.error("[Error] Password (min 8 characters) is required when creating a new user.");
      process.exit(1);
    }

    userRecord = await auth.createUser({
      email,
      password: finalPassword,
      displayName: displayName || "Social Spark Admin",
      emailVerified: true,
      disabled: false,
    });
    createdNew = true;
    console.log(`Created new Firebase Auth user: ${userRecord.uid} (${userRecord.email})`);
  }

  // Assign trusted custom claim (cannot be modified by client SDKs)
  await auth.setCustomUserClaims(userRecord.uid, {
    ...(userRecord.customClaims || {}),
    admin: true,
    role: "admin",
  });

  // Verify custom claim assignment from authoritative Auth user record
  const verifiedUser = await auth.getUser(userRecord.uid);
  if (verifiedUser.customClaims?.admin !== true) {
    throw new Error("Custom claim verification failed.");
  }

  const now = new Date().toISOString();
  const adminDocRef = db.collection("admins").doc(userRecord.uid);
  const existingAdminDoc = await adminDocRef.get();
  const resolvedName = displayName || verifiedUser.displayName || "Social Spark Admin";

  await adminDocRef.set(
    {
      uid: userRecord.uid,
      email: verifiedUser.email,
      name: resolvedName,
      displayName: resolvedName,
      role: "admin",
      isActive: true,
      createdAt: existingAdminDoc.exists ? existingAdminDoc.data()?.createdAt || now : now,
      updatedAt: now,
      lastLoginAt: existingAdminDoc.exists ? existingAdminDoc.data()?.lastLoginAt || null : null,
    },
    { merge: true },
  );

  console.log(createdNew ? "Administrator created and verified:" : "Existing user granted administrator access:");
  console.log(`  UID:           ${verifiedUser.uid}`);
  console.log(`  Email:         ${verifiedUser.email}`);
  console.log(`  Name:          ${resolvedName}`);
  console.log(`  Custom Claims: ${JSON.stringify(verifiedUser.customClaims)}`);
  console.log(`  Firestore Doc: admins/${verifiedUser.uid}`);
}

main().catch((err) => {
  console.error("[Failed]", err.message || err);
  process.exit(1);
});
