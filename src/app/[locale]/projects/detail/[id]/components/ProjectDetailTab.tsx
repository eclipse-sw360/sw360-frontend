// Copyright (C) Siemens AG, 2023-2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Breadcrumb, ShowInfoOnHover } from 'next-sw360'
import { Dispatch, type JSX, SetStateAction, useEffect, useState } from 'react'
import { Button, Col, Dropdown, ListGroup, Row, Spinner, Tab } from 'react-bootstrap'
import Attachments from '@/components/Attachments/Attachments'
import LinkProjectsModal from '@/components/sw360/LinkedProjectsModal/LinkProjectsModal'
import SidebarCountBadge from '@/components/sw360/SidebarCountBadge'
import { UiCustomizationTarget } from '@/components/sw360/UiCustomization/UiCustomization'
import { useConfigKeyValue, useUiCustomization } from '@/contexts'
import { PROJECT_NOT_FOUND_WARNING_KEY, redirectWithWarning, useDocumentTitle } from '@/hooks'
import {
    ActionType,
    AdministrationDataType,
    ClearingDetailsCount,
    ConfigKeys,
    ErrorDetails,
    LinkedProjectData,
    PROJECT_UI_CUSTOMIZATION_IDS,
    Project,
    ProjectDetailTabCounts,
    ProjectPayload,
    ProjectRelationship,
    SummaryDataType,
    UserGroupPriority,
    UserGroupType,
} from '@/object-types'
import MessageService from '@/services/message.service'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { getAuthenticatedUserIdentity } from '@/utils/api/authenticatedUser.util'
import { sidebarTabLinkProps } from '@/utils/sidebarTab.utils'
import ImportSBOMMetadata from '../../../../../../object-types/cyclonedx/ImportSBOMMetadata'
import ImportSBOMModal from '../../../components/ImportSBOMModal'
import Obligations from '../../../components/Obligations/Obligations'
import Administration from './Administration'
import AttachmentUsages from './AttachmentUsages'
import ChangeLog from './Changelog'
import EccDetails from './Ecc'
import ExportProjectSbomModal from './ExportProjectSbomModal'
import LicenseClearing from './LicenseClearing'
import LinkedPackagesTab from './LinkedPackagesTab'
import ProjectVulnerabilities from './ProjectVulnerabilities'
import Summary from './Summary'
import VulnerabilityTrackingStatusComponent from './VulnerabilityTrackingStatus'

export default function ViewProjects({ projectId }: { projectId: string }): JSX.Element {
    const t = useTranslations('default')
    const { customizations, isCustomizing } = useUiCustomization()
    const isPackageFeatureEnabled = useConfigKeyValue(ConfigKeys.IS_PACKAGE_PORTLET_ENABLED) === 'true'
    const [summaryData, setSummaryData] = useState<SummaryDataType | undefined>(undefined)
    const [projectExists, setProjectExists] = useState<boolean | null>(null)
    const [clearingDetailCount, setClearingDetailCount] = useState<ClearingDetailsCount | undefined>()
    const [obligationsTotal, setObligationsTotal] = useState<number>(0)
    const [obligationsNonOpenCount, setObligationsNonOpenCount] = useState<number>(0)
    const [obligationsLoading, setObligationsLoading] = useState<boolean>(false)
    const [eccClassifiedCount, setEccClassifiedCount] = useState<number>(0)
    const [eccOpenCount, setEccOpenCount] = useState<number>(0)
    const [eccLoading, setEccLoading] = useState<boolean>(false)
    const [vulnerabilitiesTotal, setVulnerabilitiesTotal] = useState<number>(0)
    const [vulnerabilitiesRatedCount, setVulnerabilitiesRatedCount] = useState<number>(0)
    const [vulnerabilitiesLoading, setVulnerabilitiesLoading] = useState<boolean>(false)
    const [administrationData, setAdministrationData] = useState<AdministrationDataType | undefined>(undefined)
    const [show, setShow] = useState(false)
    const router = useRouter()
    const searchParams = useSearchParams()
    const DEFAULT_ACTIVE_TAB = 'summary'
    const [activeKey, setActiveKey] = useState(DEFAULT_ACTIVE_TAB)
    const [projectPayload, setProjectPayload] = useState<ProjectPayload>()
    const [showExportProjectSbomModal, setShowExportProjectSbomModal] = useState<boolean>(false)
    const sbomImportExportAccessUserRole = useConfigKeyValue(ConfigKeys.SBOM_IMPORT_EXPORT_ACCESS_USER_ROLE)
    const TABS = [
        'summary',
        'administration',
        'licenseClearing',
        'obligations',
        'ecc',
        'vulnerabilityTrackingStatus',
        'eventKey',
        'attachmentUsages',
        'vulnerabilities',
        'attachments',
        'changeLog',
        ...(isPackageFeatureEnabled
            ? [
                  'linkedPackages',
              ]
            : []),
    ]
    const tabCustomizationIds: Record<string, string> = {
        summary: PROJECT_UI_CUSTOMIZATION_IDS.detail.summaryTab,
        administration: PROJECT_UI_CUSTOMIZATION_IDS.detail.administrationTab,
        licenseClearing: PROJECT_UI_CUSTOMIZATION_IDS.detail.licenseClearingTab,
        linkedPackages: PROJECT_UI_CUSTOMIZATION_IDS.detail.linkedPackagesTab,
        obligations: PROJECT_UI_CUSTOMIZATION_IDS.detail.obligationsTab,
        ecc: PROJECT_UI_CUSTOMIZATION_IDS.detail.eccTab,
        vulnerabilityTrackingStatus: PROJECT_UI_CUSTOMIZATION_IDS.detail.vulnerabilityTrackingStatusTab,
        attachments: PROJECT_UI_CUSTOMIZATION_IDS.detail.attachmentsTab,
        attachmentUsages: PROJECT_UI_CUSTOMIZATION_IDS.detail.attachmentUsagesTab,
        vulnerabilities: PROJECT_UI_CUSTOMIZATION_IDS.detail.vulnerabilitiesTab,
        changeLog: PROJECT_UI_CUSTOMIZATION_IDS.detail.changeLogTab,
    }
    const visibleTabs = TABS.filter(
        (tab) => isCustomizing || customizations.elements[tabCustomizationIds[tab]]?.hidden !== true,
    )
    const fallbackTab = visibleTabs.find((tab) => tab !== 'eventKey') ?? DEFAULT_ACTIVE_TAB
    const [importSBOMMetadata, setImportSBOMMetadata] = useState<ImportSBOMMetadata>({
        show: false,
        importType: 'CycloneDx',
    })
    const normalizedSbomImportExportAccessUserRole: UserGroupType =
        sbomImportExportAccessUserRole && sbomImportExportAccessUserRole in UserGroupType
            ? (sbomImportExportAccessUserRole as UserGroupType)
            : UserGroupType.VIEWER
    const [userIdentity, setUserIdentity] = useState<Awaited<ReturnType<typeof getAuthenticatedUserIdentity>> | null>(
        null,
    )

    useDocumentTitle(
        summaryData?.name ? CommonUtils.formatDocumentTitle(summaryData.name, summaryData.version) : undefined,
    )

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
        let tab = searchParams.get('tab')
        if (tab === null || visibleTabs.indexOf(tab) === -1) {
            tab = fallbackTab
        }
        setActiveKey(tab)
    }, [
        searchParams,
        fallbackTab,
        visibleTabs,
    ])

    const handleSelect = (key: string | null) => {
        setActiveKey(key ?? DEFAULT_ACTIVE_TAB)
        router.push(`?tab=${key}`)
    }

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal

        void (async () => {
            try {
                const projectResponse = await ApiUtils.GET(`projects/${projectId}`, signal)
                if (projectResponse.status === StatusCodes.NOT_FOUND) {
                    setProjectExists(false)
                    redirectWithWarning(PROJECT_NOT_FOUND_WARNING_KEY, '/projects')
                    return
                }
                if (projectResponse.status !== StatusCodes.OK) {
                    const err = (await projectResponse.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: projectResponse.status,
                    })
                }
                setProjectExists(true)
                const project = (await projectResponse.json()) as Project

                const response = await ApiUtils.GET(`projects/${projectId}/summaryAdministration`, signal)
                if (response.status === StatusCodes.NOT_FOUND) {
                    redirectWithWarning(PROJECT_NOT_FOUND_WARNING_KEY, '/projects')
                    return
                }
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }

                const data = (await response.json()) as SummaryDataType | AdministrationDataType

                setSummaryData(data as SummaryDataType)
                setAdministrationData(data as AdministrationDataType)

                const ob = {} as {
                    [k: string]: LinkedProjectData
                }
                project._embedded?.['sw360:projects']?.map((p) => {
                    ob[p?.id ?? ''] = {
                        enableSvm: p.enableSvm ?? false,
                        name: p.name ?? '',
                        projectRelationship:
                            project.linkedProjects?.filter((pr) => pr.project.split('/').at(-1) === p.id)?.[0]
                                ?.relation ?? ProjectRelationship.CONTAINED,
                        version: p.version ?? '',
                    }
                })
                setProjectPayload({
                    id: projectId,
                    name: project.name ?? '',
                    version: project.version ?? '',
                    linkedProjects: ob,
                })
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [
        projectId,
    ])

    useEffect(() => {
        if (projectExists !== true) {
            return
        }

        const controller = new AbortController()
        const signal = controller.signal
        void (async () => {
            try {
                const response = await ApiUtils.GET(`projects/${projectId}/clearingDetailsCount`, signal)
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }
                const data = (await response.json()) as ClearingDetailsCount
                setClearingDetailCount(data)
            } catch (error: unknown) {
                ApiUtils.reportError(error)
            }
        })()
        return () => controller.abort()
    }, [
        projectId,
        projectExists,
    ])

    const checkUpdateEligibility = async (projectId: string) => {
        const url = CommonUtils.createUrlWithParams(`moderationrequest/validate`, {
            entityType: 'PROJECT',
            entityId: projectId,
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

    const preRequisite = async () => {
        try {
            const isEligible = await checkUpdateEligibility(projectId)
            if (isEligible === 'OK' || isEligible === 'ACCEPTED') {
                handleEditProject(projectId)
            }
        } catch (error) {
            ApiUtils.reportError(error)
        }
    }

    const handleEditProject = (projectId: string) => {
        router.push(`/projects/edit/${projectId}?tab=${activeKey}`)
    }

    useEffect(() => {
        if (projectExists !== true) {
            return
        }

        const controller = new AbortController()
        const signal = controller.signal

        const fetchCounts = async () => {
            setObligationsLoading(true)
            setEccLoading(true)
            setVulnerabilitiesLoading(true)
            try {
                const response = await ApiUtils.GET(`projects/${projectId}/tabCounts`, signal)
                const body = (await response.json().catch(() => ({}))) as ProjectDetailTabCounts | ErrorDetails

                if (response.status !== StatusCodes.OK) {
                    throw new ApiError(('message' in body ? body.message : undefined) ?? `Status ${response.status}`, {
                        status: response.status,
                    })
                }

                const data = body as ProjectDetailTabCounts
                setObligationsTotal(data.obligationCount)
                setObligationsNonOpenCount(data.obligationNonOpenCount)
                setEccClassifiedCount(Math.max(0, data.eccClassifiedCount))
                setEccOpenCount(Math.max(0, data.eccOpenCount))
                setVulnerabilitiesTotal(Math.max(0, data.vulnerabilityCount))
                setVulnerabilitiesRatedCount(Math.max(0, data.vulnerabilityRatedCount))
            } catch (error) {
                ApiUtils.reportError(error)
            } finally {
                setObligationsLoading(false)
                setEccLoading(false)
                setVulnerabilitiesLoading(false)
            }
        }

        void fetchCounts()
        return () => controller.abort()
    }, [
        projectId,
        projectExists,
    ])

    const isVulnerabilitiesDisplayEnabled = summaryData?.enableVulnerabilitiesDisplay ?? false

    const vulnerabilitiesBadgeClassName = !isVulnerabilitiesDisplayEnabled
        ? 'obligations-badge'
        : vulnerabilitiesRatedCount === vulnerabilitiesTotal && vulnerabilitiesTotal > 0
          ? 'obligations-badge--success'
          : vulnerabilitiesRatedCount === 0
            ? 'obligations-badge--danger'
            : 'obligations-badge'

    const vulnerabilitiesCountValue = isVulnerabilitiesDisplayEnabled
        ? `${vulnerabilitiesRatedCount} / ${vulnerabilitiesTotal}`
        : '?/?'

    const eccClosedCount = Math.max(0, eccClassifiedCount - eccOpenCount)
    const eccBadgeClassName =
        eccOpenCount > 0
            ? 'obligations-badge--danger'
            : eccClassifiedCount > 0
              ? 'obligations-badge--success'
              : 'obligations-badge'

    const eccCountValue = `${eccClosedCount} / ${eccClassifiedCount}`

    const obligationsBadgeClassName =
        obligationsNonOpenCount === 0
            ? 'obligations-badge--danger'
            : obligationsTotal === obligationsNonOpenCount
              ? 'obligations-badge--success'
              : 'obligations-badge'

    return (
        <>
            <ImportSBOMModal
                importSBOMMetadata={importSBOMMetadata}
                setImportSBOMMetadata={setImportSBOMMetadata}
            />
            <ExportProjectSbomModal
                show={showExportProjectSbomModal}
                setShow={setShowExportProjectSbomModal}
                projectId={projectId}
                projectName={summaryData?.name}
                projectVersion={summaryData?.version}
            />
            {projectPayload && (
                <LinkProjectsModal
                    show={show}
                    setShow={setShow}
                    projectPayload={projectPayload}
                    setProjectPayload={setProjectPayload as Dispatch<SetStateAction<ProjectPayload>>}
                    mode='UPDATE'
                />
            )}
            {summaryData?.name ? (
                <Breadcrumb
                    name={`${summaryData.name}${
                        CommonUtils.isNullEmptyOrUndefinedString(summaryData.version) ? '' : ` (${summaryData.version})`
                    }`}
                />
            ) : (
                <Breadcrumb name={' '} />
            )}
            <div className='container page-content'>
                <Tab.Container
                    activeKey={activeKey}
                    onSelect={(k) => handleSelect(k)}
                    mountOnEnter={true}
                    unmountOnExit={true}
                >
                    <Row>
                        <Col
                            sm='auto'
                            className='me-3'
                        >
                            <ListGroup>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.summaryTab}
                                    defaultLabel={t('Summary')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('summary')}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.administrationTab}
                                    defaultLabel={t('Administration')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('administration')}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.licenseClearingTab}
                                    defaultLabel={t('License Clearing')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('licenseClearing')}
                                            hidden={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                {isPackageFeatureEnabled && (
                                    <UiCustomizationTarget
                                        id={PROJECT_UI_CUSTOMIZATION_IDS.detail.linkedPackagesTab}
                                        defaultLabel={t('Linked Packages')}
                                        layout='block'
                                    >
                                        {(label) => (
                                            <ListGroup.Item
                                                action
                                                {...sidebarTabLinkProps('linkedPackages')}
                                            >
                                                <div className='my-2'>{label}</div>
                                            </ListGroup.Item>
                                        )}
                                    </UiCustomizationTarget>
                                )}
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.obligationsTab}
                                    defaultLabel={t('Obligations')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('obligations')}
                                            hidden={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                        >
                                            <SidebarCountBadge
                                                badgeClassName={obligationsBadgeClassName}
                                                countId='obligationsCount'
                                                isLoading={obligationsLoading}
                                                label={label}
                                                value={`${obligationsNonOpenCount} / ${obligationsTotal}`}
                                            />
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.eccTab}
                                    defaultLabel={t('ECC')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('ecc')}
                                            hidden={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                        >
                                            <SidebarCountBadge
                                                badgeClassName={eccBadgeClassName}
                                                countId='eccCount'
                                                isLoading={eccLoading}
                                                label={label}
                                                value={eccCountValue}
                                            />
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.vulnerabilityTrackingStatusTab}
                                    defaultLabel={t('Vulnerability Tracking Status')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('vulnerabilityTrackingStatus')}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.attachmentsTab}
                                    defaultLabel={t('Attachments')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('attachments')}
                                            hidden={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.attachmentUsagesTab}
                                    defaultLabel={t('Attachment Usages')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('attachmentUsages')}
                                            hidden={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.vulnerabilitiesTab}
                                    defaultLabel={t('Vulnerabilities')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('vulnerabilities')}
                                        >
                                            <SidebarCountBadge
                                                badgeClassName={vulnerabilitiesBadgeClassName}
                                                countId='vulnerabilitiesCount'
                                                isLoading={vulnerabilitiesLoading}
                                                label={label}
                                                value={vulnerabilitiesCountValue}
                                            />
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                                <UiCustomizationTarget
                                    id={PROJECT_UI_CUSTOMIZATION_IDS.detail.changeLogTab}
                                    defaultLabel={t('Change Log')}
                                    layout='block'
                                >
                                    {(label) => (
                                        <ListGroup.Item
                                            action
                                            {...sidebarTabLinkProps('changeLog')}
                                            hidden={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                        >
                                            <div className='my-2'>{label}</div>
                                        </ListGroup.Item>
                                    )}
                                </UiCustomizationTarget>
                            </ListGroup>
                        </Col>
                        <Col className='ps-2 me-3'>
                            <Row className='d-flex justify-content-between'>
                                <Col lg={6}>
                                    <Row>
                                        <UiCustomizationTarget
                                            id={PROJECT_UI_CUSTOMIZATION_IDS.detail.editProject}
                                            defaultLabel={t('Edit Project')}
                                        >
                                            {(label) => (
                                                <Button
                                                    variant='primary'
                                                    className='me-2 col-auto'
                                                    onClick={() => void preRequisite()}
                                                    disabled={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                                >
                                                    {label}
                                                </Button>
                                            )}
                                        </UiCustomizationTarget>
                                        <UiCustomizationTarget
                                            id={PROJECT_UI_CUSTOMIZATION_IDS.detail.linkProjects}
                                            defaultLabel={t('Link to Projects')}
                                        >
                                            {(label) => (
                                                <Button
                                                    variant='secondary'
                                                    className='col-auto'
                                                    onClick={() => setShow(true)}
                                                    disabled={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                                >
                                                    {label}
                                                </Button>
                                            )}
                                        </UiCustomizationTarget>
                                        {userIdentity?.userGroup &&
                                            UserGroupPriority[userIdentity.userGroup] <=
                                                UserGroupPriority[normalizedSbomImportExportAccessUserRole] && (
                                                <>
                                                    <UiCustomizationTarget
                                                        id={PROJECT_UI_CUSTOMIZATION_IDS.detail.importSbom}
                                                        defaultLabel={t('Import SBOM')}
                                                    >
                                                        {(label) => (
                                                            <Dropdown className='col-auto'>
                                                                <Dropdown.Toggle
                                                                    variant='dark'
                                                                    id='importSBOM'
                                                                    className='px-2'
                                                                >
                                                                    {label}
                                                                </Dropdown.Toggle>
                                                                <Dropdown.Menu>
                                                                    <UiCustomizationTarget
                                                                        id={
                                                                            PROJECT_UI_CUSTOMIZATION_IDS.detail
                                                                                .importReplace
                                                                        }
                                                                        defaultLabel={t(
                                                                            'replace existing releases and packages',
                                                                        )}
                                                                    >
                                                                        {(itemLabel) => (
                                                                            <Dropdown.Item
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    setImportSBOMMetadata({
                                                                                        importType: 'CycloneDx',
                                                                                        show: true,
                                                                                        projectId: projectId,
                                                                                        doNotReplace: false,
                                                                                    })
                                                                                }}
                                                                            >
                                                                                <span
                                                                                    style={{
                                                                                        display: 'inline-flex',
                                                                                        alignItems: 'center',
                                                                                        gap: '6px',
                                                                                    }}
                                                                                >
                                                                                    {itemLabel}
                                                                                    <ShowInfoOnHover
                                                                                        text={t(
                                                                                            'This will remove all current releases and packages and replace them with data from the SBOM',
                                                                                        )}
                                                                                    />
                                                                                </span>
                                                                            </Dropdown.Item>
                                                                        )}
                                                                    </UiCustomizationTarget>
                                                                    <UiCustomizationTarget
                                                                        id={
                                                                            PROJECT_UI_CUSTOMIZATION_IDS.detail
                                                                                .importAdd
                                                                        }
                                                                        defaultLabel={t(
                                                                            'Add new releases and packages',
                                                                        )}
                                                                    >
                                                                        {(itemLabel) => (
                                                                            <Dropdown.Item
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    setImportSBOMMetadata({
                                                                                        importType: 'CycloneDx',
                                                                                        show: true,
                                                                                        projectId: projectId,
                                                                                        doNotReplace: true,
                                                                                    })
                                                                                }}
                                                                            >
                                                                                <span
                                                                                    style={{
                                                                                        display: 'inline-flex',
                                                                                        alignItems: 'center',
                                                                                        gap: '6px',
                                                                                    }}
                                                                                >
                                                                                    {itemLabel}
                                                                                    <ShowInfoOnHover
                                                                                        text={t(
                                                                                            'Adds new data from the SBOM without modifying existing releases and packages',
                                                                                        )}
                                                                                    />
                                                                                </span>
                                                                            </Dropdown.Item>
                                                                        )}
                                                                    </UiCustomizationTarget>
                                                                </Dropdown.Menu>
                                                            </Dropdown>
                                                        )}
                                                    </UiCustomizationTarget>
                                                    <UiCustomizationTarget
                                                        id={PROJECT_UI_CUSTOMIZATION_IDS.detail.exportSbom}
                                                        defaultLabel={t('Export SBOM')}
                                                    >
                                                        {(label) => (
                                                            <Dropdown className='col-auto'>
                                                                <Dropdown.Toggle
                                                                    variant='dark'
                                                                    id='exportSBOM'
                                                                    className='px-2'
                                                                >
                                                                    {label}
                                                                </Dropdown.Toggle>
                                                                <Dropdown.Menu>
                                                                    <UiCustomizationTarget
                                                                        id={
                                                                            PROJECT_UI_CUSTOMIZATION_IDS.detail
                                                                                .exportCycloneDx
                                                                        }
                                                                        defaultLabel={t('CycloneDX')}
                                                                    >
                                                                        {(itemLabel) => (
                                                                            <Dropdown.Item
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation()
                                                                                    setShowExportProjectSbomModal(true)
                                                                                }}
                                                                            >
                                                                                {itemLabel}
                                                                            </Dropdown.Item>
                                                                        )}
                                                                    </UiCustomizationTarget>
                                                                </Dropdown.Menu>
                                                            </Dropdown>
                                                        )}
                                                    </UiCustomizationTarget>
                                                </>
                                            )}
                                    </Row>
                                </Col>
                                <Col
                                    lg={5}
                                    className='text-truncate buttonheader-title me-3'
                                >
                                    <div className='d-flex justify-content-end align-items-center gap-2'>
                                        {summaryData && `${summaryData.name} (${summaryData.version})`}
                                    </div>
                                </Col>
                            </Row>
                            <Row className='mt-3'>
                                <Tab.Content>
                                    <Tab.Pane eventKey='summary'>
                                        {!summaryData ? (
                                            <div
                                                className='col-12'
                                                style={{
                                                    textAlign: 'center',
                                                }}
                                            >
                                                <Spinner className='spinner' />
                                            </div>
                                        ) : (
                                            <Summary summaryData={summaryData} />
                                        )}
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='administration'>
                                        {!administrationData ? (
                                            <div
                                                className='col-12'
                                                style={{
                                                    textAlign: 'center',
                                                }}
                                            >
                                                <Spinner className='spinner' />
                                            </div>
                                        ) : (
                                            <Administration
                                                data={administrationData}
                                                clearingDetailCount={clearingDetailCount}
                                            />
                                        )}
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='licenseClearing'>
                                        {summaryData && administrationData && (
                                            <LicenseClearing
                                                projectId={projectId}
                                                projectName={summaryData.name}
                                                projectVersion={summaryData.version ?? ''}
                                                clearingRequestId={summaryData.clearingRequestId ?? ''}
                                                businessUnit={summaryData.businessUnit ?? ''}
                                                clearingState={summaryData.clearingState ?? ''}
                                                visibility={summaryData.visibility}
                                            />
                                        )}
                                    </Tab.Pane>
                                    {isPackageFeatureEnabled && (
                                        <Tab.Pane eventKey='linkedPackages'>
                                            <LinkedPackagesTab projectId={projectId} />
                                        </Tab.Pane>
                                    )}
                                    <Tab.Pane eventKey='obligations'>
                                        <Obligations
                                            projectId={projectId}
                                            actionType={ActionType.DETAIL}
                                        />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='ecc'>
                                        {summaryData && (
                                            <EccDetails
                                                projectId={projectId}
                                                projectName={summaryData.name}
                                                projectVersion={summaryData.version ?? ''}
                                            />
                                        )}
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='vulnerabilityTrackingStatus'>
                                        {summaryData && (
                                            <VulnerabilityTrackingStatusComponent
                                                projectData={{
                                                    id: projectId,
                                                    name: summaryData.name,
                                                    version: summaryData.version ?? '',
                                                    enableSvm: summaryData.enableSvm ?? false,
                                                    enableVulnerabilitiesDisplay:
                                                        summaryData.enableVulnerabilitiesDisplay ?? false,
                                                }}
                                            />
                                        )}
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='attachments'>
                                        <Attachments
                                            documentId={projectId}
                                            documentType={'projects'}
                                        />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='attachmentUsages'>
                                        <AttachmentUsages projectId={projectId} />
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='vulnerabilities'>
                                        {summaryData && (
                                            <ProjectVulnerabilities
                                                projectData={{
                                                    id: projectId,
                                                    name: summaryData.name,
                                                    version: summaryData.version ?? '',
                                                    enableSvm: summaryData.enableSvm ?? false,
                                                    enableVulnerabilitiesDisplay:
                                                        summaryData.enableVulnerabilitiesDisplay ?? false,
                                                }}
                                            />
                                        )}
                                    </Tab.Pane>
                                    <Tab.Pane eventKey='changeLog'>
                                        <ChangeLog projectId={projectId} />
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
