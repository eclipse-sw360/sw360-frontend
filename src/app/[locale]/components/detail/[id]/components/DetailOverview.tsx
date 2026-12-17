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
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { ReactNode, useEffect, useMemo, useState } from 'react'
import { Alert, Col, ListGroup, Row, Spinner, Tab } from 'react-bootstrap'
import Breadcrumb from 'react-bootstrap/Breadcrumb'
import { BsExclamationTriangle } from 'react-icons/bs'

import Attachments from '@/components/Attachments/Attachments'
import ChangeLogDetail from '@/components/ChangeLog/ChangeLogDetail/ChangeLogDetail'
import ChangeLogList from '@/components/ChangeLog/ChangeLogList/ChangeLogList'
import ComponentVulnerabilities from '@/components/ComponentVulnerabilities/ComponentVulnerabilities'
import { PageButtonHeader } from '@/components/sw360'
import {
    COMPONENT_NOT_FOUND_WARNING_KEY,
    LAST_RELEASE_COMPONENT_ID_KEY,
    RELEASE_NOT_FOUND_WARNING_KEY,
    redirectWithWarning,
    useDocumentTitle,
    useStoredWarning,
} from '@/hooks'
import {
    Changelogs,
    CommonTabIds,
    Component,
    DocumentTypes,
    Embedded,
    ErrorDetails,
    LinkedVulnerability,
    PageableQueryParam,
    PaginationMeta,
    User,
    UserGroupType,
} from '@/object-types'
import DownloadService from '@/services/download.service'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { getAuthenticatedUserIdentity } from '@/utils/api/authenticatedUser.util'
import { sidebarTabLinkProps } from '@/utils/sidebarTab.utils'
import ReleaseOverview from './ReleaseOverview'
import Summary from './Summary'

type EmbeddedChangelogs = Embedded<Changelogs, 'sw360:changeLogs'>
type EmbeddedVulnerabilities = Embedded<LinkedVulnerability, 'sw360:vulnerabilityDTOes'>

interface Props {
    componentId: string
}

const DetailOverview = ({ componentId }: Props): ReactNode => {
    const t = useTranslations('default')
    const [activeKey, setActiveKey] = useState(CommonTabIds.SUMMARY)
    const searchParams = useSearchParams()
    const router = useRouter()
    const [component, setComponent] = useState<Component | undefined>(undefined)
    const [successorComponentName, setSuccessorComponentName] = useState<string>()
    const [componentExists, setComponentExists] = useState<boolean | null>(null)
    const [vulnerData, setVulnerData] = useState<Array<LinkedVulnerability>>([])
    const [attachmentNumber, setAttachmentNumber] = useState<number>(0)
    const [subscribers, setSubscribers] = useState<Array<string>>([])
    const [changeLogId, setChangeLogId] = useState('')
    const [changelogTab, setChangelogTab] = useState('list-change')
    const [userIdentity, setUserIdentity] = useState<Awaited<ReturnType<typeof getAuthenticatedUserIdentity>> | null>(
        null,
    )

    useDocumentTitle(component?.name ? CommonUtils.formatDocumentTitle(component.name) : undefined)

    useEffect(() => {
        void (async () => {
            try {
                setUserIdentity(await getAuthenticatedUserIdentity())
            } catch {
                setUserIdentity(null)
            }
        })()
    }, [])

    useStoredWarning(RELEASE_NOT_FOUND_WARNING_KEY, 'Release does not exist')

    useEffect(() => {
        const fragment = searchParams.get('tab') ?? CommonTabIds.SUMMARY
        setActiveKey(fragment)
    }, [
        searchParams,
    ])

    const handleSelect = (key: string | null) => {
        setActiveKey(key ?? CommonTabIds.SUMMARY)
        router.push(`?tab=${key}`)
    }

    const downloadBundle = async () => {
        await DownloadService.download(
            `${DocumentTypes.COMPONENT}/${componentId}/attachments/download`,
            'AttachmentBundle.zip',
        )
    }

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal

        void (async () => {
            try {
                const response = await ApiUtils.GET(`components/${componentId}`, signal)
                if (response.status === StatusCodes.NOT_FOUND) {
                    setComponentExists(false)
                    redirectWithWarning(COMPONENT_NOT_FOUND_WARNING_KEY, '/components')
                    return
                }
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }

                const component = (await response.json()) as Component
                setComponentExists(true)
                setSuccessorComponentName(undefined)
                setComponent(component)
                window.sessionStorage.setItem(LAST_RELEASE_COMPONENT_ID_KEY, componentId)
                setSubscribers(getSubcribersEmail(component))
                setAttachmentNumber(component['_embedded']?.['sw360:attachments']?.length ?? 0)
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        componentId,
    ])

    useEffect(() => {
        const successorComponentId = component?.successorComponentId
        if (!successorComponentId) {
            setSuccessorComponentName(undefined)
            return
        }

        const controller = new AbortController()
        void (async () => {
            try {
                const response = await ApiUtils.GET(`components/${successorComponentId}`, controller.signal)
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }
                const successorComponent = (await response.json()) as Component
                setSuccessorComponentName(successorComponent.name)
            } catch (error) {
                if (!controller.signal.aborted) ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        component?.successorComponentId,
    ])

    useEffect(() => {
        if (componentExists !== true) {
            return
        }

        const controller = new AbortController()
        const signal = controller.signal

        void (async () => {
            try {
                const response = await ApiUtils.GET(`components/${componentId}/vulnerabilities`, signal)
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }

                const data = (await response.json()) as EmbeddedVulnerabilities
                setVulnerData(data['_embedded']?.['sw360:vulnerabilityDTOes'] ?? [])
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        componentId,
        componentExists,
    ])

    const getSubcribersEmail = (component: Component) => {
        return component._embedded !== undefined && component._embedded['sw360:subscribers'] !== undefined
            ? Object.values(component._embedded['sw360:subscribers'].map((user: User) => user.email))
            : []
    }

    const isUserSubscribed = () => {
        if (userIdentity?.email === undefined) return false
        return subscribers.includes(userIdentity?.email)
    }

    const handleSubcriptions = async () => {
        try {
            const subscriptionResponse = await ApiUtils.POST(`components/${componentId}/subscriptions`, {})
            if (subscriptionResponse.status !== StatusCodes.OK) {
                const err = (await subscriptionResponse.json()) as ErrorDetails
                throw new ApiError(err.message, {
                    status: subscriptionResponse.status,
                })
            }
            const response = await ApiUtils.GET(`components/${componentId}`)
            if (response.status !== StatusCodes.OK) {
                const err = (await response.json()) as ErrorDetails
                throw new ApiError(err.message, {
                    status: response.status,
                })
            }
            const updatedComponent = (await response.json()) as Component
            setComponent(updatedComponent)
            setSubscribers(getSubcribersEmail(updatedComponent))
        } catch (error) {
            ApiUtils.reportError(error)
        }
    }

    const headerButtons = {
        Edit: {
            link: `/components/edit/${componentId}`,
            type: 'primary',
            name: t('Edit component'),
            disable: userIdentity?.userGroup === UserGroupType.SECURITY_USER,
        },
        Merge: {
            link: `/components/detail/${componentId}/merge`,
            type: 'secondary',
            name: t('Merge'),
            hidden: userIdentity?.userGroup === UserGroupType.SECURITY_USER,
        },
        Split: {
            link: `/components/detail/${componentId}/split`,
            type: 'secondary',
            name: t('Split'),
            hidden: userIdentity?.userGroup === UserGroupType.SECURITY_USER,
        },
        Subscribe: {
            link: '',
            type: isUserSubscribed() ? 'outline-danger' : 'outline-success',
            name: isUserSubscribed() ? t('Unsubscribe') : t('Subscribe'),
            onClick: handleSubcriptions,
        },
    }

    const [pageableQueryParam, setPageableQueryParam] = useState<PageableQueryParam>({
        page: 0,
        page_entries: 10,
        sort: 'changeTimestamp,desc',
    })
    const [paginationMeta, setPaginationMeta] = useState<PaginationMeta | undefined>({
        size: 0,
        totalElements: 0,
        totalPages: 0,
        number: 0,
    })
    const [changeLogList, setChangeLogList] = useState<Changelogs[]>(() => [])
    const memoizedData = useMemo(
        () => changeLogList,
        [
            changeLogList,
        ],
    )
    const [showProcessing, setShowProcessing] = useState(false)

    useEffect(() => {
        if (componentExists !== true) {
            return
        }

        const controller = new AbortController()
        const signal = controller.signal

        const timeLimit = changeLogList.length !== 0 ? 700 : 0
        const timeout = setTimeout(() => {
            setShowProcessing(true)
        }, timeLimit)

        void (async () => {
            try {
                const queryUrl = CommonUtils.createUrlWithParams(
                    `changelog/document/${componentId}`,
                    Object.fromEntries(
                        Object.entries(pageableQueryParam).map(([key, value]) => [
                            key,
                            String(value),
                        ]),
                    ),
                )

                const response = await ApiUtils.GET(queryUrl, signal)
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }
                const responseText = await response.text()
                if (CommonUtils.isNullEmptyOrUndefinedString(responseText)) {
                    setChangeLogList([])
                    return
                } else {
                    const data = JSON.parse(responseText) as EmbeddedChangelogs
                    setPaginationMeta(data.page)
                    setChangeLogList(
                        CommonUtils.isNullOrUndefined(data['_embedded']['sw360:changeLogs'])
                            ? []
                            : data['_embedded']['sw360:changeLogs'],
                    )
                }
            } catch (error) {
                ApiUtils.reportError(error)
            } finally {
                clearTimeout(timeout)
                if (!signal.aborted) {
                    setShowProcessing(false)
                }
            }
        })()

        return () => {
            controller.abort()
            clearTimeout(timeout)
        }
    }, [
        pageableQueryParam,
        componentId,
        componentExists,
    ])

    const param = useParams()
    const locale = (param.locale as string) || 'en'
    const componentsPath = `/${locale}/components`

    // Early return for loading state
    if (!component) {
        return (
            <div className='container page-content'>
                <div className='col-12 mt-5 text-center'>
                    <Spinner className='spinner' />
                </div>
            </div>
        )
    }

    // Normal render when component data is available
    return (
        <>
            <Breadcrumb className='container page-content'>
                <Breadcrumb.Item
                    linkAs={Link}
                    href={componentsPath}
                >
                    {t('Components')}
                </Breadcrumb.Item>
                <Breadcrumb.Item active>{component.name}</Breadcrumb.Item>
            </Breadcrumb>
            <div className='container page-content'>
                <Tab.Container
                    activeKey={activeKey}
                    onSelect={(k) => handleSelect(k)}
                    mountOnEnter={true}
                    unmountOnExit={true}
                >
                    <Row>
                        <Col
                            sm={2}
                            className='me-3'
                        >
                            <ListGroup>
                                <ListGroup.Item
                                    action
                                    {...sidebarTabLinkProps(CommonTabIds.SUMMARY)}
                                >
                                    <div className='my-2'>{t('Summary')}</div>
                                </ListGroup.Item>
                                <ListGroup.Item
                                    action
                                    {...sidebarTabLinkProps(CommonTabIds.RELEASES)}
                                >
                                    <div className='my-2'>{t('Release Overview')}</div>
                                </ListGroup.Item>
                                <ListGroup.Item
                                    action
                                    {...sidebarTabLinkProps(CommonTabIds.ATTACHMENTS)}
                                >
                                    <div className='my-2'>{t('Attachments')}</div>
                                </ListGroup.Item>
                                <ListGroup.Item
                                    action
                                    {...sidebarTabLinkProps(CommonTabIds.VULNERABILITIES)}
                                >
                                    <div className='my-2'>{t('Vulnerabilities')}</div>
                                </ListGroup.Item>
                                <ListGroup.Item
                                    action
                                    {...sidebarTabLinkProps(CommonTabIds.CHANGE_LOG)}
                                >
                                    <div className='my-2'>{t('Change Log')}</div>
                                </ListGroup.Item>
                            </ListGroup>
                        </Col>
                        <Col className='me-3'>
                            <PageButtonHeader
                                title={component.name}
                                buttons={headerButtons}
                            >
                                {activeKey === CommonTabIds.ATTACHMENTS && attachmentNumber > 0 && (
                                    <div
                                        className='list-group-companion'
                                        data-belong-to='tab-Attachments'
                                    >
                                        <div
                                            className='btn-group'
                                            role='group'
                                        >
                                            <button
                                                id='downloadAttachmentBundle'
                                                type='button'
                                                className='btn btn-secondary'
                                                onClick={() => void downloadBundle()}
                                            >
                                                {t('Download Attachment Bundle')}
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {activeKey === CommonTabIds.CHANGE_LOG && (
                                    <div
                                        className='nav nav-pills justify-content-center bg-light font-weight-bold'
                                        id='pills-tab'
                                        role='tablist'
                                    >
                                        <a
                                            className={`nav-item nav-link ${changelogTab === 'list-change' ? 'active' : ''}`}
                                            onClick={() => setChangelogTab('list-change')}
                                            style={{
                                                color: '#F7941E',
                                                fontWeight: 'bold',
                                            }}
                                        >
                                            {t('Change Log')}
                                        </a>
                                        <a
                                            className={`nav-item nav-link ${changelogTab == 'view-log' ? 'active' : ''}`}
                                            onClick={() => {
                                                if (changeLogId !== '') {
                                                    setChangelogTab('view-log')
                                                }
                                            }}
                                            style={{
                                                color: '#F7941E',
                                                fontWeight: 'bold',
                                            }}
                                        >
                                            {t('Changes')}
                                        </a>
                                    </div>
                                )}
                            </PageButtonHeader>
                            {component.deprecated && (
                                <Alert
                                    className='mt-3'
                                    variant='warning'
                                    role='status'
                                >
                                    <BsExclamationTriangle size={20} /> <strong>{t('Warning')}: </strong>
                                    {t('This component is deprecated')}
                                    {component.successorComponentId && (
                                        <>
                                            {' '}
                                            {t('Alternative component')}:{' '}
                                            <Link
                                                className='text-link'
                                                href={`/components/detail/${component.successorComponentId}`}
                                            >
                                                {successorComponentName ?? t('Loading')}
                                            </Link>
                                        </>
                                    )}
                                </Alert>
                            )}
                            <Row>
                                <Tab.Content>
                                    <Tab.Pane eventKey={CommonTabIds.SUMMARY}>
                                        <Summary
                                            component={component}
                                            componentId={componentId}
                                        />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey={CommonTabIds.RELEASES}>
                                        <ReleaseOverview
                                            componentId={componentId}
                                            componentDeprecated={component.deprecated}
                                        />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey={CommonTabIds.ATTACHMENTS}>
                                        <Attachments
                                            documentId={componentId}
                                            documentType={DocumentTypes.COMPONENT}
                                        />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey={CommonTabIds.VULNERABILITIES}>
                                        <ComponentVulnerabilities vulnerData={vulnerData} />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey={CommonTabIds.CHANGE_LOG}>
                                        <div className='col'>
                                            <div
                                                className='row'
                                                hidden={changelogTab !== 'list-change' ? true : false}
                                            >
                                                <ChangeLogList
                                                    setChangeLogId={setChangeLogId}
                                                    documentId={componentId}
                                                    setChangesLogTab={setChangelogTab}
                                                    changeLogList={memoizedData}
                                                    pageableQueryParam={pageableQueryParam}
                                                    setPageableQueryParam={setPageableQueryParam}
                                                    showProcessing={showProcessing}
                                                    paginationMeta={paginationMeta}
                                                />
                                            </div>
                                            <div
                                                className='row'
                                                hidden={changelogTab !== 'view-log' ? true : false}
                                            >
                                                <ChangeLogDetail
                                                    changeLogData={
                                                        changeLogList.filter((d: Changelogs) => d.id === changeLogId)[0]
                                                    }
                                                />
                                            </div>
                                        </div>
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

export default DetailOverview
