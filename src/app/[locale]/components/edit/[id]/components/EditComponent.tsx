// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.
// Copyright (C) Siemens AG, 2025,2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

import { useTranslations } from 'next-intl'
import { PageButtonHeader } from 'next-sw360'
import { ReactNode, useEffect, useState } from 'react'
import { Alert, Button, Col, ListGroup, Modal, Row, Spinner, Tab } from 'react-bootstrap'
import { BsExclamationTriangle } from 'react-icons/bs'
import EditAttachments from '@/components/Attachments/EditAttachments'
import CreateMRCommentDialog from '@/components/CreateMRCommentDialog/CreateMRCommentDialog'
import { useDocumentTitle } from '@/hooks'
import {
    ActionType,
    CommonTabIds,
    Component,
    ComponentPayload,
    ErrorDetails,
    InputKeyValue,
    UserGroupType,
    Vendor,
} from '@/object-types'
import MessageService from '@/services/message.service'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { getAuthenticatedUserIdentity } from '@/utils/api/authenticatedUser.util'
import DeleteComponentDialog from '../../../components/DeleteComponentDialog'
import ComponentEditSummary from './ComponentEditSummary'
import Releases from './Releases'

interface Props {
    componentId: string
}

const EditComponent = ({ componentId }: Props): ReactNode => {
    const t = useTranslations('default')
    const params = useSearchParams()
    const router = useRouter()
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [showCommentModal, setShowCommentModal] = useState<boolean>(false)
    const [showDisableConfirmation, setShowDisableConfirmation] = useState(false)
    const [savedDeprecated, setSavedDeprecated] = useState(false)
    const [savedSuccessorId, setSavedSuccessorId] = useState<string | null>(null)
    const [savedSuccessor, setSavedSuccessor] = useState<Component | null>(null)
    const [failedSuccessorId, setFailedSuccessorId] = useState<string | null>(null)
    const [showSuccessorError, setShowSuccessorError] = useState(false)
    const [deprecationEnabled, setDeprecationEnabled] = useState(false)
    const [componentPayload, setComponentPayload] = useState<ComponentPayload>({
        name: '',
        createBy: '',
        description: '',
        componentType: '',
        moderators: null,
        modifiedBy: '',
        modifiedOn: '',
        componentOwner: '',
        ownerAccountingUnit: '',
        ownerGroup: '',
        ownerCountry: '',
        roles: null,
        externalIds: null,
        additionalData: null,
        defaultVendorId: '',
        categories: null,
        homepage: '',
        mailinglist: '',
        wiki: '',
        blog: '',
        attachments: null,
        comment: '',
    })
    const [externalIds, setExternalIds] = useState<InputKeyValue[]>([])
    const [addtionalData, setAddtionalData] = useState<InputKeyValue[]>([])
    const [vendor, setVendor] = useState<Vendor>({
        id: '',
        fullName: '',
    })
    const [componentOwner, setComponentOwner] = useState<Record<string, string>>({})
    const [moderators, setModerators] = useState<Record<string, string>>({})
    const [loadingComponent, setLoadingComponent] = useState<boolean>(true)
    const [userIdentity, setUserIdentity] = useState<Awaited<ReturnType<typeof getAuthenticatedUserIdentity>> | null>(
        null,
    )
    const canEditDeprecation = userIdentity?.userGroup === UserGroupType.CLEARING_ADMIN

    useEffect(() => {
        void (async () => {
            try {
                setUserIdentity(await getAuthenticatedUserIdentity())
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()
    }, [])

    useDocumentTitle(componentPayload?.name ? CommonUtils.formatDocumentTitle(componentPayload.name) : undefined)

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal
        void (async () => {
            try {
                const queryUrl = CommonUtils.createUrlWithParams(
                    `components/${componentId}`,
                    Object.fromEntries(params),
                )
                const response = await ApiUtils.GET(queryUrl, signal)
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }
                const component = (await response.json()) as Component

                if (component.externalIds) {
                    setExternalIds(CommonUtils.convertObjectToMap(component.externalIds))
                }

                if (component.additionalData) {
                    setAddtionalData(CommonUtils.convertObjectToMap(component.additionalData))
                }

                if (component._embedded && component._embedded.defaultVendor) {
                    const vendor: Vendor = {
                        id: component.defaultVendorId,
                        fullName: component._embedded.defaultVendor.fullName,
                    }
                    setVendor(vendor)
                }

                let modifiedBy = ''
                if (component._embedded && component._embedded.modifiedBy) {
                    modifiedBy = component._embedded.modifiedBy.fullName ?? ''
                }

                let createdBy = ''
                if (component._embedded && component._embedded.createdBy) {
                    createdBy = component._embedded.createdBy.fullName ?? ''
                }

                let componentOwnerEmail = ''
                if (component._embedded && component._embedded.componentOwner) {
                    componentOwnerEmail = component._embedded.componentOwner.email
                    setComponentOwner({
                        [componentOwnerEmail]: component._embedded.componentOwner.fullName ?? '',
                    })
                }

                let moderatorsFromComponent = {}
                if (component._embedded && component._embedded['sw360:moderators']) {
                    moderatorsFromComponent = CommonUtils.extractEmailsAndFullNamesFromUsers(
                        component._embedded['sw360:moderators'],
                    )
                    setModerators(moderatorsFromComponent)
                }

                const componentPayloadData: ComponentPayload = {
                    name: component.name,
                    createBy: createdBy,
                    description: component.description,
                    componentType: component.componentType,
                    moderators: Object.keys(moderatorsFromComponent),
                    modifiedBy: modifiedBy,
                    modifiedOn: component.modifiedOn,
                    componentOwner: componentOwnerEmail,
                    ownerAccountingUnit: component.ownerAccountingUnit,
                    ownerGroup: component.ownerGroup,
                    ownerCountry: component.ownerCountry,
                    roles: CommonUtils.convertRoles(CommonUtils.convertObjectToMapRoles(component.roles ?? {})),
                    externalIds: component.externalIds,
                    additionalData: component.additionalData,
                    defaultVendorId: component.defaultVendorId,
                    categories: component.categories,
                    homepage: component.homepage,
                    vcs: component.vcs,
                    mailinglist: component.mailinglist,
                    wiki: component.wiki,
                    blog: component.blog,
                    attachments: component._embedded?.['sw360:attachments'] ?? [],
                    deprecated: component.deprecated ?? false,
                    successorComponentId: component.successorComponentId ?? null,
                }
                setComponentPayload(componentPayloadData)
                setSavedDeprecated(component.deprecated ?? false)
                setSavedSuccessorId(component.successorComponentId ?? null)
            } catch (error) {
                ApiUtils.reportError(error)
            } finally {
                setLoadingComponent(false)
            }
        })()

        return () => controller.abort()
    }, [
        params,
        componentId,
    ])

    useEffect(() => {
        if (!savedSuccessorId) {
            setSavedSuccessor(null)
            setFailedSuccessorId(null)
            return
        }

        const controller = new AbortController()
        setFailedSuccessorId(null)
        void (async () => {
            try {
                const response = await ApiUtils.GET(`components/${savedSuccessorId}`, controller.signal)
                if (response.status !== StatusCodes.OK) {
                    const error = (await response.json()) as ErrorDetails
                    throw new ApiError(error.message, {
                        status: response.status,
                    })
                }
                setSavedSuccessor((await response.json()) as Component)
            } catch (error) {
                if (!controller.signal.aborted) {
                    setFailedSuccessorId(savedSuccessorId)
                    ApiUtils.reportError(error)
                }
            }
        })()

        return () => controller.abort()
    }, [
        savedSuccessorId,
    ])

    const updateComponent = async (payload?: ComponentPayload) => {
        const dataToUpdate = payload ?? componentPayload
        const response = await ApiUtils.PATCH(`components/${componentId}`, dataToUpdate)
        if (response.status === StatusCodes.OK) {
            MessageService.success(`Component ${dataToUpdate.name}  updated successfully!`)
            router.push('/components/detail/' + componentId)
        } else if (response.status === StatusCodes.ACCEPTED) {
            MessageService.success(t('Moderation request is created'))
            router.push('/components/detail/' + componentId)
        } else {
            const data = await response.json()
            MessageService.error(data.message)
        }
    }

    const checkUpdateEligibility = async (componentId: string) => {
        const url = CommonUtils.createUrlWithParams(`moderationrequest/validate`, {
            entityType: 'COMPONENT',
            entityId: componentId,
        })
        const response = await ApiUtils.POST(url, {})
        switch (response.status) {
            case StatusCodes.UNAUTHORIZED:
                MessageService.warn(t('Unauthorized request'))
                return 'DENIED'
            case StatusCodes.FORBIDDEN:
                MessageService.warn(t('Access Denied'))
                return 'DENIED'
            case StatusCodes.BAD_REQUEST:
                MessageService.warn(t('Invalid input or missing required parameters'))
                return 'DENIED'
            case StatusCodes.INTERNAL_SERVER_ERROR:
                MessageService.error(t('Internal server error'))
                return 'DENIED'
            case StatusCodes.OK:
                MessageService.info(t('You can write to the entity'))
                return 'OK'
            case StatusCodes.ACCEPTED:
                MessageService.info(t('You are allowed to perform write with MR'))
                return 'ACCEPTED'
            default:
                MessageService.error(t('Error while processing'))
                return 'DENIED'
        }
    }

    const checkPreRequisite = async () => {
        if (
            componentPayload.deprecated &&
            (!savedDeprecated || deprecationEnabled) &&
            !componentPayload.successorComponentId?.trim()
        ) {
            setShowSuccessorError(true)
            MessageService.error(t('Successor component is required'))
            return
        }
        setShowSuccessorError(false)
        const isEligible = await checkUpdateEligibility(componentId)
        if (isEligible === 'OK') {
            await updateComponent()
        } else if (isEligible === 'ACCEPTED') {
            setShowCommentModal(true)
        } else if (isEligible === 'DENIED') {
            return
        }
    }

    const handleDeleteComponent = () => {
        setDeleteDialogOpen(true)
    }

    const headerButtons = {
        'Update Component': {
            link: '/components/edit/' + componentId,
            type: 'primary',
            name: t('Update Component'),
            onClick: (event: React.MouseEvent<HTMLElement>) => {
                event.preventDefault()
                void checkPreRequisite()
            },
        },
        'Delete Component': {
            link: '/components/edit/' + componentId,
            type: 'danger',
            name: t('Delete Component'),
            onClick: handleDeleteComponent,
        },
        Cancel: {
            link: '/components/detail/' + componentId,
            type: 'secondary',
            name: t('Cancel'),
        },
    }

    return loadingComponent ? (
        <div className='col-12 mt-1 text-center'>
            <Spinner className='spinner' />
        </div>
    ) : (
        <>
            <CreateMRCommentDialog<ComponentPayload>
                show={showCommentModal}
                setShow={setShowCommentModal}
                updateEntity={updateComponent}
                setEntityPayload={setComponentPayload}
            />
            <DeleteComponentDialog
                componentId={componentId}
                show={deleteDialogOpen}
                setShow={setDeleteDialogOpen}
                actionType={ActionType.EDIT}
            />
            <Modal
                show={showDisableConfirmation}
                onHide={() => setShowDisableConfirmation(false)}
                centered
                aria-labelledby='disable-deprecation-title'
            >
                <Modal.Header closeButton>
                    <Modal.Title id='disable-deprecation-title'>{t('Confirm')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>{t('Confirm disabling deprecation')}</Modal.Body>
                <Modal.Footer>
                    <Button
                        variant='secondary'
                        onClick={() => setShowDisableConfirmation(false)}
                    >
                        {t('Cancel')}
                    </Button>
                    <Button
                        onClick={() => {
                            setComponentPayload((current) => ({
                                ...current,
                                deprecated: false,
                                successorComponentId: null,
                            }))
                            setShowDisableConfirmation(false)
                        }}
                    >
                        {t('Confirm')}
                    </Button>
                </Modal.Footer>
            </Modal>
            <div className='container page-content'>
                <Tab.Container defaultActiveKey={CommonTabIds.SUMMARY}>
                    <Row>
                        <Col
                            sm={2}
                            className='me-3'
                        >
                            <ListGroup>
                                <ListGroup.Item
                                    action
                                    eventKey={CommonTabIds.SUMMARY}
                                >
                                    <div className='my-2'>{t('Summary')}</div>
                                </ListGroup.Item>
                                <ListGroup.Item
                                    action
                                    eventKey={CommonTabIds.RELEASES}
                                >
                                    <div className='my-2'>{t('Release')}</div>
                                </ListGroup.Item>
                                <ListGroup.Item
                                    action
                                    eventKey={CommonTabIds.ATTACHMENTS}
                                >
                                    <div className='my-2'>{t('Attachments')}</div>
                                </ListGroup.Item>
                            </ListGroup>
                        </Col>
                        <Col>
                            <Row className='mb-3'>
                                <PageButtonHeader
                                    title={componentPayload.name}
                                    buttons={headerButtons}
                                />
                            </Row>
                            {savedDeprecated && (
                                <Alert
                                    variant='warning'
                                    role='status'
                                >
                                    <BsExclamationTriangle size={20} /> <strong>{t('Warning')}: </strong>
                                    {t('This component is deprecated')}
                                    {savedSuccessorId && (
                                        <>
                                            {' '}
                                            {t('Alternative component')}:{' '}
                                            <Link
                                                className='text-link'
                                                href={`/components/detail/${savedSuccessorId}`}
                                            >
                                                {savedSuccessor?.id === savedSuccessorId
                                                    ? savedSuccessor.name
                                                    : failedSuccessorId === savedSuccessorId
                                                      ? t('Error')
                                                      : t('Loading')}
                                            </Link>
                                        </>
                                    )}
                                </Alert>
                            )}
                            <Row className='mt-3'>
                                <Tab.Content>
                                    <Tab.Pane eventKey={CommonTabIds.SUMMARY}>
                                        <ComponentEditSummary
                                            componentPayload={componentPayload}
                                            setComponentPayload={setComponentPayload}
                                            externalIds={externalIds}
                                            setExternalIds={setExternalIds}
                                            addtionalData={addtionalData}
                                            setAddtionalData={setAddtionalData}
                                            vendor={vendor}
                                            setVendor={setVendor}
                                            componentOwner={componentOwner}
                                            setComponentOwner={setComponentOwner}
                                            moderators={moderators}
                                            setModerators={setModerators}
                                            componentId={componentId}
                                            canEditDeprecation={canEditDeprecation}
                                            showSuccessorError={showSuccessorError}
                                            savedSuccessor={savedSuccessor}
                                            failedSuccessorId={failedSuccessorId}
                                            onDeprecationChange={(deprecated) => {
                                                if (!deprecated) {
                                                    setShowDisableConfirmation(true)
                                                } else {
                                                    setDeprecationEnabled(true)
                                                    setComponentPayload((current) => ({
                                                        ...current,
                                                        deprecated: true,
                                                    }))
                                                }
                                            }}
                                        />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey={CommonTabIds.RELEASES}>
                                        <Releases componentId={componentId} />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey={CommonTabIds.ATTACHMENTS}>
                                        <EditAttachments
                                            documentPayload={componentPayload}
                                            setDocumentPayload={setComponentPayload}
                                        />
                                    </Tab.Pane>
                                </Tab.Content>
                            </Row>
                        </Col>
                    </Row>
                </Tab.Container>
            </div>
        </>
    )
}

export default EditComponent
