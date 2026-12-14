// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { buildUserByIdEndpoint, buildUserEndpoint } from '../../src/utils/userUrl.utils'

test.describe('userUrl utils', () => {
    test('encodes email addresses with special characters for user lookup', () => {
        expect(buildUserEndpoint('alice+sw360@example.com')).toBe('users/alice%2Bsw360%40example.com')
    })

    test('prevents path traversal and query injection in user endpoints', () => {
        const byEmail = buildUserEndpoint('../../admin?role=ADMIN#frag')
        expect(byEmail).toBe('users/..%2F..%2Fadmin%3Frole%3DADMIN%23frag')
        expect(byEmail.slice('users/'.length)).not.toContain('/')

        const byId = buildUserByIdEndpoint('../other/user?x=1')
        expect(byId).toBe('users/byid/..%2Fother%2Fuser%3Fx%3D1')
        expect(byId.slice('users/byid/'.length)).not.toContain('/')
    })

    test('rejects empty or whitespace-only user identifiers', () => {
        expect(() => buildUserEndpoint('')).toThrow('User identifier must not be empty')
        expect(() => buildUserEndpoint('   ')).toThrow('User identifier must not be empty')
        expect(() => buildUserByIdEndpoint('')).toThrow('User ID must not be empty')
        expect(() => buildUserByIdEndpoint('   ')).toThrow('User ID must not be empty')
    })
})
