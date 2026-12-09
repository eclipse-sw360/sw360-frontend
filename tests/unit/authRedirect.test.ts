// Copyright (C) SW360 Frontend Authors (see <https://github.com/eclipse-sw360/sw360-frontend/blob/main/NOTICE>)

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { getLocalizedHomePath, resolveAuthCallbackUrl } from '../../src/utils/authRedirect.utils'

test.describe('resolveAuthCallbackUrl', () => {
    const locale = 'en'
    const origin = 'https://sw360.example.org'
    const home = getLocalizedHomePath(locale)

    test('returns localized home for empty, null, or welcome paths', () => {
        expect(resolveAuthCallbackUrl(null, locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl(undefined, locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('   ', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('/', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('/en', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('/en/', locale, origin)).toBe(home)
    })

    test('preserves valid relative internal paths and prefixes locale when missing', () => {
        expect(resolveAuthCallbackUrl('/projects?page=2', locale, origin)).toBe('/en/projects?page=2')
        expect(resolveAuthCallbackUrl('/en/components/detail/123#tab', locale, origin)).toBe(
            '/en/components/detail/123#tab',
        )
        expect(resolveAuthCallbackUrl('/de/projects', locale, origin)).toBe('/de/projects')
    })

    test('resolves same-origin absolute URLs to internal paths', () => {
        expect(resolveAuthCallbackUrl('https://sw360.example.org/projects/123?view=summary', locale, origin)).toBe(
            '/en/projects/123?view=summary',
        )
        expect(resolveAuthCallbackUrl('https://sw360.example.org/en/licenses', locale, origin)).toBe('/en/licenses')
    })

    test('rejects protocol-relative, backslash, and external-origin redirect bypasses', () => {
        expect(resolveAuthCallbackUrl('//evil.example.org', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('/\\evil.example.org', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('/\\\\evil.example.org', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('///evil.example.org', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('https://evil.example.org/en/projects', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('https://user@sw360.example.org/en/projects', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('javascript:alert(1)', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('data:text/html,test', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('projects', locale, origin)).toBe(home)
    })

    test('rejects callback URLs containing ASCII control characters', () => {
        expect(resolveAuthCallbackUrl('/\tevil.example.org', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('/projects\r\nLocation: https://evil.example.org', locale, origin)).toBe(home)
        expect(resolveAuthCallbackUrl('https://sw360.example.org/projects\u0000', locale, origin)).toBe(home)
    })

    test('falls back safely when origin is missing or opaque', () => {
        expect(resolveAuthCallbackUrl('https://sw360.example.org/en/projects', locale, undefined)).toBe(home)
        expect(resolveAuthCallbackUrl('https://sw360.example.org/en/projects', locale, 'null')).toBe(home)
    })
})
