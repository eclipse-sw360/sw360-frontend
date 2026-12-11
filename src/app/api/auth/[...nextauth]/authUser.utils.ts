// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export const INTERNAL_AUTH_ERROR_MESSAGE = 'Internal authentication error'

export interface SanitizedAuthErrorBody {
    status: 'error'
    message: string
}

export function buildUserLookupEndpoint(username: string): string {
    if (typeof username !== 'string' || username.trim().length === 0) {
        throw new Error('Username must not be empty')
    }
    return `users/${encodeURIComponent(username)}`
}

export function createSanitizedAuthErrorBody(): SanitizedAuthErrorBody {
    return {
        status: 'error',
        message: INTERNAL_AUTH_ERROR_MESSAGE,
    }
}
