// Copyright (C) Raj Aryan, 2027. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export function projectUsageCounts(visible: number, restricted: number | null | undefined) {
    const restrictedCount = restricted ?? 0
    return {
        total: visible + restrictedCount,
        hasProjects: visible > 0 || restrictedCount > 0,
    }
}
