// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { useTranslations } from 'next-intl'
import { type JSX } from 'react'

interface Props {
    id: string
    label: string
    checked: boolean
    disabled?: boolean
    onChange: (checked: boolean) => void
}

export default function FlagSwitch({ id, label, checked, disabled, onChange }: Props): JSX.Element {
    const t = useTranslations('default')

    return (
        <div className='d-flex align-items-center gap-2'>
            <label
                className='fw-bold'
                htmlFor={id}
            >
                {label}
            </label>
            <span>{t('No')}</span>
            <label className='switch flag-switch'>
                <input
                    id={id}
                    type='checkbox'
                    role='switch'
                    checked={checked}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.checked)}
                />
                <span
                    className='slider round'
                    aria-hidden='true'
                />
            </label>
            <span>{t('Yes')}</span>
        </div>
    )
}
