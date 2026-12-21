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
import { PROJECT_REQUIRED_CREATE_FIELDS, PROJECT_UI_CUSTOMIZATION_IDS } from '@/object-types'
import { UiCustomizationTarget } from './UiCustomization'

interface Props {
    field: keyof typeof PROJECT_UI_CUSTOMIZATION_IDS.fields
    defaultLabel: string
    isNewProject?: boolean
    systemField?: boolean
    children: (label: string) => ReactNode
}

export default function ProjectFieldCustomization({
    field,
    defaultLabel,
    isNewProject = false,
    systemField = false,
    children,
}: Props) {
    const { isReadOnly } = useUiCustomization()
    const id = PROJECT_UI_CUSTOMIZATION_IDS.fields[field]
    const forceEditable = isNewProject && PROJECT_REQUIRED_CREATE_FIELDS.has(field)
    const readOnly = !forceEditable && !systemField && isReadOnly(id)

    return (
        <UiCustomizationTarget
            id={id}
            defaultLabel={defaultLabel}
            field={!systemField}
            layout='block'
            forceEditable={forceEditable}
        >
            {(label) => (
                <fieldset
                    key={readOnly ? 'read-only' : 'editable'}
                    className={`border-0 p-0 m-0 w-100${readOnly ? ' ui-customization-readonly' : ''}`}
                    disabled={readOnly}
                    aria-label={label}
                >
                    <div
                        inert={readOnly}
                        onClickCapture={(event) => {
                            if (readOnly) {
                                event.preventDefault()
                                event.stopPropagation()
                            }
                        }}
                        onChangeCapture={(event) => {
                            if (readOnly) {
                                event.stopPropagation()
                            }
                        }}
                    >
                        {children(label)}
                    </div>
                </fieldset>
            )}
        </UiCustomizationTarget>
    )
}
