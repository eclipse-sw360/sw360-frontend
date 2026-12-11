// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

function encodeUserSegment(value: string, label: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw new Error(`${label} must not be empty`)
    }
    return encodeURIComponent(value)
}

export function buildUserEndpoint(emailOrId: string): string {
    return `users/${encodeUserSegment(emailOrId, 'User identifier')}`
}

export function buildUserByIdEndpoint(userId: string): string {
    return `users/byid/${encodeUserSegment(userId, 'User ID')}`
}
