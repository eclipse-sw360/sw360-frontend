// Copyright (C) Siemens Healthineers AG, 2026. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'
import { useSession } from 'next-auth/react'
import { useLocale, useTranslations } from 'next-intl'
import { createContext, type ReactNode, useContext, useRef, useState } from 'react'
import {
    EMPTY_UI_CUSTOMIZATIONS,
    PROJECT_REQUIRED_CREATE_FIELDS,
    PROJECT_UI_CUSTOMIZATION_IDS,
    type ProjectPayload,
    parseUiCustomizations,
    type ReleaseNode,
    UIConfigKeys,
    type UiCustomizations,
    UserGroupType,
} from '@/object-types'
import MessageService from '@/services/message.service'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { dispatchSessionExpiredEvent } from '@/utils/sessionExpiry.utils'
import { useUiConfigContext } from './UiConfigContext'

interface UiCustomizationContextValue {
    customizations: UiCustomizations
    isReady: boolean
    isAdmin: boolean
    isCustomizing: boolean
    locale: string
    setIsCustomizing: (enabled: boolean) => void
    isHidden: (id: string) => boolean
    isReadOnly: (id: string) => boolean
    isLocked: (id: string) => boolean
    getLabel: (id: string, defaultLabel: string) => string
    setHidden: (id: string, hidden: boolean) => Promise<boolean>
    setReadOnly: (id: string, readOnly: boolean) => Promise<boolean>
    setLocked: (id: string, locked: boolean) => Promise<boolean>
    setLabel: (id: string, label: string) => Promise<boolean>
    filterProjectFields: (payload: ProjectPayload, isNewProject?: boolean) => ProjectPayload
}

const UiCustomizationContext = createContext<UiCustomizationContextValue | undefined>(undefined)

const apiEndpoint = 'configurations/container/UI_CONFIGURATION'

const linkedActions: readonly (readonly string[])[] = [
    [
        PROJECT_UI_CUSTOMIZATION_IDS.fields.linkedReleases,
        PROJECT_UI_CUSTOMIZATION_IDS.fields.dependencyNetwork,
    ],
    [
        PROJECT_UI_CUSTOMIZATION_IDS.list.editAction,
        PROJECT_UI_CUSTOMIZATION_IDS.detail.editProject,
    ],
    [
        PROJECT_UI_CUSTOMIZATION_IDS.list.exportSpreadsheet,
        PROJECT_UI_CUSTOMIZATION_IDS.list.exportProjectsOnly,
        PROJECT_UI_CUSTOMIZATION_IDS.list.exportProjectsWithReleases,
    ],
    [
        PROJECT_UI_CUSTOMIZATION_IDS.detail.exportSbom,
        PROJECT_UI_CUSTOMIZATION_IDS.detail.exportCycloneDx,
    ],
]

const linkedIds = (id: string): readonly string[] =>
    linkedActions.find((group) => group.includes(id)) ?? [
        id,
    ]

export function UiCustomizationProvider({ children }: { children: ReactNode }) {
    const t = useTranslations('default')
    const locale = useLocale()
    const { data: session } = useSession()
    const { config, isLoading, liveCustomizationUpdates, refreshConfig } = useUiConfigContext()
    const rawCustomizations = config?.[UIConfigKeys.UI_CUSTOMIZATION]
    const [snapshot, setSnapshot] = useState<{
        raw: string | undefined
        value: UiCustomizations
    } | null>(null)
    const customizations = snapshot?.value ?? EMPTY_UI_CUSTOMIZATIONS
    const customizationsRef = useRef(customizations)
    const [isCustomizing, setIsCustomizing] = useState(false)

    if (config && !isLoading && (!snapshot || (liveCustomizationUpdates && snapshot.raw !== rawCustomizations))) {
        const parsed = parseUiCustomizations(rawCustomizations)
        customizationsRef.current = parsed
        setSnapshot({
            raw: rawCustomizations,
            value: parsed,
        })
    }

    const userGroup = session?.user?.userGroup
    const isAdmin = userGroup === UserGroupType.SUPER_ADMIN

    const save = async (next: UiCustomizations): Promise<boolean> => {
        const response = await ApiUtils.PATCH(apiEndpoint, {
            [UIConfigKeys.UI_CUSTOMIZATION]: JSON.stringify(next),
        })

        if (response.status === StatusCodes.OK) {
            customizationsRef.current = next
            setSnapshot((previous) => ({
                raw: previous?.raw,
                value: next,
            }))
            if (!liveCustomizationUpdates) {
                MessageService.info(t('UI customization saved; ask users to refresh their browser'))
            }
            try {
                await refreshConfig()
            } catch (error) {
                ApiUtils.reportError(error)
            }
            return true
        }

        if (response.status === StatusCodes.UNAUTHORIZED) {
            dispatchSessionExpiredEvent()
        } else {
            MessageService.error(t('Unable to save UI customization'))
        }
        return false
    }

    const updateElement = (
        id: string,
        update: (current: UiCustomizations['elements'][string] | undefined) => UiCustomizations['elements'][string],
    ): Promise<boolean> => {
        const current = customizationsRef.current
        const nextElement = update(current.elements[id])
        const next: UiCustomizations = {
            ...current,
            elements: {
                ...current.elements,
                [id]: nextElement,
            },
        }
        return save(next)
    }

    const setHidden = (id: string, hidden: boolean): Promise<boolean> => {
        const current = customizationsRef.current
        const elements = {
            ...current.elements,
        }
        for (const linkedId of linkedIds(id)) {
            elements[linkedId] = {
                ...elements[linkedId],
                hidden,
            }
        }
        return save({
            ...current,
            elements,
        })
    }

    const setLocked = (id: string, locked: boolean): Promise<boolean> => {
        const elements = {
            ...customizationsRef.current.elements,
        }
        for (const linkedId of linkedIds(id)) {
            elements[linkedId] = {
                ...elements[linkedId],
                locked,
            }
        }
        return save({
            ...customizationsRef.current,
            elements,
        })
    }

    const setLabel = (id: string, label: string): Promise<boolean> =>
        updateElement(id, (current) => {
            const labels = {
                ...current?.labels,
            }
            if (label.trim()) {
                labels[locale] = label.trim()
            } else {
                delete labels[locale]
            }

            const next: UiCustomizations['elements'][string] = {
                ...current,
                labels,
            }
            if (Object.keys(labels).length === 0) {
                delete next.labels
            }
            return next
        })

    const setReadOnly = (id: string, readOnly: boolean): Promise<boolean> => {
        const current = customizationsRef.current
        const elements = {
            ...current.elements,
        }
        for (const linkedId of linkedIds(id)) {
            elements[linkedId] = {
                ...elements[linkedId],
                readOnly,
            }
        }
        return save({
            ...current,
            elements,
        })
    }

    const isHidden = (id: string): boolean =>
        linkedIds(id).some((linkedId) => customizations.elements[linkedId]?.hidden === true)
    const isReadOnly = (id: string): boolean =>
        linkedIds(id).some((linkedId) => customizations.elements[linkedId]?.readOnly === true)
    const isLocked = (id: string): boolean =>
        linkedIds(id).some((linkedId) => customizations.elements[linkedId]?.locked === true)
    const getLabel = (id: string, defaultLabel: string): string =>
        customizations.elements[id]?.labels?.[locale] || defaultLabel
    const filterProjectFields = (payload: ProjectPayload, isNewProject = false): ProjectPayload => {
        const filtered = {
            ...payload,
        }
        for (const [field, id] of Object.entries(PROJECT_UI_CUSTOMIZATION_IDS.fields)) {
            if (isNewProject && PROJECT_REQUIRED_CREATE_FIELDS.has(field)) {
                continue
            }
            if (isHidden(id) || isReadOnly(id)) {
                Reflect.deleteProperty(filtered, field)
            }
        }
        if (
            isHidden(PROJECT_UI_CUSTOMIZATION_IDS.fields.projectResponsible) ||
            isReadOnly(PROJECT_UI_CUSTOMIZATION_IDS.fields.projectResponsible)
        ) {
            delete filtered.projectManager
        }
        const filterRows = <T extends object>(
            rows: Record<string, T>,
            table: string,
            properties: readonly string[],
        ): Record<string, T> =>
            Object.fromEntries(
                Object.entries(rows).map(([id, value]) => {
                    const row = {
                        ...value,
                    }
                    for (const property of properties) {
                        const columnId = `projects.${table}.columns.${property}`
                        if (isHidden(columnId) || isReadOnly(columnId)) Reflect.deleteProperty(row, property)
                    }
                    return [
                        id,
                        row,
                    ]
                }),
            )
        if (filtered.linkedProjects)
            filtered.linkedProjects = filterRows(filtered.linkedProjects, 'linked-projects', [
                'projectRelationship',
                'enableSvm',
            ])
        if (filtered.linkedReleases)
            filtered.linkedReleases = filterRows(filtered.linkedReleases, 'linked-releases', [
                'releaseRelation',
                'mainlineState',
                'comment',
            ])
        if (filtered.packageIds)
            filtered.packageIds = filterRows(filtered.packageIds, 'linked-packages', [
                'comment',
            ])
        const filterNetwork = (nodes: ReleaseNode[]): ReleaseNode[] =>
            nodes.map((node) => {
                const copied = {
                    ...node,
                    releaseLink: filterNetwork(node.releaseLink),
                }
                for (const [column, property] of [
                    [
                        'releaseRelation',
                        'releaseRelationship',
                    ],
                    [
                        'mainlineState',
                        'mainlineState',
                    ],
                    [
                        'comment',
                        'comment',
                    ],
                ]) {
                    const id = `projects.linked-releases.columns.${column}`
                    if (isHidden(id) || isReadOnly(id)) Reflect.deleteProperty(copied, property)
                }
                return copied
            })
        if (filtered.dependencyNetwork) filtered.dependencyNetwork = filterNetwork(filtered.dependencyNetwork)
        return filtered
    }

    return (
        <UiCustomizationContext.Provider
            value={{
                customizations,
                isReady: snapshot !== null,
                isAdmin,
                isCustomizing: isAdmin && isCustomizing,
                locale,
                setIsCustomizing,
                isHidden,
                isReadOnly,
                isLocked,
                getLabel,
                setHidden,
                setReadOnly,
                setLocked,
                setLabel,
                filterProjectFields,
            }}
        >
            {children}
        </UiCustomizationContext.Provider>
    )
}

export function useUiCustomization() {
    const context = useContext(UiCustomizationContext)
    if (context === undefined) {
        throw new Error('useUiCustomization must be used within a UiCustomizationProvider')
    }
    return context
}
