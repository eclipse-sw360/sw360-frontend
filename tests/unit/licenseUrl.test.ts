// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import {
    buildLicenseDetailHref,
    buildLicenseEditHref,
    buildLicenseEndpoint,
    buildLicenseWhitelistEndpoint,
} from '../../src/utils/licenseUrl.utils'

test.describe('licenseUrl utils', () => {
    test('encodes plus, spaces, and reserved characters in API endpoints', () => {
        expect(buildLicenseEndpoint('GPL-2.0+')).toBe('licenses/GPL-2.0%2B')
        expect(buildLicenseWhitelistEndpoint('LGPL-2.1+')).toBe('licenses/LGPL-2.1%2B/whitelist')
        expect(buildLicenseEndpoint('Apache 2.0/LLVM')).toBe('licenses/Apache%202.0%2FLLVM')
    })

    test('encodes special characters in license detail and edit query URLs', () => {
        expect(buildLicenseDetailHref('GPL-2.0+')).toBe('/licenses/detail?id=GPL-2.0%2B')
        expect(buildLicenseEditHref('GPL-2.0+')).toBe('/licenses/edit?id=GPL-2.0%2B')
        expect(buildLicenseDetailHref('foo&bar=baz#sec')).toBe('/licenses/detail?id=foo%26bar%3Dbaz%23sec')
    })

    test('prevents path traversal segments in license endpoints', () => {
        const endpoint = buildLicenseEndpoint('../../admin?x=1')
        expect(endpoint).toBe('licenses/..%2F..%2Fadmin%3Fx%3D1')
        expect(endpoint.slice('licenses/'.length)).not.toContain('/')
    })

    test('rejects empty or whitespace-only license IDs', () => {
        expect(() => buildLicenseEndpoint('')).toThrow('License ID must not be empty')
        expect(() => buildLicenseWhitelistEndpoint('   ')).toThrow('License ID must not be empty')
        expect(() => buildLicenseDetailHref('')).toThrow('License ID must not be empty')
        expect(() => buildLicenseEditHref('   ')).toThrow('License ID must not be empty')
    })
})
