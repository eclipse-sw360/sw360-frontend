// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'

import { useTranslations } from 'next-intl'
import type { JSX } from 'react'
import ProjectFieldCustomization from '@/components/sw360/UiCustomization/ProjectFieldCustomization'
import { ProjectPayload } from '@/object-types'
import MessageService from '@/services/message.service'
import ApiUtils from '@/utils/api/authenticatedApi.util'

interface Props {
    projectPayload: ProjectPayload
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
}

interface LicenseInfoHeader {
    licenseInfoHeaderText: string
}

export default function LicenseInfoHeader({ projectPayload, setProjectPayload }: Props): JSX.Element {
    const t = useTranslations('default')
    const updateInputField = (event: React.ChangeEvent<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>) => {
        setProjectPayload({
            ...projectPayload,
            [event.target.name]: event.target.value,
        })
    }

    const getDefaultLicenseInfoHeader = async () => {
        try {
            const url = 'projects/licenseInfoHeader'
            const response = await ApiUtils.GET(url)
            if (response.status == StatusCodes.OK) {
                const data = (await response.json()) as LicenseInfoHeader
                setProjectPayload({
                    ...projectPayload,
                    licenseInfoHeaderText: data.licenseInfoHeaderText,
                })
            } else {
                MessageService.error(t('There are some errors while fetching default license info header'))
            }
        } catch (e) {
            console.error(e)
        }
    }

    return (
        <>
            <ProjectFieldCustomization
                field='licenseInfoHeaderText'
                defaultLabel={t('License Info Header')}
            >
                {(label) => (
                    <div className='row mb-4'>
                        <h6 className='header pb-2 px-2'>{label}</h6>
                        <div className='row d-flex justify-content-end'>
                            <div className='col-lg-3 d-flex justify-content-end'>
                                <button
                                    className='btn btn-light mb-2'
                                    type='button'
                                    onClick={getDefaultLicenseInfoHeader}
                                >
                                    {t('Set to default text')}
                                </button>
                            </div>
                        </div>
                        <div className='mb-2 row'>
                            <textarea
                                className='form-control'
                                id='addProjects.licenseInfoHeader'
                                aria-label='License Info Header'
                                style={{
                                    height: '500px',
                                }}
                                name='licenseInfoHeaderText'
                                value={projectPayload.licenseInfoHeaderText}
                                onChange={updateInputField}
                            ></textarea>
                        </div>
                    </div>
                )}
            </ProjectFieldCustomization>
        </>
    )
}
