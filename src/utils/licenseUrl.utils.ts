// Copyright (C) SW360 Frontend Authors, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

function encodeLicenseSegment(licenseId: string): string {
    if (typeof licenseId !== 'string' || licenseId.trim().length === 0) {
        throw new Error('License ID must not be empty')
    }
    return encodeURIComponent(licenseId)
}

export function buildLicenseEndpoint(licenseId: string): string {
    return `licenses/${encodeLicenseSegment(licenseId)}`
}

export function buildLicenseWhitelistEndpoint(licenseId: string): string {
    return `licenses/${encodeLicenseSegment(licenseId)}/whitelist`
}

export function buildLicenseDetailHref(licenseId: string): string {
    return `/licenses/detail?id=${encodeLicenseSegment(licenseId)}`
}

export function buildLicenseEditHref(licenseId: string): string {
    return `/licenses/edit?id=${encodeLicenseSegment(licenseId)}`
}
