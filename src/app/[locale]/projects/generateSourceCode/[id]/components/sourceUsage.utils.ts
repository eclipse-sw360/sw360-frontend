// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import type { AttachmentUsage } from '@/object-types'

export interface SourceUsageSelection {
    releaseId: string
    projectId: string
    attachmentContentId: string
}

export function setSourceUsageSelected(
    usages: AttachmentUsage[],
    selection: SourceUsageSelection,
    selected: boolean,
): AttachmentUsage[] {
    const matchesSourceUsage = (usage: AttachmentUsage): boolean =>
        usage.owner?.releaseId === selection.releaseId &&
        usage.usedBy?.projectId === selection.projectId &&
        usage.attachmentContentId === selection.attachmentContentId &&
        usage.usageData?.sourcePackage !== undefined

    if (!selected) return usages.filter((usage) => !matchesSourceUsage(usage))
    if (usages.some(matchesSourceUsage)) return usages

    return [
        ...usages,
        {
            attachmentContentId: selection.attachmentContentId,
            owner: {
                releaseId: selection.releaseId,
            },
            usedBy: {
                projectId: selection.projectId,
            },
            usageData: {
                sourcePackage: {},
            },
        },
    ]
}
