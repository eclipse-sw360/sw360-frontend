// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export function sanitizeDownloadFilename(rawFilename: string | null | undefined): string | null {
    if (!rawFilename) {
        return null
    }
    const cleaned = Array.from(rawFilename)
        .filter((ch) => {
            const code = ch.charCodeAt(0)
            return code >= 32 && code !== 127
        })
        .join('')
        .trim()
    if (!cleaned) {
        return null
    }
    const baseSegment = cleaned
        .split(/[/\\]+/)
        .filter(Boolean)
        .at(-1)
    if (!baseSegment || baseSegment === '.' || baseSegment === '..') {
        return null
    }
    return baseSegment
}

export function parseFilenameFromContentDispositionHeader(header: string | null | undefined): string | null {
    if (!header) {
        return null
    }

    // Prefer RFC 5987 filename* (UTF-8 encoded)
    const filenameStarMatch = header.match(/filename\*=UTF-8''([^;]+)/i)
    if (filenameStarMatch) {
        const rawEncoded = filenameStarMatch[1].trim().replace(/^"(.*)"$/, '$1')
        try {
            const decoded = sanitizeDownloadFilename(decodeURIComponent(rawEncoded))
            if (decoded) {
                return decoded
            }
        } catch {
            // Fall through to plain filename= parameter on malformed percent-encoding
        }
    }

    // Fallback to plain filename="..." or filename=...
    const filenameMatch = header.match(/(?:^|;)\s*filename="([^"]+)"/i) || header.match(/(?:^|;)\s*filename=([^;\s]+)/i)
    if (filenameMatch) {
        return sanitizeDownloadFilename(filenameMatch[1])
    }

    return null
}
