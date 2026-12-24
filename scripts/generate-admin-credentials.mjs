#!/usr/bin/env node
import crypto from "node:crypto"
import readline from "node:readline/promises"
import { stdin as input, stdout as output } from "node:process"

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

function encodeBase32(buf) {
  let bits = 0
  let value = 0
  let out = ""
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  }
  return out
}

async function main() {
  const rl = readline.createInterface({ input, output })
  const password = (
    await rl.question("Enter admin password (min 12 chars recommended): ")
  ).trim()
  rl.close()

  if (password.length < 8) {
    console.error("Password must be at least 8 characters.")
    process.exit(1)
  }

  const salt = crypto.randomBytes(16)
  const derived = crypto.scryptSync(password, salt, 64)
  const passwordHash = `scrypt:${salt.toString("hex")}:${derived.toString("hex")}`
  const sessionSecret = crypto.randomBytes(32).toString("base64url")
  const totpSecret = encodeBase32(crypto.randomBytes(20))
  const otpauthUri = `otpauth://totp/FlectonePulse:Admin?secret=${totpSecret}&issuer=FlectonePulse&digits=6&period=30`

  console.log("\n=== Add these to .env.local (never commit!) ===")
  console.log(`PULSE_ADMIN_PASSWORD_HASH="${passwordHash}"`)
  console.log(`PULSE_ADMIN_SESSION_SECRET="${sessionSecret}"`)
  console.log(`PULSE_ADMIN_TOTP_SECRET="${totpSecret}"`)
  console.log(`PULSE_ADMIN_BACKEND_URL="http://127.0.0.1:8080"`)
  console.log(`PULSE_ADMIN_BACKEND_TOKEN="<same as EDITOR_ADMIN_TOKEN / ADDONS_ADMIN_TOKEN>"`)
  console.log("\n=== Add to Google Authenticator / Authy / 1Password ===")
  console.log(`Manual Base32 key: ${totpSecret}`)
  console.log(`otpauth URI: ${otpauthUri}\n`)
}

main()
