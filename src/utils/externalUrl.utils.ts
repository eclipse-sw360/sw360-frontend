// Copyright (C) SW360 Frontend Authors (see <https://github.com/eclipse-sw360/sw360-frontend/blob/main/NOTICE>)

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export interface SafeExternalUrlOptions {
    allowMailto?: boolean
}

const hasControlCharacters = (value: string): boolean => {
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i)
        if (code <= 0x1f || code === 0x7f) {
            return true
        }
    }
    return false
}

/**
 * Validates and normalizes an external URL so only safe schemes (`http:`, `https:`,
 * and optionally `mailto:`) can be rendered as clickable link targets.
 * Returns `null` for unsafe schemes (`javascript:`, `data:`, `vbscript:`), relative
 * paths, control characters, or malformed URLs.
 */
export const getSafeExternalUrl = (
    rawUrl: string | null | undefined,
    options?: SafeExternalUrlOptions,
): string | null => {
    if (!rawUrl) {
        return null
    }

    const trimmed = rawUrl.trim()
    if (!trimmed || hasControlCharacters(trimmed)) {
        return null
    }

    try {
        const parsed = new URL(trimmed)
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return parsed.href
        }
        if (options?.allowMailto && parsed.protocol === 'mailto:' && parsed.pathname.trim().length > 0) {
            return parsed.href
        }
        return null
    } catch {
        return null
    }
}
