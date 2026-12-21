// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { getData } from 'country-list'
import { useTranslations } from 'next-intl'
import React, { type JSX } from 'react'

interface Props {
    label?: string
    selectCountry?: React.ChangeEventHandler<HTMLSelectElement>
    value?: string
}

interface CountryData {
    code: string
    name: string
}

function SelectCountry(props: Props): JSX.Element {
    const t = useTranslations('default')
    return (
        <>
            <label
                htmlFor='country'
                className='form-label fw-bold'
            >
                {props.label ?? t('Owner Country')}
            </label>
            <select
                className='form-select'
                aria-label='country'
                id='country'
                name='ownerCountry'
                onChange={props.selectCountry}
                value={props.value}
            >
                <option value=''>{t('Select a country')}</option>
                {getData().map((country: CountryData) => (
                    <option
                        key={country.code}
                        value={country.code}
                    >
                        {country.name}
                    </option>
                ))}
            </select>
        </>
    )
}

export default SelectCountry
