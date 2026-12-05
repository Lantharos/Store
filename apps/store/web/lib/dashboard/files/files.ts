import type { AppSettings } from "@schelf/protocol"

const governing = (settings: AppSettings, file: string | null) => (settings.config.ignored ? null : file)

export const listingFile = (settings: AppSettings) => governing(settings, settings.config.listing_toml)
export const schelfFile = (settings: AppSettings) => governing(settings, settings.config.schelf_toml)
