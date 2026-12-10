// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { escapeRegExp, findKeyToLinkMappings, splitDiffWithKeyLinks } from '../../src/components/ChangeLog/changeCard.utils'

test.describe('changeCard.utils', () => {
    test('escapeRegExp escapes all regex metacharacters', () => {
        const raw = 'a.b+c*d?^e$f(g)[h]{i}|j\\k'
        const regex = new RegExp(`^${escapeRegExp(raw)}$`)
        expect(regex.test(raw)).toBe(true)
        expect(regex.test('axb+c*d?^e$f(g)[h]{i}|j\\k')).toBe(false)
    })

    test('findKeyToLinkMappings maps entity types and URL-encodes keys', () => {
        expect(
            findKeyToLinkMappings(
                {
                    'id?a=1#frag': {},
                },
                'linkedProjects',
            ),
        ).toEqual({
            'id?a=1#frag': '/projects/detail/id%3Fa%3D1%23frag',
        })

        expect(
            findKeyToLinkMappings(
                {
                    rel1: {},
                },
                'linkedReleases',
            ),
        ).toEqual({
            rel1: '/components/releases/detail/rel1',
        })
    })

    test('splitDiffWithKeyLinks treats regex metacharacters literally and prefers longest key', () => {
        const mappings = {
            'comp.[1]+': '/components/detail/comp.%5B1%5D%2B',
            id1: '/projects/detail/id1',
            id10: '/projects/detail/id10',
        }

        const tokens = splitDiffWithKeyLinks('Changed comp.[1]+ and id10 (was id1)', mappings)
        expect(tokens).toEqual([
            {
                text: 'Changed ',
                href: null,
            },
            {
                text: 'comp.[1]+',
                href: '/components/detail/comp.%5B1%5D%2B',
            },
            {
                text: ' and ',
                href: null,
            },
            {
                text: 'id10',
                href: '/projects/detail/id10',
            },
            {
                text: ' (was ',
                href: null,
            },
            {
                text: 'id1',
                href: '/projects/detail/id1',
            },
            {
                text: ')',
                href: null,
            },
        ])
    })

    test('splitDiffWithKeyLinks ignores Object.prototype keys like toString', () => {
        const tokens = splitDiffWithKeyLinks('toString constructor', {
            rel1: '/components/releases/detail/rel1',
        })
        expect(tokens).toEqual([
            {
                text: 'toString constructor',
                href: null,
            },
        ])
    })
})
