// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import {
    canNavigateBack,
    isPlainPrimaryClick,
    shouldUseHistoryBack,
} from '../../src/components/NotFoundContent/notFound.utils'

const plainLeftClick = {
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
}

test('canNavigateBack distinguishes real in-app history from fresh or external loads', () => {
    expect(canNavigateBack(0)).toBe(false)
    expect(canNavigateBack(1)).toBe(false)
    expect(canNavigateBack(2, '', 'http://localhost:3000')).toBe(false)
    expect(canNavigateBack(2, 'https://example.com/', 'http://localhost:3000')).toBe(false)
    expect(canNavigateBack(2, 'http://localhost:3000/components', 'http://localhost:3000')).toBe(true)
    expect(canNavigateBack(3, '', 'http://localhost:3000')).toBe(true)
    expect(canNavigateBack(Number.NaN)).toBe(false)
})

test('isPlainPrimaryClick allows unmodified left clicks only', () => {
    expect(isPlainPrimaryClick(plainLeftClick)).toBe(true)
    expect(isPlainPrimaryClick({ ...plainLeftClick, button: 1 })).toBe(false)
    expect(isPlainPrimaryClick({ ...plainLeftClick, metaKey: true })).toBe(false)
    expect(isPlainPrimaryClick({ ...plainLeftClick, ctrlKey: true })).toBe(false)
    expect(isPlainPrimaryClick({ ...plainLeftClick, shiftKey: true })).toBe(false)
    expect(isPlainPrimaryClick({ ...plainLeftClick, altKey: true })).toBe(false)
})

test('shouldUseHistoryBack combines primary click and history availability', () => {
    expect(shouldUseHistoryBack(plainLeftClick, 3)).toBe(true)
    expect(shouldUseHistoryBack(plainLeftClick, 2, 'http://localhost:3000/projects', 'http://localhost:3000')).toBe(
        true,
    )
    expect(shouldUseHistoryBack(plainLeftClick, 2, '', 'http://localhost:3000')).toBe(false)
    expect(shouldUseHistoryBack(plainLeftClick, 1)).toBe(false)
    expect(shouldUseHistoryBack({ ...plainLeftClick, ctrlKey: true }, 3)).toBe(false)
})
