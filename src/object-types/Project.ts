// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.
// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import {
    Attachment,
    Links,
    MainlineState,
    Package,
    ProjectRelationship,
    Release,
    ReleaseRelationship,
    User,
    Vendor,
} from '@/object-types'

export interface ProjectLinkedRelease {
    createdBy: string
    release: string
    mainlineState?: MainlineState
    comment: string
    createdOn: string
    relation?: ReleaseRelationship
}

export interface Project {
    id?: string
    name: string
    considerReleasesFromExternalList?: boolean
    clearingTeam?: string
    additionalData?: {
        [k: string]: string
    }
    businessUnit?: string
    baBl?: string
    clearingState?: string
    clearingSummary?: string
    clearingRequestId?: string
    contributors?: string[]
    vendorId?: string
    deliveryChannels?: string
    deliveryStart?: string
    description?: string
    domain?: string
    modifiedOn?: string
    modifiedBy?: string
    externalIds?: {
        [k: string]: string
    }
    externalUrls?: {
        [k: string]: string
    }
    roles?: {
        [k: string]: Array<string>
    }
    ownerAccountingUnit?: string
    ownerGroup?: string
    ownerCountry?: string
    generalRisks3rdParty?: string
    leadArchitect?: string
    licenseInfoHeaderText?: string
    moderators?: string[]
    phaseOutSince?: string
    preevaluationDeadline?: string
    projectResponsible?: string
    projectType?: string
    remarksAdditionalRequirements?: string
    specialRisks3rdParty?: string
    specialRisksOSS?: string
    securityResponsibles?: Array<string>
    state?: string
    systemTestEnd?: string
    systemTestStart?: string
    tag?: string
    version?: string
    visibility?: string
    projectOwner?: string
    projectManager?: string
    enableVulnerabilitiesDisplay?: boolean
    createdBy?: string
    enableSvm?: boolean
    linkedProjects?: {
        project: string
        relation?: ProjectRelationship
        enableSvm: string
    }[]
    linkedReleases?: ProjectLinkedRelease[]
    packageIds?: {
        [key: string]: {
            comment?: string
            createdOn?: string
        }
    }
    _links: Links
    _embedded?: {
        leadArchitect?: User
        projectManager?: User
        projectOwner?: User
        createdBy?: User
        'sw360:releases'?: Array<Release>
        'sw360:attachments'?: Array<Attachment>
        'sw360:projects'?: Array<Project>
        'sw360:packages'?: Array<Package>
        'sw360:moderators'?: Array<User>
        'sw360:contributors'?: Array<User>
        'sw360:securityResponsibles'?: Array<User>
        'sw360:linkedProjects'?: Array<Project>
        'sw360:vendors'?: Array<Vendor>
    }
}

export default Project
