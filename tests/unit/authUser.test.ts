// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import {
    buildUserLookupEndpoint,
    createSanitizedAuthErrorBody,
    INTERNAL_AUTH_ERROR_MESSAGE,
} from '../../src/app/api/auth/[...nextauth]/authUser.utils'

test.describe('authUser utils', () => {
    test('encodes standard email usernames as a single path segment', () => {
        expect(buildUserLookupEndpoint('setup@sw360.org')).toBe('users/setup%40sw360.org')
    })

    test('encodes traversal, query, and fragment characters in usernames', () => {
        const endpoint = buildUserLookupEndpoint('../admin?role=ADMIN#frag')
        expect(endpoint).toBe('users/..%2Fadmin%3Frole%3DADMIN%23frag')
        expect(endpoint.startsWith('users/')).toBe(true)
        expect(endpoint.slice('users/'.length)).not.toContain('/')
        expect(endpoint).not.toContain('?')
        expect(endpoint).not.toContain('#')
    })

    test('rejects empty or whitespace-only usernames', () => {
        expect(() => buildUserLookupEndpoint('')).toThrow('Username must not be empty')
        expect(() => buildUserLookupEndpoint('   ')).toThrow('Username must not be empty')
    })

    test('returns a generic error payload without internal details', () => {
        expect(createSanitizedAuthErrorBody()).toEqual({
            status: 'error',
            message: INTERNAL_AUTH_ERROR_MESSAGE,
        })
    })
})
