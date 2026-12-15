// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.
// Copyright (C) Siemens AG, 2025. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useTranslations } from 'next-intl'
import { AddAdditionalRoles, AddKeyValue } from 'next-sw360'
import { Dispatch, ReactNode, SetStateAction, useState } from 'react'
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap'
import { BsInfoCircle } from 'react-icons/bs'
import GeneralInfoComponent from '@/components/GeneralInfoComponent/GeneralInfoComponent'
import RolesInformation from '@/components/RolesInformation/RolesInformation'
import FlagSwitch from '@/components/sw360/FlagSwitch'
import SearchComponentsModal from '@/components/sw360/SearchComponentsModal'
import { useConfigValue } from '@/contexts'
import { Component, ComponentPayload, DocumentTypes, InputKeyValue, UIConfigKeys, Vendor } from '@/object-types'
import { CommonUtils } from '@/utils'

interface Props {
    componentPayload: ComponentPayload
    setComponentPayload: React.Dispatch<React.SetStateAction<ComponentPayload>>
    externalIds: InputKeyValue[]
    setExternalIds: Dispatch<SetStateAction<InputKeyValue[]>>
    addtionalData: InputKeyValue[]
    setAddtionalData: Dispatch<SetStateAction<InputKeyValue[]>>
    vendor: Vendor
    setVendor: Dispatch<SetStateAction<Vendor>>
    componentOwner: Record<string, string>
    setComponentOwner: Dispatch<SetStateAction<Record<string, string>>>
    moderators: Record<string, string>
    setModerators: Dispatch<SetStateAction<Record<string, string>>>
    componentId: string
    canEditDeprecation: boolean
    showSuccessorError: boolean
    savedSuccessor: Component | null
    failedSuccessorId: string | null
    onDeprecationChange: (deprecated: boolean) => void
}

export default function ComponentEditSummary({
    componentPayload,
    setComponentPayload,
    externalIds,
    setExternalIds,
    addtionalData,
    setAddtionalData,
    vendor,
    setVendor,
    componentOwner,
    setComponentOwner,
    moderators,
    setModerators,
    componentId,
    canEditDeprecation,
    showSuccessorError,
    savedSuccessor,
    failedSuccessorId,
    onDeprecationChange,
}: Props): ReactNode {
    const t = useTranslations('default')
    const [showSuccessorModal, setShowSuccessorModal] = useState(false)
    const [selectedSuccessor, setSelectedSuccessor] = useState<Component | null>(null)
    const successorComponent =
        selectedSuccessor?.id === componentPayload.successorComponentId ? selectedSuccessor : savedSuccessor

    // Configs from backend
    const componentExternalIdSuggestions =
        useConfigValue(UIConfigKeys.UI_COMPONENT_EXTERNALKEYS) !== null
            ? (useConfigValue(UIConfigKeys.UI_COMPONENT_EXTERNALKEYS) as string[])
            : undefined

    const setDataAddtionalData = (additionalDatas: Map<string, string>) => {
        const obj = Object.fromEntries(additionalDatas)
        setComponentPayload({
            ...componentPayload,
            additionalData: obj,
        })
    }

    const setDataExternalIds = (externalIds: Map<string, string>) => {
        const obj = Object.fromEntries(externalIds)
        setComponentPayload({
            ...componentPayload,
            externalIds: obj,
        })
    }

    return (
        <>
            <form
                action=''
                id='form_submit'
                method='post'
                onSubmit={(e) => {
                    e.preventDefault()
                }}
            >
                <div className='col'>
                    <div className='col'>
                        <GeneralInfoComponent
                            vendor={vendor}
                            setVendor={setVendor}
                            componentPayload={componentPayload}
                            setComponentPayload={setComponentPayload}
                        />
                        <div className='mb-3 ms-1 d-flex align-items-center gap-2'>
                            <FlagSwitch
                                id='component-deprecated'
                                label={t('Deprecated')}
                                checked={componentPayload.deprecated ?? false}
                                disabled={!canEditDeprecation}
                                onChange={onDeprecationChange}
                            />
                            <OverlayTrigger
                                placement='top'
                                overlay={<Tooltip id='deprecated-info-tooltip'>{t('Deprecation information')}</Tooltip>}
                            >
                                <button
                                    type='button'
                                    className='btn btn-link p-0 text-body'
                                    aria-label={t('Deprecation information')}
                                >
                                    <BsInfoCircle size={15} />
                                </button>
                            </OverlayTrigger>
                        </div>
                        {componentPayload.deprecated && (
                            <div className='row mb-4 ms-1'>
                                <span className='me-2'>
                                    {t('Successor Component')}:{' '}
                                    {!componentPayload.successorComponentId
                                        ? t('None')
                                        : successorComponent?.id === componentPayload.successorComponentId
                                          ? successorComponent.name
                                          : failedSuccessorId === componentPayload.successorComponentId
                                            ? t('Error')
                                            : t('Loading')}
                                </span>
                                <Button
                                    type='button'
                                    variant='outline-secondary'
                                    className='col-auto'
                                    disabled={!canEditDeprecation}
                                    onClick={() => setShowSuccessorModal(true)}
                                >
                                    {t('Select Successor Component')}
                                </Button>
                                {showSuccessorError && !componentPayload.successorComponentId?.trim() && (
                                    <div
                                        className='text-danger mt-2'
                                        role='alert'
                                    >
                                        {t('Successor component is required')}
                                    </div>
                                )}
                            </div>
                        )}
                        <SearchComponentsModal
                            show={showSuccessorModal}
                            onHide={() => setShowSuccessorModal(false)}
                            excludeComponentId={componentId}
                            onSelect={(component) => {
                                setSelectedSuccessor(component)
                                setComponentPayload({
                                    ...componentPayload,
                                    successorComponentId: component.id,
                                })
                            }}
                        />
                        <RolesInformation
                            componentOwner={componentOwner}
                            setComponentOwner={setComponentOwner}
                            moderators={moderators}
                            setModerators={setModerators}
                            componentPayload={componentPayload}
                            setComponentPayload={setComponentPayload}
                        />
                        <div className='row mb-4'>
                            <AddAdditionalRoles
                                documentType={DocumentTypes.COMPONENT}
                                inputList={CommonUtils.convertObjectToMapRoles(componentPayload.roles ?? {})}
                                setInputList={(newList) => {
                                    setComponentPayload({
                                        ...componentPayload,
                                        roles: CommonUtils.convertRoles(newList),
                                    })
                                }}
                            />
                        </div>
                        <div className='row mb-4'>
                            <AddKeyValue
                                header={t('External ids')}
                                keyName={'external id'}
                                setData={setExternalIds}
                                data={externalIds}
                                setObject={setDataExternalIds}
                                keySuggestions={componentExternalIdSuggestions}
                            />
                        </div>
                        <div className='row mb-4'>
                            <AddKeyValue
                                header={t('Additional Data')}
                                keyName={'additional data'}
                                setData={setAddtionalData}
                                data={addtionalData}
                                setObject={setDataAddtionalData}
                            />
                        </div>
                    </div>
                </div>
            </form>
        </>
    )
}
