// Copyright SW360 Contributors, 2026.
// Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { UIConfigKeys } from '../object-types/enums/UIConfigKeys'

export function projectBaBlOptions(config: Record<string, unknown>): string[] {
    // Older backends return the UI configuration without the BA BL key.
    if (!(UIConfigKeys.UI_PROJECT_BA_BL in config) && typeof config[UIConfigKeys.UI_PROJECT_TYPE] === 'string') {
        return []
    }
    return parseBaBlOptions(config[UIConfigKeys.UI_PROJECT_BA_BL])
}

export function parseBaBlOptions(raw: unknown): string[] {
    if (typeof raw !== 'string') throw new Error('BA BL configuration is unavailable')
    const values: unknown = JSON.parse(raw)
    if (!Array.isArray(values) || !values.every((value): value is string => typeof value === 'string')) {
        throw new Error('Invalid BA BL configuration')
    }
    const options = values.map((value) => value.trim())
    if (options.some((value) => !value) || new Set(options).size !== options.length) {
        throw new Error('BA BL options must be unique and nonblank')
    }
    return options
}

export function isValidBaBl(value: string, options: string[], available: boolean, originalValue?: string): boolean {
    return (originalValue !== undefined && value === originalValue) || (available && options.includes(value))
}
