// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { setSourceUsageSelected } from '../../src/app/[locale]/projects/generateSourceCode/[id]/components/sourceUsage.utils'
import type { AttachmentUsage } from '../../src/object-types/AttachmentUsages'

const selection = { releaseId: 'release', projectId: 'project', attachmentContentId: 'attachment' }
const licenseUsage: AttachmentUsage = {
    id: 'license',
    attachmentContentId: 'attachment',
    owner: { releaseId: 'release' },
    usedBy: { projectId: 'project' },
    usageData: { licenseInfo: { projectPath: 'project', excludedLicenseIds: [], includeConcludedLicense: false } },
}

test('selecting source usage creates a separate record and leaves other usage untouched', () => {
    const usages = setSourceUsageSelected([licenseUsage], selection, true)
    expect(usages).toEqual([
        licenseUsage,
        {
            attachmentContentId: 'attachment',
            owner: { releaseId: 'release' },
            usedBy: { projectId: 'project' },
            usageData: { sourcePackage: {} },
        },
    ])
    expect(setSourceUsageSelected(usages, selection, true)).toEqual(usages)
    expect(setSourceUsageSelected(usages, selection, false)).toEqual([licenseUsage])
})

test('reselecting creates a source record without an id and leaves other projects unchanged', () => {
    const savedSource: AttachmentUsage = {
        ...licenseUsage,
        id: 'saved-source',
        usageData: { sourcePackage: {} },
    }
    const otherProject: AttachmentUsage = { ...savedSource, id: 'other', usedBy: { projectId: 'other' } }
    const initial = [licenseUsage, savedSource, otherProject]
    const deselected = setSourceUsageSelected(initial, selection, false)
    expect(deselected).toEqual([licenseUsage, otherProject])
    const { id: _id, ...recreatedSource } = savedSource
    expect(setSourceUsageSelected(deselected, selection, true)).toEqual([licenseUsage, otherProject, recreatedSource])
})