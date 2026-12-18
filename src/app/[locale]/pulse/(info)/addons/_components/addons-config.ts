export interface PulseAddon {
  name: string
  author?: string | null
  avatar?: string | null
  description: {
    ru: string
    en: string
  }
  projectUrl?: string | null
}

export const ADDONS_API_URL = "/api/pulse/addons/json"

export const CONSENT_STORAGE_KEY = "flectonepulse_addons_external_consent"
