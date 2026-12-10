// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'
import { useTranslations } from 'next-intl'
import { AddAdditionalRoles, AddKeyValue } from 'next-sw360'
import type { JSX } from 'react'
import ProjectFieldCustomization from '@/components/sw360/UiCustomization/ProjectFieldCustomization'
import { useConfigValue } from '@/contexts'
import {
    AddtionalDataType,
    DocumentTypes,
    InputKeyValue,
    ProjectPayload,
    RolesType,
    UIConfigKeys,
    Vendor,
} from '@/object-types'
import GeneralInformation from './component/Summary/GeneralInformation'
import Roles from './Roles/Roles'

interface Props {
    isNewProject?: boolean
    vendor: Vendor
    externalUrls: InputKeyValue[]
    externalIds: InputKeyValue[]
    additionalData: InputKeyValue[]
    additionalRoles?: InputKeyValue[]
    projectPayload: ProjectPayload
    setVendor: React.Dispatch<React.SetStateAction<Vendor>>
    setExternalUrls: React.Dispatch<React.SetStateAction<InputKeyValue[]>>
    setExternalUrlsData: AddtionalDataType
    setExternalIds: React.Dispatch<React.SetStateAction<InputKeyValue[]>>
    setExternalIdsData: AddtionalDataType
    setAdditionalData: React.Dispatch<React.SetStateAction<InputKeyValue[]>>
    setAdditionalDataObject: AddtionalDataType
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
    setAdditionalRoles?: React.Dispatch<React.SetStateAction<InputKeyValue[]>>
    setDataAdditionalRoles?: RolesType
    moderators: {
        [k: string]: string
    }
    setModerators: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
    contributors: {
        [k: string]: string
    }
    setContributors: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
    securityResponsibles: {
        [k: string]: string
    }
    setSecurityResponsibles: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
    projectOwner: {
        [k: string]: string
    }
    setProjectOwner: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
    projectManager: {
        [k: string]: string
    }
    setProjectManager: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
    projectResponsible?: {
        [k: string]: string
    }
    setProjectResponsible?: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
    leadArchitect: {
        [k: string]: string
    }
    setLeadArchitect: React.Dispatch<
        React.SetStateAction<{
            [k: string]: string
        }>
    >
}

export default function Summary({
    isNewProject = false,
    vendor,
    externalUrls,
    externalIds,
    additionalData,
    additionalRoles,
    projectPayload,
    setVendor,
    setExternalUrls,
    setExternalUrlsData,
    setExternalIds,
    setExternalIdsData,
    setAdditionalData,
    setAdditionalDataObject,
    setProjectPayload,
    setAdditionalRoles,
    setDataAdditionalRoles,
    moderators,
    setModerators,
    contributors,
    setContributors,
    projectOwner,
    setProjectOwner,
    projectManager,
    setProjectManager,
    projectResponsible,
    setProjectResponsible,
    leadArchitect,
    setLeadArchitect,
    securityResponsibles,
    setSecurityResponsibles,
}: Props): JSX.Element {
    const t = useTranslations('default')

    // Configs from backend
    const projectExternIdSuggestions =
        useConfigValue(UIConfigKeys.UI_PROJECT_EXTERNALKEYS) !== null
            ? (useConfigValue(UIConfigKeys.UI_PROJECT_EXTERNALKEYS) as string[])
            : undefined
    const projectExternUrlSuggestions =
        useConfigValue(UIConfigKeys.UI_PROJECT_EXTERNALURLS) !== null
            ? (useConfigValue(UIConfigKeys.UI_PROJECT_EXTERNALURLS) as string[])
            : undefined

    return (
        <>
            <div className='ms-1'>
                <GeneralInformation
                    isNewProject={isNewProject}
                    vendor={vendor}
                    setVendor={setVendor}
                    projectPayload={projectPayload}
                    setProjectPayload={setProjectPayload}
                />
                <div className='row mb-4'>
                    <ProjectFieldCustomization
                        field='externalUrls'
                        defaultLabel={t('External URLs')}
                    >
                        {(label) => (
                            <AddKeyValue
                                header={label}
                                keyName={'External URL'}
                                data={externalUrls}
                                setData={setExternalUrls}
                                setObject={setExternalUrlsData}
                                keySuggestions={projectExternUrlSuggestions}
                            />
                        )}
                    </ProjectFieldCustomization>
                </div>
                <Roles
                    isNewProject={isNewProject}
                    projectPayload={projectPayload}
                    setProjectPayload={setProjectPayload}
                    moderators={moderators}
                    setModerators={setModerators}
                    contributors={contributors}
                    setContributors={setContributors}
                    securityResponsibles={securityResponsibles}
                    setSecurityResponsibles={setSecurityResponsibles}
                    projectOwner={projectOwner}
                    setProjectOwner={setProjectOwner}
                    projectManager={projectManager}
                    setProjectManager={setProjectManager}
                    projectResponsible={projectResponsible}
                    setProjectResponsible={setProjectResponsible}
                    leadArchitect={leadArchitect}
                    setLeadArchitect={setLeadArchitect}
                />
                <div className='row mb-4'>
                    <ProjectFieldCustomization
                        field='roles'
                        defaultLabel={t('Additional Roles')}
                    >
                        {(label) => (
                            <AddAdditionalRoles
                                header={label}
                                documentType={DocumentTypes.PROJECT}
                                inputList={additionalRoles}
                                setInputList={setAdditionalRoles}
                                setDataInputList={setDataAdditionalRoles}
                            />
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row mb-4'>
                    <ProjectFieldCustomization
                        field='externalIds'
                        defaultLabel={t('External Ids')}
                    >
                        {(label) => (
                            <AddKeyValue
                                header={label}
                                keyName={'External Id'}
                                data={externalIds}
                                setData={setExternalIds}
                                setObject={setExternalIdsData}
                                keySuggestions={projectExternIdSuggestions}
                            />
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row mb-4'>
                    <ProjectFieldCustomization
                        field='additionalData'
                        defaultLabel={t('Additional Data')}
                    >
                        {(label) => (
                            <AddKeyValue
                                header={label}
                                keyName={'Additional Data'}
                                data={additionalData}
                                setData={setAdditionalData}
                                setObject={setAdditionalDataObject}
                            />
                        )}
                    </ProjectFieldCustomization>
                </div>
            </div>
        </>
    )
}
