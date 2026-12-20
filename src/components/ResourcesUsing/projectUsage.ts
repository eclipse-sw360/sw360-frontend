// SPDX-License-Identifier: EPL-2.0

export function projectUsageCounts(visible: number, restricted: number | null | undefined) {
    const restrictedCount = restricted ?? 0
    return {
        total: visible + restrictedCount,
        hasProjects: visible > 0 || restrictedCount > 0,
    }
}
