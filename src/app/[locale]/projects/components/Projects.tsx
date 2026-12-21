// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.
// Copyright (c) Helio Chissini de Castro, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import {
    ColumnDef,
    ExpandedState,
    getCoreRowModel,
    getExpandedRowModel,
    HeaderContext,
    SortingState,
    useReactTable,
} from '@tanstack/react-table'
import { StatusCodes } from 'http-status-codes'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { AdvancedSearch, Breadcrumb, PageSizeSelector, SW360Table, TableFooter } from 'next-sw360'
import { type JSX, useCallback, useEffect, useMemo, useState } from 'react'
import { Dropdown, OverlayTrigger, Spinner, Tooltip } from 'react-bootstrap'
import {
    BsCaretDownFill,
    BsCaretRightFill,
    BsCheck2Square,
    BsClipboard,
    BsFillTrashFill,
    BsPaperclip,
    BsPencil,
} from 'react-icons/bs'
import LicenseClearing, { type LicenseClearingData } from '@/components/LicenseClearing'
import { UiCustomizationTarget } from '@/components/sw360/UiCustomization/UiCustomization'
import { useConfigKeyValue, useConfigValue } from '@/contexts'
import { PROJECT_NOT_FOUND_WARNING_KEY, useStoredWarning } from '@/hooks'
import {
    Attachment,
    ConfigKeys,
    Embedded,
    ErrorDetails,
    PageableQueryParam,
    PaginationMeta,
    PROJECT_UI_CUSTOMIZATION_IDS,
    Project as TypeProject,
    UIConfigKeys,
    UserGroupPriority,
    UserGroupType,
} from '@/object-types'
import DownloadService from '@/services/download.service'
import MessageService from '@/services/message.service'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { getAuthenticatedUserIdentity } from '@/utils/api/authenticatedUser.util'
import ImportSBOMMetadata from '../../../../object-types/cyclonedx/ImportSBOMMetadata'
import CreateClearingRequestModal from '../detail/[id]/components/CreateClearingRequestModal'
import ViewClearingRequestModal from '../detail/[id]/components/ViewClearingRequestModal'
import DeleteProjectDialog from './DeleteProjectDialog'
import ImportSBOMModal from './ImportSBOMModal'

type EmbeddedProjects = Embedded<TypeProject, 'sw360:projects'>
type LicenseClearingMap = Record<string, LicenseClearingData>

interface ProjectWithSubRows extends TypeProject {
    subRows?: ProjectWithSubRows[]
}

interface GroupEntry {
    key: string
    text: string
}

function Project(): JSX.Element {
    const t = useTranslations('default')
    const params = useSearchParams()
    const router = useRouter()
    const [deleteProjectId, setDeleteProjectId] = useState<string>('')
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [hasClearingRequest, setHasClearingRequest] = useState(false)
    const [importSBOMMetadata, setImportSBOMMetadata] = useState<ImportSBOMMetadata>({
        show: false,
        importType: 'SPDX',
    })
    const [expandedState, setExpandedState] = useState<ExpandedState>({})
    const [linkedProjectsData, setLinkedProjectsData] = useState<Record<string, TypeProject[]>>({})

    // Configs from backend
    const mailRequestForProjectReport = useConfigKeyValue(ConfigKeys.MAIL_REQUEST_FOR_REPORT)
    const clearingRequestDisabledGroups = useConfigValue(
        UIConfigKeys.UI_ORG_ECLIPSE_SW360_DISABLE_CLEARING_REQUEST_FOR_PROJECT_GROUP,
    ) as string[] | null
    const enableLinkedProjectsDisplay = useConfigValue(UIConfigKeys.UI_ENABLE_LINKED_PROJECTS_DISPLAY)
    const showLinkedProjects = enableLinkedProjectsDisplay === true

    const [showCreateCRModal, setShowCreateCRModal] = useState(false)
    const [createCRProjectId, setCreateCRProjectId] = useState('')

    const [showViewCRModal, setShowViewCRModal] = useState(false)
    const [clearingRequestId, setClearingRequestId] = useState('')
    const [licenseClearingData, setLicenseClearingData] = useState<LicenseClearingMap>({})
    const [projectGroups, setProjectGroups] = useState<GroupEntry[]>([
        {
            key: 'None',
            text: t('None'),
        },
    ])

    const [userIdentity, setUserIdentity] = useState<Awaited<ReturnType<typeof getAuthenticatedUserIdentity>> | null>(
        null,
    )
    const [pageableQueryParam, setPageableQueryParam] = useState<PageableQueryParam>({
        page: 0,
        page_entries: 10,
        sort: '',
    })
    const [paginationMeta, setPaginationMeta] = useState<PaginationMeta | undefined>({
        size: 0,
        totalElements: 0,
        totalPages: 0,
        number: 0,
    })
    const [projectData, setProjectData] = useState<ProjectWithSubRows[]>(() => [])
    const [showProcessing, setShowProcessing] = useState(false)

    useEffect(() => {
        void (async () => {
            try {
                setUserIdentity(await getAuthenticatedUserIdentity())
            } catch {
                setUserIdentity(null)
            }
        })()
    }, [])

    useStoredWarning(PROJECT_NOT_FOUND_WARNING_KEY, 'Project does not exist')

    const sbomImportExportAccessUserRole = useConfigKeyValue(ConfigKeys.SBOM_IMPORT_EXPORT_ACCESS_USER_ROLE)
    const normalizedSbomImportExportAccessUserRole: UserGroupType =
        sbomImportExportAccessUserRole && sbomImportExportAccessUserRole in UserGroupType
            ? (sbomImportExportAccessUserRole as UserGroupType)
            : UserGroupType.VIEWER

    const handleDeleteProject = (projectId: string, clearingRequestId?: string, clearingState?: string) => {
        setDeleteProjectId(projectId)
        const hasOpenCR = clearingRequestId && (clearingState === 'OPEN' || clearingState === 'IN_PROGRESS')
        setHasClearingRequest(!!hasOpenCR)
        setDeleteDialogOpen(true)
    }

    const handleAddProject = () => {
        router.push('/projects/add')
    }

    const handleEditProject = (projectId: string) => {
        const project = projectData.find((proj) => proj['_links']?.['self']?.['href']?.split('/').at(-1) === projectId)
        const createdByEmail = project?.['_embedded']?.['createdBy']
        if (
            userIdentity?.email === createdByEmail ||
            userIdentity?.userGroup === UserGroupType.ADMIN ||
            userIdentity?.userGroup === UserGroupType.SUPER_ADMIN
        ) {
            MessageService.info(t('You are editing the original document'))
            router.push(`/projects/edit/${projectId}`)
        } else {
            MessageService.info(t('You will create a moderation request if you update'))
            router.push(`/projects/edit/${projectId}`)
        }
    }

    const fetchLinkedProjects = useCallback(async (projectId: string) => {
        // Check if already fetched
        setLinkedProjectsData((prev) => {
            if (prev[projectId]) return prev // Already fetched

            // Mark as being fetched
            return {
                ...prev,
                [projectId]: [],
            }
        })

        try {
            const response = await ApiUtils.GET(`projects/${projectId}/linkedProjects?transitive=false`)

            if (response.status !== StatusCodes.OK) {
                const err = (await response.json()) as ErrorDetails
                throw new ApiError(err.message, {
                    status: response.status,
                })
            }

            const data = (await response.json()) as EmbeddedProjects
            const linkedProjects = data['_embedded']?.['sw360:projects'] ?? []

            setLinkedProjectsData((prev) => ({
                ...prev,
                [projectId]: linkedProjects,
            }))
        } catch (error) {
            ApiUtils.reportError(error)
        }
    }, [])

    const columns = useMemo<ColumnDef<ProjectWithSubRows>[]>(
        () => [
            ...(showLinkedProjects
                ? [
                      {
                          id: 'expand',
                          header: ({ table }: HeaderContext<ProjectWithSubRows, unknown>) => {
                              const expandableRows = table.getCoreRowModel().rows.filter((r) => r.getCanExpand())
                              if (expandableRows.length === 0) return null
                              const allExpandableExpanded = expandableRows.every((r) => r.getIsExpanded())
                              return (
                                  <OverlayTrigger
                                      overlay={
                                          <Tooltip>
                                              {allExpandableExpanded ? t('Collapse all') : t('Expand all')}
                                          </Tooltip>
                                      }
                                  >
                                      <button
                                          onClick={() => {
                                              if (allExpandableExpanded) {
                                                  setExpandedState({})
                                              } else {
                                                  const newState: Record<string, boolean> = {}
                                                  expandableRows.forEach((r) => {
                                                      const projectId = r.original['_links']?.['self']?.['href']
                                                          ?.split('/')
                                                          .at(-1)
                                                      if (projectId) {
                                                          newState[r.id] = true
                                                          void fetchLinkedProjects(projectId)
                                                      }
                                                  })
                                                  setExpandedState(newState)
                                              }
                                          }}
                                          style={{
                                              background: 'none',
                                              border: 'none',
                                              cursor: 'pointer',
                                              padding: 0,
                                          }}
                                          aria-label={allExpandableExpanded ? t('Collapse all') : t('Expand all')}
                                      >
                                          {allExpandableExpanded ? (
                                              <BsCaretDownFill size={16} />
                                          ) : (
                                              <BsCaretRightFill size={16} />
                                          )}
                                      </button>
                                  </OverlayTrigger>
                              )
                          },
                          cell: ({
                              row,
                          }: {
                              row: {
                                  id: string
                                  original: ProjectWithSubRows
                                  getCanExpand: () => boolean
                                  getIsExpanded: () => boolean
                                  toggleExpanded: () => void
                                  depth: number
                              }
                          }) => {
                              // Only show expand button for top-level rows (depth=0) that have linked projects
                              if (row.depth !== 0) {
                                  return (
                                      <div
                                          style={{
                                              width: '24px',
                                          }}
                                      />
                                  )
                              }

                              const hasLinkedProjects =
                                  row.original.linkedProjects && Object.keys(row.original.linkedProjects).length > 0

                              if (!hasLinkedProjects) {
                                  return (
                                      <div
                                          style={{
                                              width: '24px',
                                          }}
                                      />
                                  )
                              }

                              return (
                                  <button
                                      onClick={() => {
                                          if (!row.getIsExpanded()) {
                                              // Fetch linked projects on first expand
                                              const projectId = row.original['_links']?.['self']?.['href']
                                                  ?.split('/')
                                                  .at(-1)
                                              if (projectId) void fetchLinkedProjects(projectId)
                                          }
                                          row.toggleExpanded()
                                      }}
                                      style={{
                                          background: 'none',
                                          border: 'none',
                                          cursor: 'pointer',
                                          padding: 0,
                                      }}
                                      aria-label={row.getIsExpanded() ? t('Collapse') : t('Expand')}
                                  >
                                      {row.getIsExpanded() ? (
                                          <BsCaretDownFill
                                              size={14}
                                              className='text-secondary'
                                          />
                                      ) : (
                                          <BsCaretRightFill
                                              size={14}
                                              className='text-secondary'
                                          />
                                      )}
                                  </button>
                              )
                          },
                          meta: {
                              width: '3%',
                          },
                      } as ColumnDef<ProjectWithSubRows>,
                  ]
                : []),
            {
                id: 'name',
                accessorKey: 'name',
                header: t('Project Name'),
                enableSorting: true,
                cell: ({ row }) => {
                    const { name, version } = row.original
                    const id = row.original['_links']['self']['href'].split('/').at(-1)
                    return (
                        <span
                            style={{
                                paddingLeft: row.depth > 0 ? `${row.depth * 20}px` : undefined,
                            }}
                        >
                            <Link
                                href={`/projects/detail/${id}`}
                                className='text-link'
                            >
                                {name} {!CommonUtils.isNullEmptyOrUndefinedString(version) && `(${version})`}
                            </Link>
                        </span>
                    )
                },
                meta: {
                    width: showLinkedProjects ? '14.5%' : '17.5%',
                },
            },
            {
                id: 'description',
                header: t('Description'),
                accessorKey: 'description',
                cell: (info) => info.getValue(),
                meta: {
                    width: '32.5%',
                },
            },
            {
                id: 'projectResponsible',
                header: t('Project Responsible'),
                accessorKey: 'projectResponsible',
                cell: ({ row }) => {
                    const { projectResponsible } = row.original
                    return (
                        <>
                            {projectResponsible && (
                                <Link
                                    href={`mailto:${projectResponsible}`}
                                    className='text-link'
                                >
                                    {projectResponsible}
                                </Link>
                            )}
                        </>
                    )
                },
                meta: {
                    width: '17.5%',
                },
            },
            {
                id: 'state',
                header: t('State'),
                accessorKey: 'state',
                cell: ({ row }) => {
                    const { state, clearingState } = row.original
                    return (
                        <>
                            {state && clearingState && (
                                <div className='text-center'>
                                    <OverlayTrigger
                                        overlay={
                                            <Tooltip>{`${t('Project State')}: ${CommonUtils.Capitalize(state)}`}</Tooltip>
                                        }
                                    >
                                        {state === 'ACTIVE' ? (
                                            <span className='badge bg-success capsule-left overlay-badge'>{'PS'}</span>
                                        ) : (
                                            <span className='badge bg-secondary capsule-left overlay-badge'>
                                                {'PS'}
                                            </span>
                                        )}
                                    </OverlayTrigger>
                                    <OverlayTrigger
                                        overlay={
                                            <Tooltip>{`${t('Project Clearing State')}: ${CommonUtils.Capitalize(clearingState)}`}</Tooltip>
                                        }
                                    >
                                        {clearingState === 'OPEN' ? (
                                            <span className='badge bg-danger capsule-right overlay-badge'>{'CS'}</span>
                                        ) : clearingState === 'IN_PROGRESS' ? (
                                            <span className='badge bg-warning capsule-right overlay-badge'>{'CS'}</span>
                                        ) : (
                                            <span className='badge bg-success capsule-right overlay-badge'>{'CS'}</span>
                                        )}
                                    </OverlayTrigger>
                                </div>
                            )}
                        </>
                    )
                },
                meta: {
                    width: '10%',
                },
            },
            {
                id: 'licenseClearing',
                header: t('License Clearing'),
                enableSorting: false,
                cell: ({ row }) => {
                    const id = row.original['_links']['self']['href'].split('/').at(-1)
                    return (
                        <>
                            {id && (
                                <LicenseClearing
                                    projectId={id}
                                    data={licenseClearingData[id]}
                                />
                            )}
                        </>
                    )
                },
                meta: {
                    width: '10%',
                },
            },
            {
                id: 'actions',
                header: t('Actions'),
                enableSorting: false,
                cell: ({ row }) => {
                    const id = row.original['_links']['self']['href'].split('/').at(-1)
                    const projectClearingRequestId = row.original.clearingRequestId
                    const clearingState = row.original.clearingState
                    const isOpenClearingRequest = clearingState === 'OPEN'
                    const crIsAllowed = CommonUtils.isCrAllowed(
                        row.original.businessUnit ?? '',
                        row.original.clearingState ?? '',
                        clearingRequestDisabledGroups,
                        row.original.visibility,
                    )
                    const attachments: Attachment[] = row.original._embedded?.['sw360:attachments'] ?? []

                    const handleSingleAttachmentDownload = async () => {
                        if (attachments.length !== 1) return
                        const att = attachments[0]
                        await DownloadService.download(
                            `projects/${id}/attachments/${att.attachmentContentId}`,
                            att.filename,
                        )
                    }

                    return (
                        <>
                            {id && (
                                <span className='d-flex align-items-center justify-content-center'>
                                    <span
                                        className='d-inline-flex align-items-center justify-content-center'
                                        style={{
                                            width: 28,
                                            height: 28,
                                        }}
                                    >
                                        {attachments.length > 0 && (
                                            <UiCustomizationTarget
                                                id={PROJECT_UI_CUSTOMIZATION_IDS.list.attachmentAction}
                                                defaultLabel={t('Attachments')}
                                                layout='icon'
                                            >
                                                {(label) =>
                                                    attachments.length === 1 ? (
                                                        <OverlayTrigger
                                                            placement='left'
                                                            overlay={
                                                                <Tooltip>
                                                                    <div className='text-start'>
                                                                        <strong>{label}</strong>
                                                                        <br />
                                                                        {attachments[0].filename}
                                                                        <br />
                                                                        {t('by')} {attachments[0].createdBy ?? ''}
                                                                    </div>
                                                                </Tooltip>
                                                            }
                                                        >
                                                            <span
                                                                className='d-inline-flex align-items-center justify-content-center'
                                                                style={{
                                                                    width: 28,
                                                                    height: 28,
                                                                    cursor: 'pointer',
                                                                }}
                                                                onClick={() => void handleSingleAttachmentDownload()}
                                                            >
                                                                <BsPaperclip
                                                                    className='btn-icon'
                                                                    size={20}
                                                                />
                                                            </span>
                                                        </OverlayTrigger>
                                                    ) : (
                                                        <OverlayTrigger
                                                            placement='left'
                                                            overlay={
                                                                <Tooltip>
                                                                    <div className='text-start'>
                                                                        <strong>{`${attachments.length} ${label}`}</strong>
                                                                        {attachments.map((att) => (
                                                                            <div key={att.attachmentContentId}>
                                                                                {att.filename} ({t('by')}{' '}
                                                                                {att.createdBy ?? ''})
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </Tooltip>
                                                            }
                                                        >
                                                            <Link
                                                                href={`/projects/detail/${id}?tab=attachments`}
                                                                className='d-inline-flex align-items-center justify-content-center position-relative'
                                                                style={{
                                                                    width: 28,
                                                                    height: 28,
                                                                    cursor: 'pointer',
                                                                }}
                                                            >
                                                                <BsPaperclip
                                                                    className='btn-icon'
                                                                    size={20}
                                                                />
                                                                <span className='position-absolute badge rounded-pill bg-primary attachment-badge'>
                                                                    {attachments.length}
                                                                </span>
                                                            </Link>
                                                        </OverlayTrigger>
                                                    )
                                                }
                                            </UiCustomizationTarget>
                                        )}
                                    </span>
                                    <span className='border-start align-self-stretch mx-1 my-1' />
                                    <UiCustomizationTarget
                                        id={PROJECT_UI_CUSTOMIZATION_IDS.list.editAction}
                                        defaultLabel={t('Edit')}
                                        layout='icon'
                                    >
                                        {(label) => (
                                            <OverlayTrigger overlay={<Tooltip>{label}</Tooltip>}>
                                                <span
                                                    className='d-inline-flex align-items-center justify-content-center'
                                                    style={{
                                                        width: 28,
                                                        height: 28,
                                                    }}
                                                    onClick={() => handleEditProject(id)}
                                                >
                                                    <BsPencil
                                                        className='btn-icon'
                                                        size={20}
                                                    />
                                                </span>
                                            </OverlayTrigger>
                                        )}
                                    </UiCustomizationTarget>
                                    <span className='border-start align-self-stretch mx-1 my-1' />
                                    <UiCustomizationTarget
                                        id={PROJECT_UI_CUSTOMIZATION_IDS.list.clearingRequestAction}
                                        layout='icon'
                                        defaultLabel={t(
                                            projectClearingRequestId
                                                ? 'View Clearing Request'
                                                : 'Create Clearing Request',
                                        )}
                                    >
                                        {(label) =>
                                            projectClearingRequestId && projectClearingRequestId !== '' ? (
                                                <OverlayTrigger overlay={<Tooltip>{label}</Tooltip>}>
                                                    <span
                                                        className='d-inline-flex align-items-center justify-content-center'
                                                        style={{
                                                            width: 28,
                                                            height: 28,
                                                        }}
                                                        onClick={() => {
                                                            setClearingRequestId(projectClearingRequestId)
                                                            setShowViewCRModal(true)
                                                        }}
                                                    >
                                                        <BsCheck2Square
                                                            size={20}
                                                            className={`btn-icon overlay-trigger ${isOpenClearingRequest ? 'cr-icon-highlighted' : ''}`}
                                                        />
                                                    </span>
                                                </OverlayTrigger>
                                            ) : crIsAllowed ? (
                                                <OverlayTrigger overlay={<Tooltip>{label}</Tooltip>}>
                                                    <span
                                                        className='d-inline-flex align-items-center justify-content-center'
                                                        style={{
                                                            width: 28,
                                                            height: 28,
                                                        }}
                                                        onClick={() => {
                                                            setCreateCRProjectId(id)
                                                            setShowCreateCRModal(true)
                                                        }}
                                                    >
                                                        <BsCheck2Square
                                                            size={20}
                                                            className='btn-icon overlay-trigger'
                                                        />
                                                    </span>
                                                </OverlayTrigger>
                                            ) : (
                                                <OverlayTrigger
                                                    overlay={
                                                        <Tooltip>
                                                            {t(
                                                                'CR is disabled for projects with specific Business unit or PRIVATE or CLOSED projects',
                                                            )}
                                                        </Tooltip>
                                                    }
                                                >
                                                    <span
                                                        className='d-inline-flex align-items-center justify-content-center'
                                                        style={{
                                                            width: 28,
                                                            height: 28,
                                                        }}
                                                    >
                                                        <BsCheck2Square
                                                            size={20}
                                                            className='btn-icon overlay-trigger icon-disabled'
                                                        />
                                                    </span>
                                                </OverlayTrigger>
                                            )
                                        }
                                    </UiCustomizationTarget>
                                    <span className='border-start align-self-stretch mx-1 my-1' />
                                    <UiCustomizationTarget
                                        id={PROJECT_UI_CUSTOMIZATION_IDS.list.duplicateAction}
                                        defaultLabel={t('Duplicate')}
                                        layout='icon'
                                    >
                                        {(label) => (
                                            <OverlayTrigger overlay={<Tooltip>{label}</Tooltip>}>
                                                <Link
                                                    href={`/projects/duplicate/${id}`}
                                                    className='overlay-trigger d-inline-flex align-items-center justify-content-center'
                                                    style={{
                                                        width: 28,
                                                        height: 28,
                                                    }}
                                                >
                                                    <BsClipboard
                                                        className='btn-icon mt-0'
                                                        size={20}
                                                    />
                                                </Link>
                                            </OverlayTrigger>
                                        )}
                                    </UiCustomizationTarget>

                                    <span className='border-start align-self-stretch mx-1 my-1' />
                                    <UiCustomizationTarget
                                        id={PROJECT_UI_CUSTOMIZATION_IDS.list.deleteAction}
                                        defaultLabel={t('Delete')}
                                        layout='icon'
                                    >
                                        {(label) => (
                                            <OverlayTrigger overlay={<Tooltip>{label}</Tooltip>}>
                                                <span
                                                    className='d-inline-flex align-items-center justify-content-center'
                                                    style={{
                                                        width: 28,
                                                        height: 28,
                                                    }}
                                                >
                                                    <BsFillTrashFill
                                                        className='btn-icon'
                                                        size={20}
                                                        onClick={() => {
                                                            if (
                                                                projectClearingRequestId &&
                                                                projectClearingRequestId !== ''
                                                            ) {
                                                                handleDeleteProject(
                                                                    id,
                                                                    projectClearingRequestId,
                                                                    clearingState,
                                                                )
                                                            } else {
                                                                handleDeleteProject(id)
                                                            }
                                                        }}
                                                    />
                                                </span>
                                            </OverlayTrigger>
                                        )}
                                    </UiCustomizationTarget>
                                </span>
                            )}
                        </>
                    )
                },
                meta: {
                    width: '12.5%',
                },
            },
        ],
        [
            t,
            licenseClearingData,
            showLinkedProjects,
        ],
    )

    const memoizedData = useMemo(() => {
        if (!showLinkedProjects) return projectData

        // Add subRows from linkedProjectsData
        return projectData.map((project) => {
            const id = project['_links']?.['self']?.['href']?.split('/').at(-1)
            if (!id) return project

            // Check if this project has linked projects
            const hasLinkedProjects = project.linkedProjects && Object.keys(project.linkedProjects).length > 0
            if (!hasLinkedProjects) {
                return project
            }

            // Get fetched linked projects data
            const linkedProjects = linkedProjectsData[id]
            if (!linkedProjects || linkedProjects.length === 0) {
                // Return project but mark it as expandable (subRows will be fetched on expand)
                return {
                    ...project,
                    subRows: [], // Empty array to make row expandable
                }
            }

            return {
                ...project,
                subRows: linkedProjects,
            }
        })
    }, [
        projectData,
        showLinkedProjects,
        linkedProjectsData,
    ])

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal

        void (async () => {
            try {
                const response = await ApiUtils.GET('projects/groups', signal)
                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }
                const data = (await response.json()) as string[]
                const mappedData = data.map(
                    (d: string) =>
                        ({
                            key: d,
                            text: d,
                        }) as GroupEntry,
                )
                setProjectGroups(mappedData)
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()

        return () => controller.abort()
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        const signal = controller.signal

        const timeLimit = projectData.length !== 0 ? 700 : 0
        const timeout = setTimeout(() => {
            setShowProcessing(true)
        }, timeLimit)

        void (async () => {
            try {
                const searchParams = Object.fromEntries(params.entries())
                const queryUrl = CommonUtils.createUrlWithParams(
                    `projects`,
                    Object.fromEntries(
                        Object.entries({
                            ...searchParams,
                            ...pageableQueryParam,
                            allDetails: 'true',
                        }).map(([key, value]) => [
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

                const data = (await response.json()) as EmbeddedProjects
                setPaginationMeta(data.page)
                setProjectData(
                    CommonUtils.isNullOrUndefined(data['_embedded']['sw360:projects'])
                        ? []
                        : data['_embedded']['sw360:projects'],
                )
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
    ])

    useEffect(() => {
        setPageableQueryParam({
            page: 0,
            page_entries: 10,
            sort: params.toString() ? 'score,asc' : '',
        })
    }, [
        params.toString(),
    ])

    // Fetch license clearing counts in batch after project data is loaded
    useEffect(() => {
        if (projectData.length === 0) {
            setLicenseClearingData({})
            return
        }

        void (async () => {
            try {
                const projectIds = projectData
                    .map((project) => project['_links']['self']['href'].split('/').at(-1))
                    .filter((id): id is string => id !== undefined)

                if (projectIds.length === 0) return

                const response = await ApiUtils.POST('projects/licenseClearingCount', projectIds)

                if (response.status !== StatusCodes.OK) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }

                const data = (await response.json()) as LicenseClearingMap
                setLicenseClearingData(data)
            } catch (error) {
                ApiUtils.reportError(error)
            }
        })()
    }, [
        projectData,
    ])

    const table = useReactTable<ProjectWithSubRows>({
        data: memoizedData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getRowId: (
            row: ProjectWithSubRows,
            _index: number,
            parent?: {
                id: string
            },
        ) =>
            parent
                ? `${parent.id}_${row['_links']?.['self']?.['href']?.split('/').at(-1) ?? ''}`
                : (row['_links']?.['self']?.['href']?.split('/').at(-1) ?? ''),
        ...(showLinkedProjects && {
            getExpandedRowModel: getExpandedRowModel(),
            getSubRows: (row: ProjectWithSubRows) => row.subRows,
            getRowCanExpand: (row) => {
                return !!(row.original.linkedProjects && Object.keys(row.original.linkedProjects).length > 0)
            },
            onExpandedChange: setExpandedState,
        }),

        // table state config
        state: {
            ...(showLinkedProjects && {
                expanded: expandedState,
            }),
            columnVisibility: {
                actions: !(userIdentity?.userGroup === UserGroupType.SECURITY_USER),
                licenseClearing: !(userIdentity?.userGroup === UserGroupType.SECURITY_USER),
            },
            pagination: {
                pageIndex: pageableQueryParam.page,
                pageSize: pageableQueryParam.page_entries,
            },
            sorting: [
                {
                    id: pageableQueryParam.sort.split(',')[0],
                    desc: pageableQueryParam.sort.split(',')[1] === 'desc',
                },
            ],
        },

        // server side sorting config
        manualSorting: true,
        onSortingChange: (updater) => {
            setPageableQueryParam((prev) => {
                const prevSorting: SortingState = [
                    {
                        id: prev.sort.split(',')[0],
                        desc: prev.sort.split(',')[1] === 'desc',
                    },
                ]

                const nextSorting = typeof updater === 'function' ? updater(prevSorting) : updater

                if (nextSorting.length > 0) {
                    const { id, desc } = nextSorting[0]
                    return {
                        ...prev,
                        sort: `${id},${desc ? 'desc' : 'asc'}`,
                    }
                }

                return {
                    ...prev,
                    sort: '',
                }
            })
        },

        // server side pagination config
        manualPagination: true,
        pageCount: paginationMeta?.totalPages ?? 1,
        onPaginationChange: (updater) => {
            const next =
                typeof updater === 'function'
                    ? updater({
                          pageIndex: pageableQueryParam.page,
                          pageSize: pageableQueryParam.page_entries,
                      })
                    : updater

            setPageableQueryParam((prev) => ({
                ...prev,
                page: next.pageIndex + 1,
                page_entries: next.pageSize,
            }))
        },

        meta: {
            rowHeightConstant: true,
        },
    })

    const exportProjectSpreadsheet = async ({ withLinkedRelease }: { withLinkedRelease: boolean }) => {
        try {
            const mailEnabled = mailRequestForProjectReport === 'true'
            const searchParamsString = params.toString()
            const baseUrl = withLinkedRelease
                ? 'reports?module=PROJECTS&withlinkedreleases=true'
                : 'reports?module=PROJECTS'
            const url = searchParamsString ? `${baseUrl}&${searchParamsString}` : baseUrl

            if (!mailEnabled) {
                // If mail is not enabled, download the file immediately
                const currentDate = new Date().toISOString().split('T')[0]
                const fileName = `Projects-${currentDate}.xlsx`
                const statusCode = await DownloadService.download(url, fileName)
                if (statusCode === StatusCodes.OK) {
                    MessageService.success(t('Spreadsheet download is successful'))
                } else if (statusCode === StatusCodes.FORBIDDEN) {
                    MessageService.warn(t('Access Denied'))
                } else if (statusCode === StatusCodes.INTERNAL_SERVER_ERROR) {
                    MessageService.error(t('Internal server error'))
                } else if (statusCode === StatusCodes.UNAUTHORIZED) {
                    MessageService.error(t('Unauthorized request'))
                }
            } else {
                // If mail is enabled, just send the request and show message
                const response = await ApiUtils.GET(url)
                if (response.status === StatusCodes.OK) {
                    MessageService.success(t('Excel report generation has started'))
                } else if (response.status === StatusCodes.FORBIDDEN) {
                    MessageService.warn(t('Access Denied'))
                } else if (response.status === StatusCodes.INTERNAL_SERVER_ERROR) {
                    MessageService.error(t('Internal server error'))
                } else if (response.status === StatusCodes.UNAUTHORIZED) {
                    MessageService.error(t('Unauthorized request'))
                }
            }
        } catch (e) {
            ApiUtils.reportError(e)
        }
    }

    const advancedSearch = [
        {
            fieldName: t('Project Name'),
            value: '',
            paramName: 'name',
        },
        {
            fieldName: t('Project Version'),
            value: '',
            paramName: 'version',
        },
        {
            fieldName: t('Project Type'),
            value: [
                {
                    key: 'CUSTOMER',
                    text: t('Customer Project'),
                },
                {
                    key: 'INTERNAL',
                    text: t('Internal Project'),
                },
                {
                    key: 'PRODUCT',
                    text: t('Product'),
                },
                {
                    key: 'SERVICE',
                    text: t('Service'),
                },
                {
                    key: 'INNER_SOURCE',
                    text: t('Inner Source'),
                },
                {
                    key: 'CLOUD_BACKEND',
                    text: t('Cloud Backend'),
                },
            ],
            paramName: 'type',
        },
        {
            fieldName: t('Project Responsible (Email)'),
            value: '',
            paramName: 'projectResponsible',
        },
        {
            fieldName: t('Group'),
            value: projectGroups,
            paramName: 'group',
            infoHoverText: t('Advanced_Search_Group_Empty_Info'),
        },
        {
            fieldName: t('State'),
            value: [
                {
                    key: 'ACTIVE',
                    text: t('Active'),
                },
                {
                    key: 'PHASE_OUT',
                    text: t('Phaseout'),
                },
                {
                    key: 'UNKNOWN',
                    text: t('Unknown'),
                },
            ],
            paramName: 'state',
        },
        {
            fieldName: t('Clearing State'),
            value: [
                {
                    key: 'OPEN',
                    text: t('Open'),
                },
                {
                    key: 'IN_PROGRESS',
                    text: t('In Progress'),
                },
                {
                    key: 'CLOSED',
                    text: t('Closed'),
                },
            ],
            paramName: 'clearingStatus',
        },
        {
            fieldName: t('Tag'),
            value: '',
            paramName: 'tag',
            infoHoverText: t('Advanced_Search_Tag_Empty_Info'),
        },
        {
            fieldName: t('Additional Data'),
            value: '',
            paramName: 'additionalData',
        },
        {
            fieldName: t('Attachment Author'),
            value: '',
            paramName: 'attachmentAuthor',
        },
    ]

    return (
        <>
            <ImportSBOMModal
                importSBOMMetadata={importSBOMMetadata}
                setImportSBOMMetadata={setImportSBOMMetadata}
            />
            {deleteProjectId && (
                <DeleteProjectDialog
                    projectId={deleteProjectId}
                    show={deleteDialogOpen}
                    setShow={setDeleteDialogOpen}
                    hasClearingRequest={hasClearingRequest}
                />
            )}
            <Breadcrumb name={t('Projects')} />
            <div className='container page-content'>
                <div className='row'>
                    <div className='col-lg-2'>
                        <AdvancedSearch
                            title='Advanced Search'
                            fields={advancedSearch}
                        />
                    </div>
                    <div className='col-lg-10'>
                        <div className='row d-flex justify-content-between'>
                            <div className='col-lg-5'>
                                <div className='row'>
                                    <div
                                        className='btn-group col-auto'
                                        role='group'
                                    >
                                        <UiCustomizationTarget
                                            id={PROJECT_UI_CUSTOMIZATION_IDS.list.addProject}
                                            defaultLabel={t('Add Project')}
                                        >
                                            {(label) => (
                                                <button
                                                    className='btn btn-primary'
                                                    onClick={handleAddProject}
                                                    disabled={userIdentity?.userGroup === UserGroupType.SECURITY_USER}
                                                >
                                                    {label}
                                                </button>
                                            )}
                                        </UiCustomizationTarget>
                                        {userIdentity?.userGroup &&
                                            UserGroupPriority[userIdentity.userGroup] <=
                                                UserGroupPriority[normalizedSbomImportExportAccessUserRole] && (
                                                <UiCustomizationTarget
                                                    id={PROJECT_UI_CUSTOMIZATION_IDS.list.importSbom}
                                                    defaultLabel={t('Import SBOM')}
                                                >
                                                    {(label) => (
                                                        <Dropdown>
                                                            <Dropdown.Toggle variant='secondary'>
                                                                {label}
                                                            </Dropdown.Toggle>
                                                            <Dropdown.Menu>
                                                                <UiCustomizationTarget
                                                                    id={PROJECT_UI_CUSTOMIZATION_IDS.list.importSpdx}
                                                                    defaultLabel={t('SPDX')}
                                                                >
                                                                    {(itemLabel) => (
                                                                        <Dropdown.Item
                                                                            onClick={() =>
                                                                                setImportSBOMMetadata({
                                                                                    importType: 'SPDX',
                                                                                    show: true,
                                                                                })
                                                                            }
                                                                        >
                                                                            {itemLabel}
                                                                        </Dropdown.Item>
                                                                    )}
                                                                </UiCustomizationTarget>
                                                                <UiCustomizationTarget
                                                                    id={
                                                                        PROJECT_UI_CUSTOMIZATION_IDS.list
                                                                            .importCycloneDx
                                                                    }
                                                                    defaultLabel={t('CycloneDX')}
                                                                >
                                                                    {(itemLabel) => (
                                                                        <Dropdown.Item
                                                                            onClick={() =>
                                                                                setImportSBOMMetadata({
                                                                                    importType: 'CycloneDx',
                                                                                    show: true,
                                                                                })
                                                                            }
                                                                        >
                                                                            {itemLabel}
                                                                        </Dropdown.Item>
                                                                    )}
                                                                </UiCustomizationTarget>
                                                            </Dropdown.Menu>
                                                        </Dropdown>
                                                    )}
                                                </UiCustomizationTarget>
                                            )}
                                    </div>
                                    <UiCustomizationTarget
                                        id={PROJECT_UI_CUSTOMIZATION_IDS.list.exportSpreadsheet}
                                        defaultLabel={t('Export Spreadsheet')}
                                    >
                                        {(label) => (
                                            <Dropdown className='col-auto'>
                                                <Dropdown.Toggle variant='secondary'>{label}</Dropdown.Toggle>
                                                <Dropdown.Menu>
                                                    <UiCustomizationTarget
                                                        id={PROJECT_UI_CUSTOMIZATION_IDS.list.exportProjectsOnly}
                                                        defaultLabel={t('Projects only')}
                                                    >
                                                        {(itemLabel) => (
                                                            <Dropdown.Item
                                                                onClick={() =>
                                                                    void exportProjectSpreadsheet({
                                                                        withLinkedRelease: false,
                                                                    })
                                                                }
                                                            >
                                                                {itemLabel}
                                                            </Dropdown.Item>
                                                        )}
                                                    </UiCustomizationTarget>
                                                    <UiCustomizationTarget
                                                        id={
                                                            PROJECT_UI_CUSTOMIZATION_IDS.list.exportProjectsWithReleases
                                                        }
                                                        defaultLabel={t('Projects with linked releases')}
                                                    >
                                                        {(itemLabel) => (
                                                            <Dropdown.Item
                                                                onClick={() =>
                                                                    void exportProjectSpreadsheet({
                                                                        withLinkedRelease: true,
                                                                    })
                                                                }
                                                            >
                                                                {itemLabel}
                                                            </Dropdown.Item>
                                                        )}
                                                    </UiCustomizationTarget>
                                                </Dropdown.Menu>
                                            </Dropdown>
                                        )}
                                    </UiCustomizationTarget>
                                </div>
                            </div>
                            <div className='col-auto buttonheader-title d-flex align-items-center gap-2'>
                                {t('PROJECTS')}
                            </div>
                        </div>
                        <div className='mb-3'>
                            {pageableQueryParam && table && paginationMeta ? (
                                <>
                                    <PageSizeSelector
                                        pageableQueryParam={pageableQueryParam}
                                        setPageableQueryParam={setPageableQueryParam}
                                    />
                                    <SW360Table
                                        table={table}
                                        showProcessing={showProcessing}
                                    />
                                    <TableFooter
                                        pageableQueryParam={pageableQueryParam}
                                        setPageableQueryParam={setPageableQueryParam}
                                        paginationMeta={paginationMeta}
                                    />
                                </>
                            ) : (
                                <div className='col-12 mt-1 text-center'>
                                    <Spinner className='spinner' />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <CreateClearingRequestModal
                show={showCreateCRModal}
                setShow={setShowCreateCRModal}
                projectId={createCRProjectId}
            />
            <ViewClearingRequestModal
                show={showViewCRModal}
                setShow={setShowViewCRModal}
                clearingRequestId={clearingRequestId}
            />
        </>
    )
}

export default Project
