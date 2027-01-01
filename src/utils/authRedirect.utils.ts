// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { locales } from '../object-types/Constants'

export const getLocalizedHomePath = (locale: string): string => `/${locale}/home`

const isWelcomePath = (pathname: string, locale: string): boolean => {
    const normalizedPath = pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname

    return normalizedPath === '' || normalizedPath === '/' || normalizedPath === `/${locale}`
}

const toInternalPath = (url: URL): string => `${url.pathname}${url.search}${url.hash}`

const hasLocalePrefix = (pathname: string): boolean => {
    return locales.some(
        (supportedLocale) => pathname === `/${supportedLocale}` || pathname.startsWith(`/${supportedLocale}/`),
    )
}

const normalizeInternalPath = (pathname: string, locale: string): string => {
    if (!pathname.startsWith('/')) {
        return getLocalizedHomePath(locale)
    }

    if (isWelcomePath(pathname, locale)) {
        return getLocalizedHomePath(locale)
    }

    if (hasLocalePrefix(pathname)) {
        return pathname
    }

    return `/${locale}${pathname}`
}

const DUMMY_ORIGIN = 'http://sw360.internal'

const hasControlCharacters = (value: string): boolean => {
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i)
        if (code <= 0x1f || code === 0x7f) {
            return true
        }
    }
    return false
}

const isSafeRelativePath = (value: string): boolean => {
    if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
        return false
    }
    try {
        const parsed = new URL(value, DUMMY_ORIGIN)
        return parsed.origin === DUMMY_ORIGIN && !parsed.pathname.startsWith('//')
    } catch {
        return false
    }
}

export const resolveAuthCallbackUrl = (
    rawCallbackUrl: string | null | undefined,
    locale: string,
    origin?: string,
): string => {
    const fallbackPath = getLocalizedHomePath(locale)

    if (!rawCallbackUrl) {
        return fallbackPath
    }

    const trimmed = rawCallbackUrl.trim()
    if (!trimmed || hasControlCharacters(trimmed)) {
        return fallbackPath
    }

    if (trimmed.startsWith('/')) {
        return isSafeRelativePath(trimmed) ? normalizeInternalPath(trimmed, locale) : fallbackPath
    }

    if (!origin) {
        return fallbackPath
    }

    try {
        const currentOrigin = new URL(origin)
        const callbackUrl = new URL(trimmed)

        if (
            currentOrigin.origin === 'null' ||
            callbackUrl.origin !== currentOrigin.origin ||
            callbackUrl.username !== '' ||
            callbackUrl.password !== ''
        ) {
            return fallbackPath
        }

        const internalPath = toInternalPath(callbackUrl)
        return isSafeRelativePath(internalPath) ? normalizeInternalPath(internalPath, locale) : fallbackPath
    } catch {
        return fallbackPath
    }
}
