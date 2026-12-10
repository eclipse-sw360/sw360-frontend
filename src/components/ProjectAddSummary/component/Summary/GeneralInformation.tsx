// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useTranslations } from 'next-intl'
import { ShowInfoOnHover, VendorDialog } from 'next-sw360'
import { Dispatch, type JSX, SetStateAction, useCallback, useEffect, useState } from 'react'
import { BsXCircle } from 'react-icons/bs'
import SuggestionBox from '@/components/sw360/SuggestionBox/SuggestionBox'
import ProjectFieldCustomization from '@/components/sw360/UiCustomization/ProjectFieldCustomization'
import { useConfigValue, useUiCustomization } from '@/contexts'
import { PROJECT_UI_CUSTOMIZATION_IDS, ProjectPayload, UIConfigKeys, Vendor } from '@/object-types'

interface Param {
    isNewProject: boolean
    vendor: Vendor
    setVendor: Dispatch<SetStateAction<Vendor>>
    projectPayload: ProjectPayload
    setProjectPayload: Dispatch<SetStateAction<ProjectPayload>>
}

export default function GeneralInformation({
    isNewProject,
    vendor,
    setVendor,
    projectPayload,
    setProjectPayload,
}: Param): JSX.Element {
    const t = useTranslations('default')
    const { isReadOnly, isHidden } = useUiCustomization()
    const [showVendorsModal, setShowVendorsModal] = useState<boolean>(false)
    const handleClickSearchVendor = useCallback(() => setShowVendorsModal(true), [])

    // Configs from backend
    const projectDomains = useConfigValue(UIConfigKeys.UI_DOMAINS) as string[] | null
    const projectTags = useConfigValue(UIConfigKeys.UI_PROJECT_TAG) as string[] | null
    const isSvmEnabled =
        useConfigValue(UIConfigKeys.UI_ENABLE_SECURITY_VULNERABILITY_MONITORING) === null
            ? true
            : (useConfigValue(UIConfigKeys.UI_ENABLE_SECURITY_VULNERABILITY_MONITORING) as boolean)

    const hasSecurityResponsibles =
        Array.isArray(projectPayload.securityResponsibles) && projectPayload.securityResponsibles.length > 0

    useEffect(() => {
        if (!hasSecurityResponsibles && projectPayload.enableSvm) {
            setProjectPayload((prev) => ({
                ...prev,
                enableSvm: false,
            }))
        }
    }, [
        hasSecurityResponsibles,
    ])

    const handleEnableSvmChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setProjectPayload({
            ...projectPayload,
            enableSvm: event.target.checked,
        })
    }

    const handleEnableVulnerabilitiesDisplayChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setProjectPayload({
            ...projectPayload,
            enableVulnerabilitiesDisplay: event.target.checked,
        })
    }

    const updateInputField = (event: React.ChangeEvent<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>) => {
        setProjectPayload({
            ...projectPayload,
            [event.target.name]: event.target.value,
        })
    }

    const onSuggestChangeHandler = (key: string) => (newValue: string | string[]) => {
        setProjectPayload({
            ...projectPayload,
            [key]: newValue,
        })
    }

    const setVendorData = (vendorResponse: Vendor) => {
        setVendor(vendorResponse)
        setProjectPayload({
            ...projectPayload,
            vendorId: vendorResponse._links?.self.href.split('/').at(-1) ?? vendorResponse.id ?? '',
        })
    }

    const handleClearVendorData = () => {
        const vendorData: Vendor = {
            id: '',
            fullName: '',
        }
        setVendor(vendorData)
        setProjectPayload({
            ...projectPayload,
            vendorId: '',
        })
    }

    return (
        <>
            <div className='row mb-4'>
                <h6 className='header pb-2 px-2'>{t('General Information')}</h6>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='name'
                            defaultLabel={t('Name')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.name'
                                        className='form-label fw-medium'
                                    >
                                        {label}{' '}
                                        <span
                                            style={{
                                                color: 'red',
                                            }}
                                        >
                                            *
                                        </span>
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control'
                                        id='addProjects.name'
                                        name='name'
                                        required
                                        placeholder={t('Enter Name')}
                                        value={projectPayload.name}
                                        onChange={updateInputField}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='version'
                            defaultLabel={t('Version')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.version'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control'
                                        id='addProjects.version'
                                        placeholder={t('Enter Version')}
                                        name='version'
                                        value={projectPayload.version}
                                        onChange={updateInputField}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='visibility'
                            defaultLabel={t('Visibility')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.visibility'
                                        className='form-label fw-medium'
                                    >
                                        {label}{' '}
                                        <span
                                            style={{
                                                color: 'red',
                                            }}
                                        >
                                            *
                                        </span>
                                    </label>
                                    <select
                                        className='form-select'
                                        id='addProjects.visibility'
                                        aria-describedby='addProjects.visibility.HelpBlock'
                                        name='visibility'
                                        value={projectPayload.visibility ?? 'EVERYONE'}
                                        onChange={updateInputField}
                                        required
                                    >
                                        <option value='PRIVATE'>{t('Private')}</option>
                                        <option value='ME_AND_MODERATORS'>{t('Me and Moderators')}</option>
                                        <option value='BUISNESSUNIT_AND_MODERATORS'>{t('Group and Moderators')}</option>
                                        <option value='EVERYONE'>{t('Everyone')}</option>
                                    </select>
                                    <div
                                        className='form-text'
                                        id='addProjects.visibility.HelpBlock'
                                    >
                                        <ShowInfoOnHover text={t('VISIBILITY_INFO')} />
                                        {t('Learn more about project visibilities')}.
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='createdBy'
                            defaultLabel={t('Created by')}
                            isNewProject={isNewProject}
                            systemField={true}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.createdBy'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control'
                                        id='addProjects.createdBy'
                                        placeholder={t('Will be set automatically')}
                                        readOnly={true}
                                        value={projectPayload.createdBy}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='projectType'
                            defaultLabel={t('Project Type')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.projectType'
                                        className='form-label fw-medium'
                                    >
                                        {label}{' '}
                                        <span
                                            style={{
                                                color: 'red',
                                            }}
                                        >
                                            *
                                        </span>
                                    </label>
                                    <select
                                        className='form-select'
                                        id='addProjects.projectType'
                                        aria-describedby='addProjects.projectType.HelpBlock'
                                        name='projectType'
                                        value={projectPayload.projectType ?? 'PRODUCT'}
                                        onChange={updateInputField}
                                        required
                                    >
                                        <option value='CUSTOMER'>{t('Customer Project')}</option>
                                        <option value='INTERNAL'>{t('Internal Project')}</option>
                                        <option value='PRODUCT'>{t('Product')}</option>
                                        <option value='SERVICE'>{t('Service')}</option>
                                        <option value='INNER_SOURCE'>{t('Inner Source')}</option>
                                        <option value='CLOUD_BACKEND'>{t('Cloud Backend')}</option>
                                    </select>
                                    <div
                                        className='form-text'
                                        id='addProjects.projectType.HelpBlock'
                                    >
                                        <ShowInfoOnHover text={t('PROJECT_TYPE_INFO')} />{' '}
                                        {t('Learn more about project types')}.
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='tag'
                            defaultLabel={t('Tag')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.tag'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <SuggestionBox
                                        initialValue={projectPayload.tag}
                                        possibleValues={projectTags === null ? [] : projectTags}
                                        onValueChange={onSuggestChangeHandler('tag')}
                                        inputProps={{
                                            id: 'addProjects.tag',
                                            name: 'tag',
                                            placeHolder: t('Enter one word tag'),
                                            aria_describedby: 'addProjects.tag',
                                        }}
                                        isMultiValue={false}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='description'
                            defaultLabel={t('Description')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.description'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <textarea
                                        className='form-control'
                                        id='addProjects.description'
                                        placeholder={t('Enter Description')}
                                        style={{
                                            height: '100px',
                                        }}
                                        name='description'
                                        value={projectPayload.description}
                                        onChange={updateInputField}
                                    ></textarea>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='domain'
                            defaultLabel={t('Domain')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.domain'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <select
                                        className='form-select'
                                        id='addProjects.domain'
                                        aria-label={t('Enter Domain')}
                                        name='domain'
                                        value={projectPayload.domain ?? ''}
                                        onChange={updateInputField}
                                    >
                                        <option value=''>-- {t('Select Domain')} --</option>
                                        {projectDomains &&
                                            projectDomains.map((domain) => (
                                                <option
                                                    key={domain}
                                                    value={domain}
                                                >
                                                    {domain}
                                                </option>
                                            ))}
                                    </select>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='vendorId'
                            defaultLabel={t('Vendor')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.vendor'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        id='addProjects.vendor'
                                        placeholder={t('Click to set vendor')}
                                        readOnly={true}
                                        name='vendorId'
                                        value={vendor.fullName ?? ''}
                                        onClick={handleClickSearchVendor}
                                    />
                                    <VendorDialog
                                        show={
                                            showVendorsModal &&
                                            !isReadOnly(PROJECT_UI_CUSTOMIZATION_IDS.fields.vendorId) &&
                                            !isHidden(PROJECT_UI_CUSTOMIZATION_IDS.fields.vendorId)
                                        }
                                        setShow={setShowVendorsModal}
                                        setVendor={setVendorData}
                                        vendor={vendor}
                                    />
                                    <div className='form-text'>
                                        <BsXCircle
                                            onClick={handleClearVendorData}
                                            size={20}
                                        />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='modifiedOn'
                            defaultLabel={t('Modified On')}
                            isNewProject={isNewProject}
                            systemField={true}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.modifiedOn'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='date'
                                        className='form-control'
                                        id='addProjects.modifiedOn'
                                        readOnly={true}
                                        value={projectPayload.modifiedOn ?? ''}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='modifiedBy'
                            defaultLabel={t('Modified By')}
                            isNewProject={isNewProject}
                            systemField={true}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.modifiedBy'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control'
                                        id='addProjects.modifiedBy'
                                        placeholder={t('Will be set automatically')}
                                        readOnly={true}
                                        value={projectPayload.modifiedBy ?? ''}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='enableSvm'
                            defaultLabel={t('Enable Security Vulnerability Monitoring')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <input
                                        className='form-check-input'
                                        type='checkbox'
                                        id='addProjects.enableSecurityVulnerabilityMonitoring'
                                        name='enableSvm'
                                        disabled={!hasSecurityResponsibles}
                                        checked={projectPayload.enableSvm ?? false}
                                        onChange={handleEnableSvmChange}
                                        aria-describedby='addProjects.enableSecurityVulnerabilityMonitoring.HelpBlock'
                                    />
                                    <label
                                        className='form-check-label fw-bold'
                                        htmlFor='addProjects.enableSecurityVulnerabilityMonitoring'
                                    >
                                        {label}
                                    </label>
                                    <div
                                        className='form-text fw-bold'
                                        id='addProjects.enableSecurityVulnerabilityMonitoring.HelpBlock'
                                    >
                                        {t('You need a security responsible to enable monitoring')}
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='useExternalIdList'
                            defaultLabel={t('Do not create monitoring list, but use list from external id')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <input
                                        className='form-check-input'
                                        type='checkbox'
                                        value=''
                                        id='addProjects.useExternalIdList'
                                        disabled={!isSvmEnabled}
                                    />
                                    <label
                                        className='form-check-label fw-medium ms-2'
                                        htmlFor='addProjects.useExternalIdList'
                                    >
                                        {label}
                                    </label>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='enableVulnerabilitiesDisplay'
                            defaultLabel={t('Enable Displaying Vulnerabilities')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <input
                                        className='form-check-input'
                                        type='checkbox'
                                        id='addProjects.enableDisplayingVulnerabilities'
                                        name='enableVulnerabilitiesDisplay'
                                        checked={projectPayload.enableVulnerabilitiesDisplay ?? false}
                                        onChange={handleEnableVulnerabilitiesDisplayChange}
                                    />
                                    <label
                                        className='form-check-label fw-medium ms-2'
                                        htmlFor='addProjects.enableDisplayingVulnerabilities'
                                    >
                                        {label}
                                    </label>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
            </div>
        </>
    )
}
