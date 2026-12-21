// Copyright (C) Siemens Healthineers AG, 2026. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { type ReactNode } from 'react'
import { useUiCustomization } from '@/contexts'
import { UiCustomizationTarget } from './UiCustomization'

export type LinkedTable = 'linked-projects' | 'linked-releases' | 'linked-packages'

export const linkedColumnId = (table: LinkedTable, column: string) => `projects.${table}.columns.${column}`
export const linkedActionId = (table: LinkedTable, action: string) => `projects.${table}.actions.${action}`

export function useLinkedTableCustomization(table: LinkedTable) {
    const { customizations, isCustomizing, isHidden, isReadOnly, isLocked, getLabel } = useUiCustomization()
    const columnVisible = (column: string) => isCustomizing || !isHidden(linkedColumnId(table, column))
    const columnReadOnly = (column: string) => isReadOnly(linkedColumnId(table, column))
    const columnHeader = (column: string, label: string, editable = false) => (
        <UiCustomizationTarget
            id={linkedColumnId(table, column)}
            defaultLabel={label}
            field={editable}
        >
            {(customLabel) => <span>{customLabel}</span>}
        </UiCustomizationTarget>
    )
    const columnField = (column: string, label: string, children: ReactNode, locked = false) => {
        const id = linkedColumnId(table, column)
        if (isHidden(id)) return null
        return (
            <fieldset
                className='border-0 p-0 m-0'
                disabled={columnReadOnly(column) || locked}
                aria-label={getLabel(id, label)}
            >
                <div inert={columnReadOnly(column) || locked}>{children}</div>
            </fieldset>
        )
    }
    const columnAction = (column: string, action: string, label: string, children: (label: string) => ReactNode) => {
        const id = linkedActionId(table, action)
        if (isHidden(id)) return null
        return columnField(column, label, children(getLabel(id, label)), isLocked(id))
    }
    return {
        customizations,
        isCustomizing,
        columnVisible,
        columnReadOnly,
        columnHeader,
        columnField,
        columnAction,
    }
}

export function LinkedTableAction({
    table,
    action,
    label,
    children,
}: {
    table: LinkedTable
    action: string
    label: string
    children: (label: string) => ReactNode
}) {
    return (
        <UiCustomizationTarget
            id={linkedActionId(table, action)}
            defaultLabel={label}
        >
            {children}
        </UiCustomizationTarget>
    )
}
