// Copyright SW360 Contributors, 2026.
// Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { isValidBaBl, parseBaBlOptions, projectBaBlOptions } from '../../../src/utils/projectBaBl'
import { UIConfigKeys, ArrayTypeUIConfigKeys } from '../../../src/object-types/enums/UIConfigKeys'

test('BA BL configuration is an administrator-editable array', () => {
    expect(ArrayTypeUIConfigKeys).toContain(UIConfigKeys.UI_PROJECT_BA_BL)
    expect(ArrayTypeUIConfigKeys).toContain(UIConfigKeys.UI_PROJECT_BA_BL_LEGACY_KEYS)
    expect(parseBaBlOptions('[" SHS DI DnA ","Area, Line"]')).toEqual(['SHS DI DnA', 'Area, Line'])
})

test('older UI configuration disables BA BL but missing or malformed configuration fails', () => {
    const legacy = { [UIConfigKeys.UI_PROJECT_TYPE]: '["Product"]' }
    expect(projectBaBlOptions(legacy)).toEqual([])
    expect(projectBaBlOptions({ ...legacy, [UIConfigKeys.UI_PROJECT_BA_BL]: '[]' })).toEqual([])
    expect(projectBaBlOptions({ ...legacy, [UIConfigKeys.UI_PROJECT_BA_BL]: '["Current"]' })).toEqual(['Current'])
    expect(() => projectBaBlOptions({})).toThrow()
    expect(() => projectBaBlOptions({ ...legacy, [UIConfigKeys.UI_PROJECT_BA_BL]: null })).toThrow()
})

test('invalid BA BL lists fail explicitly', () => {
    for (const raw of [undefined, '', '{}', '[1]', '[""]', '["A"," A "]']) {
        expect(() => parseBaBlOptions(raw)).toThrow()
    }
})

test('creation requires a loaded current option, without free text or defaults', () => {
    expect(isValidBaBl('', ['Current'], true)).toBe(false)
    expect(isValidBaBl('Other', ['Current'], true)).toBe(false)
    expect(isValidBaBl('Current', ['Current'], false)).toBe(false)
    expect(isValidBaBl('Current', ['Current'], true)).toBe(true)
})

test('historical values can remain unchanged but cannot be assigned or cleared', () => {
    expect(isValidBaBl('Retired', ['Current'], true, 'Retired')).toBe(true)
    expect(isValidBaBl('', [], false, '')).toBe(true)
    expect(isValidBaBl('Retired', ['Current'], true)).toBe(false)
    expect(isValidBaBl('', ['Current'], true, 'Retired')).toBe(false)
    expect(isValidBaBl('Current', ['Current'], true, 'Retired')).toBe(true)
})
