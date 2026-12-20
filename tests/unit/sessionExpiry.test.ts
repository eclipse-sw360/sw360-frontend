// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { isProtectedRoute } from '../../src/utils/sessionExpiry.utils'

test.describe('sessionExpiry.utils - isProtectedRoute', () => {
    test('returns true for unlocalized protected routes', () => {
        expect(isProtectedRoute('/projects')).toBe(true)
        expect(isProtectedRoute('/projects/detail/123')).toBe(true)
        expect(isProtectedRoute('/admin/users')).toBe(true)
        expect(isProtectedRoute('/packages/add')).toBe(true)
        expect(isProtectedRoute('/reports/download')).toBe(true)
    })

    test('returns true for localized protected routes', () => {
        expect(isProtectedRoute('/en/projects')).toBe(true)
        expect(isProtectedRoute('/de/components/detail/abc')).toBe(true)
        expect(isProtectedRoute('/ja/admin')).toBe(true)
        expect(isProtectedRoute('/zh-CN/reports/download')).toBe(true)
        expect(isProtectedRoute('/pt-BR/packages')).toBe(true)
    })

    test('returns false for public and welcome routes', () => {
        expect(isProtectedRoute('/')).toBe(false)
        expect(isProtectedRoute('/en')).toBe(false)
        expect(isProtectedRoute('/de')).toBe(false)
        expect(isProtectedRoute('/zh-TW')).toBe(false)
    })

    test('does not match partial prefix collisions or unsupported locales', () => {
        expect(isProtectedRoute('/en/projects-public')).toBe(false)
        expect(isProtectedRoute('/en-US/projects')).toBe(false)
    })
})
