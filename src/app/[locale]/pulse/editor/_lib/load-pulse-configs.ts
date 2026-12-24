import fs from "node:fs"
import path from "node:path"
import yaml from "yaml"
import { isPlainObject } from "./bundle-diff"
import type { JsonRecord, PulseConfigBundle } from "./bundle-types"
import type { EditorPlatform } from "./editor-platform"

const SECRET_KEYS = new Set([
  "password",
  "token",
  "auth_key",
  "client_secret",
  "webhook_secret",
  "mineskin_api_key",
])

function redactSecrets(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactSecrets)
  }
  if (value && typeof value === "object") {
    const out: JsonRecord = {}
    for (const [k, v] of Object.entries(value as JsonRecord)) {
      if (SECRET_KEYS.has(k.toLowerCase()) && typeof v === "string") {
        out[k] = v ? "__FP_SECRET_UNCHANGED__" : ""
      } else {
        out[k] = redactSecrets(v)
      }
    }
    return out
  }
  return value
}

function readYamlRecord(filePath: string): JsonRecord {
  try {
    const raw = fs.readFileSync(filePath, "utf8")
    const parsed = yaml.parse(raw)
    if (isPlainObject(parsed)) {
      return redactSecrets(parsed) as JsonRecord
    }
    return {}
  } catch {
    return {}
  }
}

export function loadDefaultPulseBundle(
  platform: EditorPlatform = "minecraft"
): PulseConfigBundle {
  const root = path.join(process.cwd(), "src", "pulse", "files", platform)

  return {
    config: readYamlRecord(path.join(root, "config.yml")),
    message: readYamlRecord(path.join(root, "message.yml")),
    command: readYamlRecord(path.join(root, "command.yml")),
    integration: readYamlRecord(path.join(root, "integration.yml")),
    permission: readYamlRecord(path.join(root, "permission.yml")),
    localizations: {
      ru_ru: readYamlRecord(path.join(root, "localizations", "ru_ru.yml")),
      en_us: readYamlRecord(path.join(root, "localizations", "en_us.yml")),
    },
  }
}
