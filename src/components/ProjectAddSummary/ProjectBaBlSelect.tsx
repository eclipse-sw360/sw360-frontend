// Copyright SW360 Contributors, 2026.
// Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { isValidBaBl, projectBaBlOptions } from '@/utils/projectBaBl'

interface Props {
    value: string
    onChange: (value: string) => void
    originalValue?: string
}

export default function ProjectBaBlSelect({ value, onChange, originalValue }: Props) {
    const t = useTranslations('default')
    const [options, setOptions] = useState<string[]>([])
    const [loading, setLoading] = useState(true)
    const [failed, setFailed] = useState(false)
    const select = useRef<HTMLSelectElement>(null)
    const unchanged = originalValue !== undefined && value === originalValue
    const valid = isValidBaBl(value, options, !loading && !failed, originalValue)

    useEffect(() => {
        const controller = new AbortController()
        async function loadOptions() {
            try {
                const response = await ApiUtils.GET('configurations/container/UI_CONFIGURATION', controller.signal)
                if (!response.ok) {
                    throw new Error('BA BL configuration is unavailable')
                }
                setOptions(projectBaBlOptions(await response.json()))
            } catch (error) {
                if (!controller.signal.aborted) {
                    setFailed(true)
                    ApiUtils.reportError(error)
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }
        void loadOptions()
        return () => controller.abort()
    }, [])

    useEffect(() => {
        select.current?.setCustomValidity(valid ? '' : t('Select a configured BA BL'))
    }, [
        valid,
        t,
    ])

    // BA BL is switched off while no options are configured
    if (!loading && !failed && options.length === 0 && !value) {
        return null
    }

    return (
        <div className='mb-3'>
            <label
                htmlFor='project-ba-bl'
                className='form-label fw-medium'
            >
                {t('BA BL')} <span className='text-danger'>*</span>
            </label>
            <select
                ref={select}
                id='project-ba-bl'
                name='baBl'
                className='form-select'
                value={value}
                required={!unchanged}
                aria-describedby='project-ba-bl-help'
                aria-busy={loading}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value=''>{t('Select a configured BA BL')}</option>
                {value && !options.includes(value) && (
                    <option
                        value={value}
                        disabled
                    >
                        {value} ({t('Not currently configured')})
                    </option>
                )}
                {options.map((option) => (
                    <option
                        key={option}
                        value={option}
                    >
                        {option}
                    </option>
                ))}
            </select>
            <div
                id='project-ba-bl-help'
                className='form-text'
            >
                {loading
                    ? t('Loading BA BL options')
                    : failed || options.length === 0
                      ? t('BA BL options are unavailable - contact an administrator')
                      : t('BA BL options are maintained in Frontend Configurations')}
            </div>
        </div>
    )
}
