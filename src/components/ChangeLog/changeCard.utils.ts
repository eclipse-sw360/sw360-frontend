// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export interface DiffToken {
    text: string
    href: string | null
}

const REGEX_META_CHARS = /[.*+?^${}()|[\]\\]/g

export const escapeRegExp = (value: string): string => value.replace(REGEX_META_CHARS, '\\$&')

export const findKeyToLinkMappings = (fieldValue: unknown, fieldName: string): Record<string, string> => {
    if (!fieldValue || typeof fieldValue !== 'object') {
        return {}
    }
    const obj = fieldValue as Record<string, unknown>
    const lowerFieldName = fieldName.toLowerCase()
    const res: Record<string, string> = {}

    for (const key of Object.keys(obj)) {
        if (!key) {
            continue
        }
        const encodedKey = encodeURIComponent(key)
        let href: string | null = null

        if (lowerFieldName.includes('project')) {
            href = `/projects/detail/${encodedKey}`
        } else if (lowerFieldName.includes('component')) {
            href = `/components/detail/${encodedKey}`
        } else if (lowerFieldName.includes('release')) {
            href = `/components/releases/detail/${encodedKey}`
        } else if (lowerFieldName.includes('package')) {
            href = `/packages/detail/${encodedKey}`
        }

        if (href !== null) {
            res[key] = href
        }
    }
    return res
}

export const splitDiffWithKeyLinks = (diffString: string, mappings: Record<string, string>): DiffToken[] => {
    const delimiters = Object.keys(mappings).filter((key) => key.length > 0)

    if (delimiters.length === 0) {
        return [
            {
                text: diffString,
                href: null,
            },
        ]
    }

    const pattern = delimiters
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp)
        .join('|')
    const regex = new RegExp(`(${pattern})`)

    return diffString
        .split(regex)
        .filter((part) => part.length > 0)
        .map((part) => ({
            text: part,
            href: Object.hasOwn(mappings, part) ? mappings[part] : null,
        }))
}
