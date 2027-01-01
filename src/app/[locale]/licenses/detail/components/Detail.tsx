// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.
// Copyright (C) Siemens AG, 2025. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'
import { useRouter } from 'next/navigation'

import { useTranslations } from 'next-intl'
import { Dispatch, ReactNode, SetStateAction } from 'react'
import { Button } from 'react-bootstrap'
import { BiXCircle } from 'react-icons/bi'
import { BsCheck2Circle } from 'react-icons/bs'
import { LicenseDetail } from '@/object-types'
import MessageService from '@/services/message.service'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { buildLicenseDetailHref, buildLicenseEndpoint } from '@/utils/licenseUrl.utils'

interface Props {
    license: LicenseDetail
    setLicense: Dispatch<SetStateAction<LicenseDetail | undefined>>
}

const Detail = ({ license, setLicense }: Props): ReactNode => {
    const t = useTranslations('default')
    const router = useRouter()

    const hanldeExternalLicenseLink = (e: React.ChangeEvent<HTMLInputElement>) => {
        setLicense({
            ...license,
            externalLicenseLink: e.target.value,
        })
    }

    const updateExternalLicenseLink = async () => {
        const licenseId = license.shortName
        if (!licenseId || licenseId.trim().length === 0) {
            MessageService.error(t('Update external link failed'))
            return
        }
        const response = await ApiUtils.PATCH(buildLicenseEndpoint(licenseId), license)
        if (response.status === StatusCodes.OK) {
            const data = (await response.json()) as LicenseDetail
            const targetId = data.shortName && data.shortName.trim().length > 0 ? data.shortName : licenseId
            MessageService.success(t('Update external link success'))
            router.push(buildLicenseDetailHref(targetId))
        } else {
            MessageService.error(t('Update external link failed'))
        }
    }

    return (
        <div className='col'>
            {license.checked === false && (
                <div className={`alert alert-danger`}>
                    {t('This license is')} <b>UNCHECKED</b>
                </div>
            )}
            <table className='table summary-table'>
                <thead>
                    <tr>
                        <th colSpan={2}>{t('License Details')}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>{t('Full Name')}:</td>
                        <td>{license.fullName ?? ''}</td>
                    </tr>
                    <tr>
                        <td>{t('Short Name')}:</td>
                        <td>{license.shortName ?? ''}</td>
                    </tr>
                    <tr>
                        <td>{t('Is Checked')}:</td>
                        <td>
                            {' '}
                            {license.checked === true ? (
                                <span className='text-success'>
                                    <BsCheck2Circle size={20} />
                                </span>
                            ) : (
                                <span className='text-danger'>
                                    <BiXCircle size={20} />
                                </span>
                            )}
                        </td>
                    </tr>
                    <tr>
                        <td>{t('Type')}:</td>
                        <td>{license.licenseType?.licenseType}</td>
                    </tr>
                    <tr>
                        <td>{t('OSI Approved')}:</td>
                        <td>
                            {' '}
                            {license.OSIApproved === 'YES' ? (
                                <span className='text-success'>
                                    <BsCheck2Circle size={20} /> {t('Yes')}
                                </span>
                            ) : (
                                <span className='text-danger'>
                                    <BiXCircle size={20} /> {t('NA')}
                                </span>
                            )}
                        </td>
                    </tr>
                    <tr>
                        <td>{t('FSF Free Libre')}:</td>
                        <td>
                            {' '}
                            {license.FSFLibre === 'YES' ? (
                                <span className='text-success'>
                                    <BsCheck2Circle size={20} /> {t('Yes')}
                                </span>
                            ) : (
                                <span className='text-danger'>
                                    <BiXCircle size={20} /> {t('NA')}
                                </span>
                            )}
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <p className='mt-1'>{t('External link for more information')}:</p>
                        </td>
                        <td>
                            <div className='d-flex'>
                                <input
                                    style={{
                                        width: 'auto',
                                    }}
                                    type='text'
                                    className='form-control'
                                    id='name'
                                    name='externalLicenseLink'
                                    aria-describedby='name'
                                    value={license.externalLicenseLink ?? ''}
                                    onChange={hanldeExternalLicenseLink}
                                />
                                <Button
                                    variant='secondary'
                                    className='ms-3'
                                    type='submit'
                                    onClick={() => void updateExternalLicenseLink()}
                                >
                                    {t('Save')}
                                </Button>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td>{t('Note')}:</td>
                        <td>{license.note ?? ''}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    )
}

export default Detail
