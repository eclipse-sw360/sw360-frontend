// Copyright (C) Siemens Healthineers AG, 2026. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export interface UiCustomization {
    hidden?: boolean
    readOnly?: boolean
    locked?: boolean
    labels?: Record<string, string>
}

export interface UiCustomizations {
    version: 1
    elements: Record<string, UiCustomization>
}

export const PROJECT_UI_CUSTOMIZATION_IDS = {
    fields: {
        name: 'projects.fields.name',
        version: 'projects.fields.version',
        visibility: 'projects.fields.visibility',
        projectType: 'projects.fields.projectType',
        state: 'projects.fields.state',
        businessUnit: 'projects.fields.businessUnit',
        tag: 'projects.fields.tag',
        description: 'projects.fields.description',
        domain: 'projects.fields.domain',
        vendorId: 'projects.fields.vendorId',
        createdBy: 'projects.fields.createdBy',
        modifiedBy: 'projects.fields.modifiedBy',
        modifiedOn: 'projects.fields.modifiedOn',
        enableSvm: 'projects.fields.enableSvm',
        enableVulnerabilitiesDisplay: 'projects.fields.enableVulnerabilitiesDisplay',
        useExternalIdList: 'projects.fields.useExternalIdList',
        projectResponsible: 'projects.fields.projectResponsible',
        projectOwner: 'projects.fields.projectOwner',
        ownerAccountingUnit: 'projects.fields.ownerAccountingUnit',
        ownerGroup: 'projects.fields.ownerGroup',
        ownerCountry: 'projects.fields.ownerCountry',
        leadArchitect: 'projects.fields.leadArchitect',
        moderators: 'projects.fields.moderators',
        contributors: 'projects.fields.contributors',
        securityResponsibles: 'projects.fields.securityResponsibles',
        externalUrls: 'projects.fields.externalUrls',
        externalIds: 'projects.fields.externalIds',
        additionalData: 'projects.fields.additionalData',
        roles: 'projects.fields.roles',
        clearingState: 'projects.fields.clearingState',
        clearingTeam: 'projects.fields.clearingTeam',
        preevaluationDeadline: 'projects.fields.preevaluationDeadline',
        clearingSummary: 'projects.fields.clearingSummary',
        specialRisksOSS: 'projects.fields.specialRisksOSS',
        generalRisks3rdParty: 'projects.fields.generalRisks3rdParty',
        specialRisks3rdParty: 'projects.fields.specialRisks3rdParty',
        deliveryChannels: 'projects.fields.deliveryChannels',
        remarksAdditionalRequirements: 'projects.fields.remarksAdditionalRequirements',
        systemTestStart: 'projects.fields.systemTestStart',
        systemTestEnd: 'projects.fields.systemTestEnd',
        deliveryStart: 'projects.fields.deliveryStart',
        phaseOutSince: 'projects.fields.phaseOutSince',
        licenseInfoHeaderText: 'projects.fields.licenseInfoHeaderText',
        linkedProjects: 'projects.fields.linkedProjects',
        linkedReleases: 'projects.fields.linkedReleases',
        dependencyNetwork: 'projects.fields.dependencyNetwork',
        packageIds: 'projects.fields.packageIds',
    },
    list: {
        addProject: 'projects.list.add-project',
        importSbom: 'projects.list.import-sbom',
        importSpdx: 'projects.list.import-spdx',
        importCycloneDx: 'projects.list.import-cyclonedx',
        exportSpreadsheet: 'projects.list.export-spreadsheet',
        exportProjectsOnly: 'projects.list.export-projects-only',
        exportProjectsWithReleases: 'projects.list.export-projects-with-releases',
        attachmentAction: 'projects.list.attachment-action',
        editAction: 'projects.list.edit-action',
        clearingRequestAction: 'projects.list.clearing-request-action',
        duplicateAction: 'projects.list.duplicate-action',
        deleteAction: 'projects.list.delete-action',
    },
    detail: {
        editProject: 'projects.detail.edit-project',
        linkProjects: 'projects.detail.link-projects',
        importSbom: 'projects.detail.import-sbom',
        importReplace: 'projects.detail.import-replace',
        importAdd: 'projects.detail.import-add',
        exportSbom: 'projects.detail.export-sbom',
        exportCycloneDx: 'projects.detail.export-cyclonedx',
        summaryTab: 'projects.detail.tab.summary',
        administrationTab: 'projects.detail.tab.administration',
        licenseClearingTab: 'projects.detail.tab.license-clearing',
        linkedPackagesTab: 'projects.detail.tab.linked-packages',
        obligationsTab: 'projects.detail.tab.obligations',
        eccTab: 'projects.detail.tab.ecc',
        vulnerabilityTrackingStatusTab: 'projects.detail.tab.vulnerability-tracking-status',
        attachmentsTab: 'projects.detail.tab.attachments',
        attachmentUsagesTab: 'projects.detail.tab.attachment-usages',
        vulnerabilitiesTab: 'projects.detail.tab.vulnerabilities',
        changeLogTab: 'projects.detail.tab.change-log',
    },
    obligations: {
        addFromLicenseDatabase: 'projects.obligations.actions.add-from-license-database',
        compare: 'projects.obligations.actions.compare',
    },
} as const

export const PROJECT_REQUIRED_CREATE_FIELDS: ReadonlySet<string> = new Set([
    'name',
    'visibility',
    'projectType',
    'state',
    'businessUnit',
])

export const EMPTY_UI_CUSTOMIZATIONS: UiCustomizations = {
    version: 1,
    elements: {},
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseUiCustomizations(rawValue: string | null | undefined): UiCustomizations {
    if (!rawValue) {
        return EMPTY_UI_CUSTOMIZATIONS
    }

    try {
        const parsed: unknown = JSON.parse(rawValue)
        if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.elements)) {
            throw new Error('Unsupported UI customization document')
        }

        const elements: Record<string, UiCustomization> = {}
        for (const [id, value] of Object.entries(parsed.elements)) {
            if (!isRecord(value)) {
                continue
            }

            const customization: UiCustomization = {}
            if (typeof value.hidden === 'boolean') {
                customization.hidden = value.hidden
            }
            if (typeof value.readOnly === 'boolean') {
                customization.readOnly = value.readOnly
            }
            if (typeof value.locked === 'boolean') {
                customization.locked = value.locked
            }
            if (isRecord(value.labels)) {
                const labels: Record<string, string> = {}
                for (const [locale, label] of Object.entries(value.labels)) {
                    if (typeof label === 'string') {
                        labels[locale] = label
                    }
                }
                if (Object.keys(labels).length > 0) {
                    customization.labels = labels
                }
            }
            elements[id] = customization
        }

        const legacyReleaseSettings = [
            elements['projects.fields.linkedReleases'],
            elements['projects.fields.dependencyNetwork'],
        ]
        const mergedReleaseSettings: UiCustomization = {}
        for (const flag of [
            'hidden',
            'readOnly',
        ] as const) {
            if (legacyReleaseSettings.some((setting) => setting?.[flag] !== undefined)) {
                mergedReleaseSettings[flag] = legacyReleaseSettings.some((setting) => setting?.[flag] === true)
            }
        }
        for (const [field, table, columns, editable] of [
            [
                'linkedProjects',
                'linked-projects',
                [
                    'name',
                    'version',
                    'projectRelationship',
                    'enableSvm',
                    'actions',
                ],
                [
                    'projectRelationship',
                    'enableSvm',
                ],
            ],
            [
                'linkedReleases',
                'linked-releases',
                [
                    'name',
                    'version',
                    'releaseRelation',
                    'mainlineState',
                    'comment',
                    'reload',
                    'actions',
                ],
                [
                    'version',
                    'releaseRelation',
                    'mainlineState',
                    'comment',
                ],
            ],
            [
                'packageIds',
                'linked-packages',
                [
                    'name',
                    'version',
                    'license',
                    'packageManager',
                    'comment',
                    'actions',
                ],
                [
                    'comment',
                    'actions',
                ],
            ],
        ] as const) {
            const legacy = field === 'linkedReleases' ? mergedReleaseSettings : elements[`projects.fields.${field}`]
            if (!legacy || (legacy.hidden === undefined && legacy.readOnly === undefined)) continue
            for (const column of columns) {
                const id = `projects.${table}.columns.${column}`
                const current = elements[id] ?? {}
                elements[id] = {
                    ...current,
                    ...(current.hidden === undefined && legacy.hidden !== undefined
                        ? {
                              hidden: legacy.hidden,
                          }
                        : {}),
                    ...(current.readOnly === undefined &&
                    legacy.readOnly !== undefined &&
                    editable.some((value) => value === column)
                        ? {
                              readOnly: legacy.readOnly,
                          }
                        : {}),
                }
            }
            if (legacy.hidden || legacy.readOnly) {
                for (const action of table !== 'linked-releases'
                    ? [
                          'add',
                          'delete',
                      ]
                    : [
                          'add',
                          'delete',
                          'add-child',
                          'reload',
                      ]) {
                    const id = `projects.${table}.actions.${action}`
                    elements[id] = {
                        locked: true,
                        ...elements[id],
                    }
                }
            }
        }
        for (const field of [
            'linkedProjects',
            'linkedReleases',
            'dependencyNetwork',
            'packageIds',
        ]) {
            const legacy = elements[`projects.fields.${field}`]
            if (legacy) {
                delete legacy.hidden
                delete legacy.readOnly
            }
        }

        for (const [table, column, actions] of [
            [
                'linked-projects',
                'actions',
                [
                    'delete',
                ],
            ],
            [
                'linked-releases',
                'actions',
                [
                    'delete',
                    'add-child',
                ],
            ],
            [
                'linked-releases',
                'reload',
                [
                    'reload',
                ],
            ],
        ] as const) {
            const legacy = actions.map((action) => elements[`projects.${table}.actions.${action}`])
            const id = `projects.${table}.columns.${column}`
            const header = {
                ...elements[id],
            }
            for (const [columnFlag, actionFlag] of [
                [
                    'hidden',
                    'hidden',
                ],
                [
                    'readOnly',
                    'locked',
                ],
            ] as const) {
                if (header[columnFlag] === undefined && legacy.some((setting) => setting?.[actionFlag] !== undefined)) {
                    header[columnFlag] = legacy.some((setting) => setting?.[actionFlag] === true)
                }
            }
            if (Object.keys(header).length > 0) elements[id] = header
            for (const setting of legacy) {
                if (setting) {
                    delete setting.hidden
                    delete setting.locked
                }
            }
        }

        return {
            version: 1,
            elements,
        }
    } catch (error) {
        console.error('Unable to parse UI customization configuration', error)
        return EMPTY_UI_CUSTOMIZATIONS
    }
}
