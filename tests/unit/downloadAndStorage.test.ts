// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { AsyncStorageUtils, StorageKey } from '../../src/services/async.storage.service'
import { parseFilenameFromContentDispositionHeader, sanitizeDownloadFilename } from '../../src/services/download.utils'

test.describe('download and storage utils', () => {
    test('parses valid UTF-8 filename* and falls back cleanly on malformed encoding', () => {
        expect(
            parseFilenameFromContentDispositionHeader(`attachment; filename*=UTF-8''Licenses%20Report.xlsx`),
        ).toBe('Licenses Report.xlsx')

        expect(
            parseFilenameFromContentDispositionHeader(
                `attachment; filename*=UTF-8''%E0%A4%A; filename="fallback-report.xlsx"`,
            ),
        ).toBe('fallback-report.xlsx')

        expect(parseFilenameFromContentDispositionHeader(`attachment; filename=plain.csv`)).toBe('plain.csv')
    })

    test('sanitizes traversal, path separators, and control characters in download filenames', () => {
        expect(sanitizeDownloadFilename('../../etc/passwd')).toBe('passwd')
        expect(sanitizeDownloadFilename('dir\\sub\\archive.zip')).toBe('archive.zip')
        expect(sanitizeDownloadFilename('report\r\n.xlsx\u0000')).toBe('report.xlsx')
        expect(sanitizeDownloadFilename('..')).toBeNull()
        expect(sanitizeDownloadFilename('   ')).toBeNull()
    })

    test('AsyncStorageUtils.getObject parses valid JSON and clears corrupted values', () => {
        const store = new Map<string, string>()
        const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage
        ;(globalThis as { localStorage?: Storage }).localStorage = {
            get length() {
                return store.size
            },
            clear: () => store.clear(),
            getItem: (key: string) => store.get(key) ?? null,
            key: (index: number) => Array.from(store.keys())[index] ?? null,
            removeItem: (key: string) => {
                store.delete(key)
            },
            setItem: (key: string, value: string) => {
                store.set(key, value)
            },
        }

        try {
            AsyncStorageUtils.saveObject(StorageKey.AUTH_TOKEN, { token: 'abc' })
            expect(AsyncStorageUtils.getObject<{ token: string }>(StorageKey.AUTH_TOKEN)).toEqual({ token: 'abc' })

            AsyncStorageUtils.save(StorageKey.AUTH_TOKEN, '{corrupted-json')
            expect(AsyncStorageUtils.getObject<{ token: string }>(StorageKey.AUTH_TOKEN)).toBeNull()
            expect(store.has(StorageKey.AUTH_TOKEN)).toBe(false)
        } finally {
            if (originalLocalStorage === undefined) {
                delete (globalThis as { localStorage?: Storage }).localStorage
            } else {
                ;(globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage
            }
        }
    })
})
