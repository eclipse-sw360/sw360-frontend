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
import { ChangeEvent, ReactNode, useCallback, useEffect, useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'

import { ActionType, Component, UserGroupType } from '@/object-types'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { getAuthenticatedUserIdentity } from '@/utils/api/authenticatedUser.util'
import { dispatchSessionExpiredEvent } from '@/utils/sessionExpiry.utils'

const DEFAULT_COMPONENT_INFO: Component = {
    id: '',
    name: '',
    _embedded: {
        'sw360:releases': [],
    },
}

interface Props {
    componentId?: string
    show: boolean
    setShow: React.Dispatch<React.SetStateAction<boolean>>
    actionType?: string
}

interface DeleteResponse {
    resourceId: string
    status: number
}

const DeleteComponentDialog = ({ componentId, show, setShow, actionType }: Props): ReactNode => {
    const t = useTranslations('default')
    const router = useRouter()
    const [component, setComponent] = useState<Component>(DEFAULT_COMPONENT_INFO)
    const [variant, setVariant] = useState('success')
    const [message, setMessage] = useState<ReactNode>(null)
    const [showMessage, setShowMessage] = useState(false)
    const [reloadPage, setReloadPage] = useState(false)
    const [dependencies, setDependencies] = useState({
        releases: 0,
        attachments: 0,
    })
    const [comment, setComment] = useState('')

    const displayMessage = (variant: string, message: ReactNode) => {
        setVariant(variant)
        setMessage(message)
        setShowMessage(true)
    }

    const handleError = useCallback(
        (error?: unknown) => {
            if (error && error instanceof ApiError && error.isAborted) {
                return
            }
            displayMessage('danger', t('Error while processing'))
            setReloadPage(true)
        },
        [
            t,
        ],
    )

    const deleteComponent = async () => {
        if (CommonUtils.isNullEmptyOrUndefinedString(componentId)) return
        const url = CommonUtils.createUrlWithParams(`components/${componentId}`, {
            comment: comment,
        })
        const response = await ApiUtils.DELETE(url)
        try {
            if (response.status === StatusCodes.MULTI_STATUS) {
                const body = (await response.json()) as Array<DeleteResponse>
                const deleteStatus = body[0].status
                if (deleteStatus === StatusCodes.OK) {
                    displayMessage('success', t('Delete component success!'))
                    if (actionType === ActionType.EDIT) {
                        router.push('/components')
                    }
                    setReloadPage(true)
                } else if (deleteStatus === StatusCodes.CONFLICT) {
                    displayMessage(
                        'danger',
                        t.rich(
                            'The component cannot be deleted, since it contains releases Please delete the releases first',
                            {
                                name: component.name,
                                releaseCount: dependencies.releases,
                                strong: (chunks) => <strong>{chunks}</strong>,
                            },
                        ),
                    )
                } else if (deleteStatus === StatusCodes.ACCEPTED) {
                    displayMessage('success', t('Created moderation request'))
                } else {
                    displayMessage('danger', t('Error while processing'))
                }
            } else if (response.status === StatusCodes.UNAUTHORIZED) {
                dispatchSessionExpiredEvent()
            } else {
                handleError()
            }
        } catch (e) {
            handleError(e)
        }
    }

    const fetchData = useCallback(
        async (signal: AbortSignal) => {
            try {
                if (CommonUtils.isNullEmptyOrUndefinedString(componentId)) return
                const componentsResponse = await ApiUtils.GET(`components/${componentId}`, signal)
                if (componentsResponse.status === StatusCodes.OK) {
                    const component = (await componentsResponse.json()) as Component
                    setComponent(component)
                    setDependencies({
                        releases: component['releaseIds'] ? component['releaseIds'].length : 0,
                        attachments:
                            component._embedded && component._embedded['sw360:attachments']
                                ? component._embedded['sw360:attachments'].length
                                : 0,
                    })
                } else {
                    setComponent(DEFAULT_COMPONENT_INFO)
                    handleError()
                }
            } catch (error: unknown) {
                handleError(error)
            }
        },
        [
            componentId,
            handleError,
        ],
    )

    const handleSubmit = () => {
        deleteComponent().catch((err) => {
            console.error(err)
        })
    }

    const handleCloseDialog = () => {
        setShow(!show)
        setShowMessage(false)
        setComment('')
        setDependencies({
            releases: 0,
            attachments: 0,
        })
        if (reloadPage === true) {
            window.location.reload()
        }
    }

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal
        fetchData(signal).catch((err) => {
            console.error(err)
        })

        return () => {
            controller.abort()
        }
    }, [
        show,
        componentId,
        fetchData,
    ])

    useEffect(() => {
        if (!show) return

        void (async () => {
            try {
                const currentUser = await getAuthenticatedUserIdentity()
                const isAdminUser =
                    currentUser.userGroup === UserGroupType.ADMIN ||
                    currentUser.userGroup === UserGroupType.SW360_ADMIN ||
                    currentUser.userGroup === UserGroupType.SUPER_ADMIN

                setComment(isAdminUser ? `Deleted by user ${currentUser.email}` : '')
            } catch {
                setComment('')
            }
        })()
    }, [
        show,
    ])

    const handleUserComment = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setComment(e.target.value)
    }

    return (
        <Modal
            show={show}
            onHide={handleCloseDialog}
            backdrop='static'
            centered
            size='lg'
        >
            <Modal.Header
                closeButton
                style={{
                    color: 'red',
                }}
            >
                <Modal.Title>{t('Delete Component')} ?</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Alert
                    variant={variant}
                    onClose={() => setShowMessage(false)}
                    dismissible
                    show={showMessage}
                >
                    {message}
                </Alert>
                {dependencies['releases'] > 0 ? (
                    <p>
                        {t.rich('the_component_cannot_be_deleted_contains_releases', {
                            name: component.name,
                            releaseCount: dependencies['releases'],
                            strong: (chunks) => <b>{chunks}</b>,
                        })}
                    </p>
                ) : (
                    <Form>
                        {t.rich('Do you really want to delete the component?', {
                            name: component.name,
                            strong: (chunks) => <b>{chunks}</b>,
                        })}
                        {(dependencies['releases'] !== 0 || dependencies['attachments'] !== 0) && (
                            <>
                                <br />
                                <br />
                                {t.rich('This component contains', {
                                    name: component.name,
                                    strong: (chunks) => <b>{chunks}</b>,
                                })}
                                <br />
                                <ul>
                                    {dependencies['releases'] !== 0 && (
                                        <li>{`${t('Releases')}: ${dependencies['releases']}`}</li>
                                    )}
                                    {dependencies['attachments'] !== 0 && (
                                        <li>{`${t('Attachments')}: ${dependencies['attachments']}`}</li>
                                    )}
                                </ul>
                            </>
                        )}
                        <hr />
                        <Form.Group className='mb-3'>
                            <Form.Label
                                style={{
                                    fontWeight: 'bold',
                                }}
                            >
                                {t('Please comment your changes')}
                            </Form.Label>
                            <Form.Control
                                as='textarea'
                                aria-label='With textarea'
                                placeholder='Comment your message...'
                                value={comment}
                                onChange={handleUserComment}
                            />
                        </Form.Group>
                    </Form>
                )}
            </Modal.Body>
            <Modal.Footer className='justify-content-end'>
                <Button
                    variant='light'
                    onClick={handleCloseDialog}
                >
                    {' '}
                    {t('Close')}{' '}
                </Button>
                <Button
                    className='login-btn'
                    variant='danger'
                    onClick={() => handleSubmit()}
                    hidden={reloadPage}
                    disabled={!comment}
                >
                    {t('Delete Component')}
                </Button>
            </Modal.Footer>
        </Modal>
    )
}

export default DeleteComponentDialog
