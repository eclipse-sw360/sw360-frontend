// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.
// Copyright (C) Siemens AG, 2025. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { Attachment } from '@/object-types'
export default interface ComponentPayload {
    name?: string
    createBy?: string
    description?: string
    componentType?: string
    modifiedBy?: string
    modifiedOn?: string
    moderators?: Array<string> | null
    componentOwner?: string | null
    ownerAccountingUnit?: string
    ownerGroup?: string
    ownerCountry?: string
    roles?: {
        [k: string]: Array<string>
    } | null
    externalIds?: {
        [k: string]: string
    } | null
    additionalData?: {
        [k: string]: string
    } | null
    defaultVendorId?: string
    categories?: Array<string> | null
    homepage?: string
    vcs?: string
    mailinglist?: string
    wiki?: string
    blog?: string
    attachments?: Array<Attachment> | null
    comment?: string | null
    deprecated?: boolean
    successorComponentId?: string | null
}
