#!/usr/bin/env node
/**
 * Prints one BIZ_USERS entry for the private /biz area.
 *
 *   node scripts/biz-user.mjs sezer Sezer 'güçlü-bir-şifre'
 *   node scripts/biz-user.mjs askim Aşkım 'onun-şifresi'
 *
 * Join the two lines with ";" and set them as BIZ_USERS on Vercel.
 * Also set BIZ_SECRET to a long random string, e.g. `openssl rand -hex 32`.
 */
import { randomBytes, scryptSync } from "node:crypto";

const [id, name, password] = process.argv.slice(2);
if (!id || !name || !password) {
  console.error("Kullanım: node scripts/biz-user.mjs <id> <Görünen Ad> <şifre>");
  process.exit(1);
}
if (!/^[a-z0-9_-]+$/.test(id)) {
  console.error("id yalnızca küçük harf, rakam, - ve _ içerebilir.");
  process.exit(1);
}
if (/[:;]/.test(name)) {
  console.error("Görünen ad ':' veya ';' içeremez.");
  process.exit(1);
}
if (password.length < 4) {
  console.error("Şifre en az 4 karakter olmalı.");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password.normalize("NFC"), Buffer.from(salt, "hex"), 32).toString("hex");
console.log(`${id}:${name}:${salt}:${hash}`);
