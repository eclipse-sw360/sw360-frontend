// Copyright (C) SW360 Frontend Authors (see <https://github.com/eclipse-sw360/sw360-frontend/blob/main/NOTICE>)

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { getSafeExternalUrl } from '../../src/utils/externalUrl.utils'

test.describe('getSafeExternalUrl', () => {
    test('allows http and https URLs and trims surrounding whitespace', () => {
        expect(getSafeExternalUrl('https://eclipse.dev/sw360')).toBe('https://eclipse.dev/sw360')
        expect(getSafeExternalUrl('  http://example.org/docs?a=1#top  ')).toBe('http://example.org/docs?a=1#top')
        expect(getSafeExternalUrl('HTTPS://EXAMPLE.ORG/path')).toBe('https://example.org/path')
    })

    test('rejects javascript, data, vbscript, file, and relative URLs', () => {
        expect(getSafeExternalUrl('javascript:alert(1)')).toBeNull()
        expect(getSafeExternalUrl('  JaVaScRiPt:alert(document.cookie)  ')).toBeNull()
        expect(getSafeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
        expect(getSafeExternalUrl('vbscript:msgbox(1)')).toBeNull()
        expect(getSafeExternalUrl('file:///etc/passwd')).toBeNull()
        expect(getSafeExternalUrl('/relative/path')).toBeNull()
        expect(getSafeExternalUrl('//evil.example.org')).toBeNull()
        expect(getSafeExternalUrl('example.org')).toBeNull()
    })

    test('rejects URLs containing ASCII control characters', () => {
        expect(getSafeExternalUrl('java\tscript:alert(1)')).toBeNull()
        expect(getSafeExternalUrl('https://example.org/\nfoo')).toBeNull()
        expect(getSafeExternalUrl('https://example.org/\u0000')).toBeNull()
    })

    test('handles empty, null, and undefined inputs', () => {
        expect(getSafeExternalUrl(null)).toBeNull()
        expect(getSafeExternalUrl(undefined)).toBeNull()
        expect(getSafeExternalUrl('')).toBeNull()
        expect(getSafeExternalUrl('   ')).toBeNull()
    })

    test('allows mailto only when allowMailto option is enabled and address is non-empty', () => {
        expect(getSafeExternalUrl('mailto:dev@example.org')).toBeNull()
        expect(
            getSafeExternalUrl('mailto:dev@example.org', {
                allowMailto: true,
            }),
        ).toBe('mailto:dev@example.org')
        expect(
            getSafeExternalUrl('mailto:', {
                allowMailto: true,
            }),
        ).toBeNull()
        expect(
            getSafeExternalUrl('javascript:alert(1)', {
                allowMailto: true,
            }),
        ).toBeNull()
    })
})
