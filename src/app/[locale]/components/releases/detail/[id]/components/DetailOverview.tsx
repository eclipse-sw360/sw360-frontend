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
import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Col, Dropdown, ListGroup, Row, Tab } from 'react-bootstrap'
import Breadcrumb from 'react-bootstrap/Breadcrumb'

import LinkedPackagesTab from '@/app/[locale]/components/releases/detail/[id]/components/LinkedPackagesTab'
import Attachments from '@/components/Attachments/Attachments'
import ChangeLogDetail from '@/components/ChangeLog/ChangeLogDetail/ChangeLogDetail'
import ChangeLogList from '@/components/ChangeLog/ChangeLogList/ChangeLogList'
import ComponentVulnerabilities from '@/components/ComponentVulnerabilities/ComponentVulnerabilities'
import LinkReleaseToProjectModal from '@/components/LinkReleaseToProjectModal/LinkReleaseToProjectModal'
import { PageButtonHeader } from '@/components/sw360'
import FlagSwitch from '@/components/sw360/FlagSwitch'
import { useConfigKeyValue } from '@/contexts'
import {
    LAST_RELEASE_COMPONENT_ID_KEY,
    RELEASE_NOT_FOUND_WARNING_KEY,
    redirectWithWarning,
    useDocumentTitle,
} from '@/hooks'
import {
    Attachment,
    Changelogs,
    CommonTabIds,
    Component,
    ConfigKeys,
    DocumentTypes,
    Embedded,
    ErrorDetails,
    LinkedVulnerability,
    PageableQueryParam,
    PaginationMeta,
    ReleaseDetail,
    ReleaseLink,
    ReleaseTabIds,
    SrcFileList,
    User,
    UserGroupType,
    VulnerabilitiesVerificationState,
} from '@/object-types'
import DownloadService from '@/services/download.service'
import MessageService from '@/services/message.service'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { getAuthenticatedUserIdentity } from '@/utils/api/authenticatedUser.util'
import { dispatchSessionExpiredEvent } from '@/utils/sessionExpiry.utils'
import { sidebarTabLinkProps } from '@/utils/sidebarTab.utils'
import ClearingDetails from './ClearingDetails'
import CommercialDetails from './CommercialDetails'
import ECCDetails from './ECCDetails'
import LinkedReleases from './LinkedReleases'
import Summary from './Summary'
import SPDXDocumentTab from './spdx/SPDXDocumentTab'

type EmbeddedChangelogs = Embedded<Changelogs, 'sw360:changeLogs'>
type EmbeddedVulnerabilities = Embedded<LinkedVulnerability, 'sw360:vulnerabilityDTOes'>
type EmbeddedReleaseLinks = Embedded<ReleaseLink, 'sw360:releaseLinks'>

interface Props {
    releaseId: string
    isSPDXFeatureEnabled: boolean
}

const DetailOverview = ({ releaseId, isSPDXFeatureEnabled }: Props): ReactNode => {
    const t = useTranslations('default')
    const [activeKey, setActiveKey] = useState(CommonTabIds.SUMMARY)
    const searchParams = useSearchParams()
    const router = useRouter()
    const isNestedReleaseEnabled = useConfigKeyValue(ConfigKeys.IS_NESTED_RELEASE_ENABLED)
    const isPackageFeatureEnabled = useConfigKeyValue(ConfigKeys.IS_PACKAGE_PORTLET_ENABLED) === 'true'
    const showLinkedReleases = isNestedReleaseEnabled !== 'false'
    const [release, setRelease] = useState<ReleaseDetail>()
    const [associatedComponentName, setAssociatedComponentName] = useState('')
    const [associatedComponent, setAssociatedComponent] = useState<Component>()
    const [successorComponent, setSuccessorComponent] = useState<Component>()
    const [savingNeedsCleanup, setSavingNeedsCleanup] = useState(false)
    const [releaseExists, setReleaseExists] = useState<boolean | null>(null)
    const [releasesSameComponent, setReleasesSameComponent] = useState<Array<ReleaseLink>>([])
    const [embeddedAttachments, setEmbeddedAttachments] = useState<Array<Attachment>>([])
    const [vulnerData, setVulnerData] = useState<Array<LinkedVulnerability>>([])
    const [linkProjectModalShow, setLinkProjectModalShow] = useState<boolean>(false)
    const [subscribers, setSubscribers] = useState<Array<string>>([])
    const [changeLogId, setChangeLogId] = useState('')
    const [changelogTab, setChangelogTab] = useState('list-change')
    const [vulInfo, setVulInfo] = useState([
        0,
        0,
    ])
    const [fileList, setFileList] = useState<SrcFileList | undefined>()
    const [userIdentity, setUserIdentity] = useState<Awaited<ReturnType<typeof getAuthenticatedUserIdentity>> | null>(
        null,
    )

    useDocumentTitle(release?.name ? CommonUtils.formatDocumentTitle(release.name, release.version) : undefined)

    useEffect(() => {
        void (async () => {
            try {
                setUserIdentity(await getAuthenticatedUserIdentity())
            } catch {
                setUserIdentity(null)
            }
        })()
    }, [])

    useEffect(() => {
        if (!CommonUtils.isNullEmptyOrUndefinedArray(vulnerData)) {
            let numberOfCheckOrUnchecked = 0
            let numberOfIncorrect = 0
            vulnerData.forEach((vulnerability: LinkedVulnerability) => {
                const verificationState =
                    vulnerability.releaseVulnerabilityRelation.verificationStateInfo?.at(-1)?.verificationState
                if (
                    verificationState == VulnerabilitiesVerificationState.CHECKED ||
                    verificationState == VulnerabilitiesVerificationState.NOT_CHECKED
                ) {
                    numberOfCheckOrUnchecked++
                } else {
                    numberOfIncorrect++
                }
            })
            setVulInfo([
                numberOfCheckOrUnchecked,
                numberOfIncorrect,
            ])
        }
    }, [
        vulnerData,
    ])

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

    const fetchData = useCallback(async (url: string, signal?: AbortSignal) => {
        const response = await ApiUtils.GET(url, signal)
        if (response.status === StatusCodes.OK) {
            const data = (await response.json()) as ReleaseDetail &
                EmbeddedReleaseLinks &
                EmbeddedVulnerabilities &
                EmbeddedChangelogs
            return data
        } else if (response.status === StatusCodes.UNAUTHORIZED) {
            return dispatchSessionExpiredEvent()
        } else {
            return undefined
        }
    }, [])

    const getSubcribersEmail = (release: ReleaseDetail) => {
        return release._embedded['sw360:subscribers']
            ? Object.values(release._embedded['sw360:subscribers'].map((user: User) => user.email))
            : []
    }

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal
        setAssociatedComponentName('')
        setAssociatedComponent(undefined)
        setSuccessorComponent(undefined)

        void (async () => {
            try {
                const response = await ApiUtils.GET(`releases/${releaseId}`, signal)

                if (response.status === StatusCodes.NOT_FOUND) {
                    setReleaseExists(false)
                    const storedComponentId = window.sessionStorage.getItem(LAST_RELEASE_COMPONENT_ID_KEY)
                    const targetPath = storedComponentId ? `/components/detail/${storedComponentId}` : '/components'

                    redirectWithWarning(RELEASE_NOT_FOUND_WARNING_KEY, targetPath)
                    return
                }

                if (response.status === StatusCodes.UNAUTHORIZED) {
                    dispatchSessionExpiredEvent()
                    return
                }

                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }

                const release = (await response.json()) as ReleaseDetail
                setReleaseExists(true)
                setRelease(release)
                const associatedComponentId = release._links['sw360:component'].href.split('/').at(-1) ?? ''
                const [associatedComponentResponse, componentReleases, vulnerabilities] = await Promise.all([
                    ApiUtils.GET(`components/${associatedComponentId}`, signal),
                    fetchData(`components/${associatedComponentId}/releases`, signal),
                    fetchData(`releases/${releaseId}/vulnerabilities`, signal),
                ])
                if (associatedComponentResponse.status !== StatusCodes.OK) {
                    const err = (await associatedComponentResponse.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: associatedComponentResponse.status,
                    })
                }
                const associatedComponent = (await associatedComponentResponse.json()) as Component
                setAssociatedComponentName(associatedComponent.name)
                setAssociatedComponent(associatedComponent)
                window.sessionStorage.setItem(LAST_RELEASE_COMPONENT_ID_KEY, associatedComponentId)
                setSubscribers(getSubcribersEmail(release))
                setEmbeddedAttachments(release._embedded?.['sw360:attachments'] ?? [])

                if (componentReleases) {
                    setReleasesSameComponent(
                        componentReleases['_embedded']['sw360:releaseLinks']
                            .slice()
                            .sort((left, right) => left.version.localeCompare(right.version)),
                    )
                }

                if (
                    vulnerabilities &&
                    !CommonUtils.isNullOrUndefined(vulnerabilities['_embedded']) &&
                    !CommonUtils.isNullOrUndefined(vulnerabilities['_embedded']['sw360:vulnerabilityDTOes'])
                ) {
                    setVulnerData(vulnerabilities['_embedded']['sw360:vulnerabilityDTOes'])
                } else {
                    setVulnerData([])
                }
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        fetchData,
        releaseId,
    ])

    useEffect(() => {
        const successorComponentId = associatedComponent?.successorComponentId
        if (!associatedComponent?.deprecated || !successorComponentId) {
            setSuccessorComponent(undefined)
            return
        }

        const controller = new AbortController()
        void (async () => {
            try {
                const response = await ApiUtils.GET(`components/${successorComponentId}`, controller.signal)
                if (response.status !== StatusCodes.OK) {
                    const error = (await response.json()) as ErrorDetails
                    throw new ApiError(error.message, {
                        status: response.status,
                    })
                }
                setSuccessorComponent((await response.json()) as Component)
            } catch (error) {
                if (!controller.signal.aborted) ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        associatedComponent,
    ])

    useEffect(() => {
        if (releaseExists !== true) {
            return
        }

        const controller = new AbortController()
        const signal = controller.signal

        void (async () => {
            try {
                const response = await ApiUtils.GET(`releases/${releaseId}/licenseFileList`, signal)
                if (response.status !== StatusCodes.OK) {
                    if (response.status === StatusCodes.CONFLICT || response.status === StatusCodes.NOT_FOUND) return
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }

                const fileData = (await response.json()) as SrcFileList
                setFileList(fileData)
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        releaseId,
        releaseExists,
    ])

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
        if (releaseExists !== true) {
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
                    `changelog/document/${releaseId}`,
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
        releaseId,
        releaseExists,
    ])

    const downloadBundle = async () => {
        await DownloadService.download(
            `${DocumentTypes.RELEASE}/${releaseId}/attachments/download`,
            'AttachmentBundle.zip',
        )
    }

    const updateNeedsCleanup = async (needsCleanup: boolean) => {
        setSavingNeedsCleanup(true)
        try {
            const response = await ApiUtils.PATCH(`releases/${releaseId}`, {
                needsCleanup,
            })
            if (response.status === StatusCodes.ACCEPTED) {
                MessageService.info(t('Moderation request is created'))
                return
            }
            if (response.status !== StatusCodes.OK) {
                throw new ApiError(t('Something went wrong'), {
                    status: response.status,
                })
            }
            const updatedRelease = (await response.json()) as ReleaseDetail
            if (updatedRelease.needsCleanup !== needsCleanup) {
                throw new ApiError(t('Something went wrong'))
            }
            setRelease((current) =>
                current
                    ? {
                          ...current,
                          needsCleanup: updatedRelease.needsCleanup,
                      }
                    : current,
            )
        } catch (error) {
            ApiUtils.reportError(error)
        } finally {
            setSavingNeedsCleanup(false)
        }
    }

    const handleSubcriptions = async () => {
        await ApiUtils.POST(`releases/${releaseId}/subscriptions`, {})
        fetchData(`releases/${releaseId}`)
            .then((release) => {
                if (release === undefined) return
                setRelease(release)
                setSubscribers(getSubcribersEmail(release))
            })
            .catch((e) => console.error(e))
    }

    const isUserSubscribed = () => {
        const email = userIdentity?.email
        return email !== undefined && subscribers.includes(email)
    }

    const headerButtons = {
        'Edit release': {
            link: `/components/editRelease/${releaseId}`,
            type: 'primary',
            name: t('Edit release'),
            disable: userIdentity?.userGroup === UserGroupType.SECURITY_USER,
        },
        'Link To Project': {
            link: '',
            type: 'secondary',
            onClick: () => {
                setLinkProjectModalShow(true)
            },
            name: t('Link To Project'),
            disable: userIdentity?.userGroup === UserGroupType.SECURITY_USER,
        },
        Merge: {
            link: `/components/releases/detail/${releaseId}/merge`,
            type: 'secondary',
            name: t('Merge'),
            hidden:
                userIdentity?.userGroup === UserGroupType.SECURITY_USER ||
                userIdentity?.userGroup === UserGroupType.USER,
        },
        Subscribe: {
            link: '',
            type: isUserSubscribed() ? 'outline-danger' : 'outline-success',
            name: isUserSubscribed() ? t('Unsubscribe') : t('Subscribe'),
            onClick: handleSubcriptions,
        },
    }

    const param = useParams()
    const locale = (param.locale as string) || 'en'
    const componentsPath = `/${locale}/components`
    const componentName = associatedComponentName

    return (
        release && (
            <>
                <LinkReleaseToProjectModal
                    show={linkProjectModalShow}
                    setShow={setLinkProjectModalShow}
                    releaseId={releaseId}
                />
                <Breadcrumb className='container page-content'>
                    <Breadcrumb.Item
                        linkAs={Link}
                        href={componentsPath}
                    >
                        {t('Components')}
                    </Breadcrumb.Item>
                    <Breadcrumb.Item
                        linkAs={Link}
                        href={`${componentsPath}/detail/${release._links['sw360:component'].href.split('/').at(-1)}`}
                    >
                        {componentName}
                    </Breadcrumb.Item>
                    <Breadcrumb.Item active>{`${release.name} (${release.version})`}</Breadcrumb.Item>
                </Breadcrumb>
                <div className='container page-content'>
                    <Tab.Container
                        activeKey={activeKey}
                        onSelect={(k) => handleSelect(k)}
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
                                    {isSPDXFeatureEnabled && (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps(ReleaseTabIds.SPDX_DOCUMENT)}
                                        >
                                            <div className='my-2'>{t('SPDX Document')}</div>
                                        </ListGroup.Item>
                                    )}
                                    {showLinkedReleases && (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps(ReleaseTabIds.LINKED_RELEASES)}
                                        >
                                            <div className='my-2'>{t('Linked Releases')}</div>
                                        </ListGroup.Item>
                                    )}
                                    {isPackageFeatureEnabled && (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps(ReleaseTabIds.LINKED_PACKAGES)}
                                        >
                                            <div className='my-2'>{t('Linked Packages')}</div>
                                        </ListGroup.Item>
                                    )}
                                    <ListGroup.Item
                                        action
                                        {...sidebarTabLinkProps(ReleaseTabIds.CLEARING_DETAILS)}
                                    >
                                        <div className='my-2'>{t('Clearing Details')}</div>
                                    </ListGroup.Item>
                                    <ListGroup.Item
                                        action
                                        {...sidebarTabLinkProps(ReleaseTabIds.ECC_DETAILS)}
                                    >
                                        <div className='my-2'>
                                            {t('ECC Details')}{' '}
                                            <span className={release.eccInformation?.eccStatus ?? ''}></span>
                                        </div>
                                    </ListGroup.Item>
                                    <ListGroup.Item
                                        action
                                        {...sidebarTabLinkProps(CommonTabIds.ATTACHMENTS)}
                                    >
                                        <div className='my-2'>{t('Attachments')}</div>
                                    </ListGroup.Item>
                                    {release.componentType === 'COTS' && (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps(ReleaseTabIds.COMMERCIAL_DETAILS)}
                                        >
                                            <div className='my-2'>{t('Commercial Details')}</div>
                                        </ListGroup.Item>
                                    )}
                                    <ListGroup.Item
                                        action
                                        {...sidebarTabLinkProps(CommonTabIds.VULNERABILITIES)}
                                    >
                                        <div className='my-2'>
                                            {t('Vulnerabilities')}{' '}
                                            <span
                                                id='numberOfVulnerabilitiesDiv'
                                                className='badge badge-light'
                                            >
                                                {`${vulInfo?.[0] ?? 0} + ${vulInfo?.[1] ?? 0}`}
                                            </span>
                                        </div>
                                    </ListGroup.Item>
                                    <ListGroup.Item
                                        action
                                        {...sidebarTabLinkProps(CommonTabIds.CHANGE_LOG)}
                                    >
                                        <div className='my-2'>{t('Change Log')}</div>
                                    </ListGroup.Item>
                                </ListGroup>
                            </Col>
                            <Col className='me-3 ms-2'>
                                <Row>
                                    <Col
                                        className='col-auto ps-0 btn-group'
                                        role='group'
                                    >
                                        <Dropdown>
                                            <Dropdown.Toggle variant='primary'>
                                                <span
                                                    className={`badge-circle ${release.clearingState ?? 'NEW'}`}
                                                ></span>
                                                {`${t('Version')} ${release.version}`}
                                            </Dropdown.Toggle>
                                            <Dropdown.Menu>
                                                {Object.entries(releasesSameComponent).map(
                                                    ([index, item]: [
                                                        string,
                                                        ReleaseLink,
                                                    ]) => (
                                                        <Dropdown.Item
                                                            key={index}
                                                            onClick={(event) => {
                                                                event.stopPropagation()
                                                                router.push(`/components/releases/detail/${item.id}`)
                                                            }}
                                                        >
                                                            <span
                                                                className={`badge-circle ${item.clearingState ?? 'NEW'}`}
                                                            ></span>
                                                            {`${t('Version')} ${item.version}`}
                                                        </Dropdown.Item>
                                                    ),
                                                )}
                                            </Dropdown.Menu>
                                        </Dropdown>
                                    </Col>
                                    <Col>
                                        <PageButtonHeader
                                            title={`${release.name} ${release.version}`}
                                            buttons={headerButtons}
                                        >
                                            {activeKey === CommonTabIds.ATTACHMENTS &&
                                                embeddedAttachments.length > 0 && (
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
                                                        className={`nav-item nav-link ${changelogTab === 'view-log' ? 'active' : ''}`}
                                                        onClick={() => {
                                                            if (changelogTab !== '') {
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
                                    </Col>
                                </Row>
                                {associatedComponent?.deprecated && (
                                    <Alert
                                        className='my-3'
                                        variant='warning'
                                        role='status'
                                    >
                                        <strong>{t('Deprecated')}</strong>
                                        {associatedComponent.successorComponentId && (
                                            <>
                                                {': '}
                                                {t('Alternative component')}:{' '}
                                                {successorComponent ? (
                                                    <Link
                                                        className='text-link'
                                                        href={`/${locale}/components/detail/${successorComponent.id}`}
                                                    >
                                                        {successorComponent.name}
                                                    </Link>
                                                ) : (
                                                    t('Loading')
                                                )}
                                            </>
                                        )}
                                    </Alert>
                                )}
                                <div className='my-3'>
                                    <FlagSwitch
                                        id='release-needs-cleanup'
                                        label={t('Needs Cleanup')}
                                        checked={release.needsCleanup ?? false}
                                        disabled={
                                            userIdentity?.userGroup !== UserGroupType.CLEARING_ADMIN ||
                                            savingNeedsCleanup
                                        }
                                        onChange={(checked) => void updateNeedsCleanup(checked)}
                                    />
                                </div>
                                <Row>
                                    <Tab.Content>
                                        <Tab.Pane eventKey={CommonTabIds.SUMMARY}>
                                            <Summary
                                                release={release}
                                                releaseId={releaseId}
                                                fileList={fileList}
                                            />
                                        </Tab.Pane>
                                        {isSPDXFeatureEnabled && (
                                            <Tab.Pane eventKey={ReleaseTabIds.SPDX_DOCUMENT}>
                                                <SPDXDocumentTab releaseId={releaseId} />
                                            </Tab.Pane>
                                        )}
                                        {showLinkedReleases && (
                                            <Tab.Pane eventKey={ReleaseTabIds.LINKED_RELEASES}>
                                                <LinkedReleases releaseId={releaseId} />
                                            </Tab.Pane>
                                        )}
                                        {isPackageFeatureEnabled && (
                                            <Tab.Pane eventKey={ReleaseTabIds.LINKED_PACKAGES}>
                                                <LinkedPackagesTab releaseId={releaseId} />
                                            </Tab.Pane>
                                        )}
                                        <Tab.Pane eventKey={ReleaseTabIds.CLEARING_DETAILS}>
                                            <ClearingDetails
                                                release={release}
                                                releaseId={releaseId}
                                                embeddedAttachments={embeddedAttachments}
                                            />
                                        </Tab.Pane>
                                        <Tab.Pane eventKey={ReleaseTabIds.ECC_DETAILS}>
                                            <ECCDetails release={release} />
                                        </Tab.Pane>
                                        <Tab.Pane eventKey={CommonTabIds.ATTACHMENTS}>
                                            <Attachments
                                                documentId={releaseId}
                                                documentType={DocumentTypes.RELEASE}
                                            />
                                        </Tab.Pane>
                                        {release.componentType === 'COTS' && (
                                            <Tab.Pane eventKey={ReleaseTabIds.COMMERCIAL_DETAILS}>
                                                <CommercialDetails
                                                    costDetails={release._embedded['sw360:cotsDetail']}
                                                />
                                            </Tab.Pane>
                                        )}
                                        <Tab.Pane eventKey={CommonTabIds.VULNERABILITIES}>
                                            <ComponentVulnerabilities vulnerData={vulnerData} />
                                        </Tab.Pane>
                                        <Tab.Pane eventKey={CommonTabIds.CHANGE_LOG}>
                                            <div className='col'>
                                                <div
                                                    className='row'
                                                    hidden={changelogTab != 'list-change' ? true : false}
                                                >
                                                    <ChangeLogList
                                                        setChangeLogId={setChangeLogId}
                                                        documentId={releaseId}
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
                                                            changeLogList.filter(
                                                                (d: Changelogs) => d.id === changeLogId,
                                                            )[0]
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
    )
}

export default DetailOverview
