// Copyright (C) TOSHIBA CORPORATION, 2024. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2024. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'

import { useTranslations } from 'next-intl'
import React, { type JSX, ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Tooltip as BootstrapTooltip, Button, Form, Modal, OverlayTrigger, Spinner } from 'react-bootstrap'
import { BsArrowCounterclockwise, BsFillTrashFill, BsInfoCircle, BsPlusLg, BsQuestionCircle } from 'react-icons/bs'
import {
    LinkedTableAction,
    useLinkedTableCustomization,
} from '@/components/sw360/UiCustomization/LinkedTableCustomization'
import { useUiCustomization } from '@/contexts'
import {
    Embedded,
    MainlineState,
    ProjectPayload,
    ReleaseDetail,
    ReleaseLink,
    ReleaseNode,
    ReleaseRelationship,
} from '@/object-types'
import MessageService from '@/services/message.service'
import { CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import SearchReleasesModal from '../sw360/SearchReleasesModal'
import LinkedReleasesTable from './LinkedReleasesTable'

interface CheckCyclicLinkPayload {
    linkedToReleases?: Array<string>
    linkedReleases?: Array<string>
}

interface CheckCyclicResponse {
    message: string
    status: number
}

interface IProps {
    header?: string
    projectId?: string
    projectPayload: ProjectPayload
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
}

type EmbeddedReleaseLinks = Embedded<ReleaseLink, 'sw360:releaseLinks'>

type EmptyEmbeddedResponse = {
    _embedded?: {
        'sw360:releaseLinks': undefined
    }
}

const Tooltip = ({ text, children, className }: { text: string; children: ReactNode; className?: string }) => {
    return (
        <OverlayTrigger
            placement='bottom'
            overlay={<BootstrapTooltip>{text}</BootstrapTooltip>}
        >
            <span className={className}>{children}</span>
        </OverlayTrigger>
    )
}

const ADD_RELEASE_MODES = {
    ROOT: 0,
    CHILDREN: 1,
}

const EditDependencyNetwork = ({ projectId, projectPayload, setProjectPayload, header }: IProps): JSX.Element => {
    const t = useTranslations('default')
    const { columnVisible, columnHeader, columnField, columnAction } = useLinkedTableCustomization('linked-releases')
    const { isHidden, isLocked, isReadOnly, getLabel } = useUiCustomization()
    const actionEnabled = (action: string) =>
        !isHidden(`projects.linked-releases.actions.${action}`) &&
        !isLocked(`projects.linked-releases.actions.${action}`) &&
        (!(action === 'add-child' || action === 'delete') ||
            (!isHidden('projects.linked-releases.columns.actions') &&
                !isReadOnly('projects.linked-releases.columns.actions')))
    const visibleColumns = [
        'name',
        'version',
        'reload',
        'releaseRelation',
        'mainlineState',
        'comment',
        'actions',
    ].filter(columnVisible)

    const showMessageTimeOut = useRef<number | undefined>(undefined)
    const addReleaseMode = useRef<number | undefined>(undefined)
    const nodeToAddChildren = useRef<ReleaseNode | undefined>(undefined)
    const nodeRefToRemove = useRef<
        | {
              removedNode: ReleaseNode
              parentNode?: ReleaseNode
          }
        | undefined
    >(undefined)
    const linkedToReleases = useRef<string[] | undefined>(undefined)

    const compareSpinner = useRef<HTMLDivElement>(null)
    const [selectedReleases, setSelectedReleases] = useState<Array<ReleaseDetail>>([])
    const [network, setNetwork] = useState<Array<ReleaseNode> | undefined>(undefined)
    const [duplicatedReleases, setDuplicatedReleases] = useState<Array<string>>([])
    const [displayedCyclicLinks, setDisplayedCyclicLinks] = useState<Array<string>>([])

    const [message, setMessage] = useState({
        show: false,
        variant: 'danger',
    })
    const [showReleaseModal, setShowReleaseModal] = useState<boolean>(false)
    const [showConfirmDelete, setShowConfirmDelete] = useState<boolean>(false)

    // Create linked release rows in table from the current network recusively
    const renderLinkedReleases = (
        releases: Array<ReleaseNode>,
        parentNode: ReleaseNode | undefined = undefined,
        level = 0,
        releaseIdPath: Array<string> = [],
    ) => {
        return Object.values(releases).map((release: ReleaseNode): ReactNode => {
            const pathIdToNode = [
                ...releaseIdPath,
                release.releaseId,
            ]

            return (
                <>
                    {CommonUtils.isNullEmptyOrUndefinedString(release.releaseName) &&
                    CommonUtils.isNullEmptyOrUndefinedString(release.releaseVersion) ? (
                        <tr>
                            <td
                                colSpan={Math.max(visibleColumns.length, 1)}
                                style={{
                                    paddingLeft: `${0.5 + level * 1.5}rem`,
                                }}
                            >
                                {t('Restricted release')}
                            </td>
                        </tr>
                    ) : (
                        <tr
                            key={release.releaseId + level}
                            className={release.isDiff === true ? 'node-have-diff' : ''}
                        >
                            {columnVisible('name') && (
                                <td
                                    className='align-middle'
                                    style={{
                                        paddingLeft: `${0.5 + level * 1.5}rem`,
                                    }}
                                >
                                    {release.releaseName}
                                </td>
                            )}
                            {columnVisible('version') && (
                                <td className='align-middle'>
                                    {columnField(
                                        'version',
                                        t('Release version'),
                                        <Form.Select
                                            onFocus={() => void fetchOtherVersionsOfRelease(release)}
                                            onChange={(event) =>
                                                void updateReleaseOfNode(release, parentNode, releaseIdPath, event)
                                            }
                                        >
                                            {release.otherReleaseVersions ? (
                                                release.otherReleaseVersions
                                                    .sort((a, b) => a.version.localeCompare(b.version))
                                                    .map((rel) => (
                                                        <option
                                                            key={rel.id}
                                                            value={rel.id}
                                                            selected={rel.id === release.releaseId}
                                                            className='textlabel stackedLabel'
                                                        >
                                                            {rel.version}
                                                        </option>
                                                    ))
                                            ) : (
                                                <option
                                                    value={release.releaseId}
                                                    className='textlabel stackedLabel'
                                                    selected
                                                >
                                                    {release.releaseVersion}
                                                </option>
                                            )}
                                        </Form.Select>,
                                    )}
                                </td>
                            )}
                            {columnVisible('reload') && (
                                <td
                                    style={{
                                        width: '5%',
                                    }}
                                    className='align-middle text-center'
                                >
                                    <Tooltip
                                        text={getLabel(
                                            'projects.linked-releases.actions.reload',
                                            t('Load default child releases'),
                                        )}
                                    >
                                        {columnAction('reload', 'reload', t('Load default child releases'), (label) => (
                                            <BsArrowCounterclockwise
                                                aria-label={label}
                                                size={20}
                                                className='cursor-pointer'
                                                onClick={() => void loadDefaultNetwork(release)}
                                            />
                                        ))}
                                    </Tooltip>
                                </td>
                            )}
                            {columnVisible('releaseRelation') && (
                                <td className='align-middle'>
                                    {columnField(
                                        'releaseRelation',
                                        t('Release Relation'),
                                        <Form.Select
                                            onChange={(event) => changeReleaseRelationship(release, event)}
                                            name='releaseRelationship'
                                        >
                                            {Object.values(ReleaseRelationship).map((rel) => {
                                                let tag = CommonUtils.Capitalize(rel)
                                                if (rel === ReleaseRelationship.REFERRED) {
                                                    tag = 'Related'
                                                }

                                                return (
                                                    <option
                                                        key={rel}
                                                        value={rel}
                                                        title={t(
                                                            `release_relation_${rel ? rel.toLowerCase() : 'contained'}_tooltip`,
                                                        )}
                                                    >
                                                        {tag}
                                                    </option>
                                                )
                                            })}
                                        </Form.Select>,
                                    )}
                                </td>
                            )}
                            {columnVisible('mainlineState') && (
                                <td className='align-middle'>
                                    {columnField(
                                        'mainlineState',
                                        t('Project Mainline State'),
                                        <Form.Select
                                            onChange={(event) => changeMainlineState(release, event)}
                                            name='mainlineState'
                                        >
                                            {Object.values(MainlineState).map((state) => (
                                                <option
                                                    key={state}
                                                    value={state}
                                                    title={t(
                                                        `mainline_state_${state ? state.toLowerCase() : 'open'}_tooltip`,
                                                    )}
                                                    selected={state === release.mainlineState}
                                                >
                                                    {CommonUtils.Capitalize(state)}
                                                </option>
                                            ))}
                                        </Form.Select>,
                                    )}
                                </td>
                            )}
                            {columnVisible('comment') && (
                                <td className='align-middle'>
                                    {columnField(
                                        'comment',
                                        t('Comments'),
                                        <input
                                            type='text'
                                            className='form-control'
                                            placeholder={t('Enter comment')}
                                            defaultValue={release.comment}
                                            onChange={(event) => changeComment(release, event)}
                                        />,
                                    )}
                                </td>
                            )}
                            {columnVisible('actions') && (
                                <td className='align-middle text-center'>
                                    <Tooltip
                                        text={getLabel(
                                            'projects.linked-releases.actions.add-child',
                                            'Add child releases',
                                        )}
                                        className='me-2'
                                    >
                                        {columnAction('actions', 'add-child', 'Add child releases', (label) => (
                                            <BsPlusLg
                                                aria-label={label}
                                                className='cursor-pointer'
                                                size={20}
                                                onClick={() => addChildrenNode(release, pathIdToNode)}
                                            />
                                        ))}
                                    </Tooltip>
                                    <Tooltip text={getLabel('projects.linked-releases.actions.delete', t('Delete'))}>
                                        {columnAction('actions', 'delete', t('Delete'), (label) => (
                                            <BsFillTrashFill
                                                aria-label={label}
                                                size={20}
                                                className='cursor-pointer'
                                                onClick={() => removeNode(parentNode, release)}
                                            />
                                        ))}
                                    </Tooltip>
                                </td>
                            )}
                        </tr>
                    )}
                    {renderLinkedReleases(release.releaseLink, release, level + 1, pathIdToNode)}
                </>
            )
        })
    }

    const addChildrenNode = (release: ReleaseNode, idPathFromRoot: Array<string>) => {
        setShowReleaseModal(true)
        nodeToAddChildren.current = release
        linkedToReleases.current = idPathFromRoot
        addReleaseMode.current = ADD_RELEASE_MODES.CHILDREN
    }

    const addRootNode = () => {
        setShowReleaseModal(true)
        addReleaseMode.current = ADD_RELEASE_MODES.ROOT
    }

    const removeNode = (parentNode: ReleaseNode | undefined, removedRelease: ReleaseNode) => {
        nodeRefToRemove.current = {
            removedNode: removedRelease,
            parentNode: parentNode,
        }
        setShowConfirmDelete(true)
    }

    const loadDefaultNetwork = async (releaseNode: ReleaseNode) => {
        if (network === undefined) return
        const response = await ApiUtils.GET(`releases/${releaseNode.releaseId}/releases?transitive=true`)
        if (response.status === StatusCodes.UNAUTHORIZED) {
            MessageService.error(t('Session has expired'))
            return
        }
        if (response.status !== StatusCodes.OK) {
            MessageService.error(t('Error while processing'))
            return
        }

        const data = (await response.json()) as EmbeddedReleaseLinks | EmptyEmbeddedResponse
        const defaultNetwork =
            data._embedded !== undefined ? convertReleaseLinksToReleaseNodes(data._embedded['sw360:releaseLinks']) : []
        releaseNode.releaseLink = defaultNetwork
        setNetwork([
            ...network,
        ])
        showMessage('success')
    }

    const convertReleaseLinksToReleaseNodes = (releaseLinks: Array<ReleaseLink> | undefined): Array<ReleaseNode> => {
        if (releaseLinks === undefined) return []
        return releaseLinks.map((rel: ReleaseLink): ReleaseNode => {
            return {
                releaseId: rel.id,
                releaseName: rel.name,
                releaseVersion: rel.version,
                releaseRelationship: ReleaseRelationship.CONTAINED,
                mainlineState: MainlineState.OPEN,
                releaseLink: rel._embedded
                    ? convertReleaseLinksToReleaseNodes(rel._embedded['sw360:releaseLinks'])
                    : [],
                comment: '',
                componentId: rel.componentId,
            }
        })
    }

    const fetchNetwork = useCallback(async () => {
        const response = await ApiUtils.GET(`projects/network/${projectId}/linkedReleases`)
        if (response.status === StatusCodes.UNAUTHORIZED) {
            MessageService.error(t('Session has expired'))
            return
        }
        if (response.status !== StatusCodes.OK) {
            MessageService.error(t('Error while processing'))
            return
        }
        const data = (await response.json()) as Array<ReleaseNode>
        setNetwork(data)
    }, [
        projectId,
    ])

    const createReleaseNodeFromReleaseIds = (
        validSelectedReleases: Array<ReleaseDetail>,
        releasesInSameLevel: Array<string>,
    ) => {
        const releasesDuplicateInSameLevel = []
        const releaseNodes: Array<ReleaseNode> = []
        for (const rel of validSelectedReleases) {
            if (rel.id === undefined) continue
            if (!releasesInSameLevel.includes(rel.id)) {
                const newNode: ReleaseNode = {
                    releaseId: rel.id,
                    releaseRelationship: ReleaseRelationship.CONTAINED,
                    mainlineState: MainlineState.OPEN,
                    comment: '',
                    releaseLink: [],
                    releaseName: rel.name,
                    releaseVersion: rel.version,
                    componentId: rel._links['sw360:component'].href.split('/').at(-1),
                }
                releaseNodes.push(newNode)
            } else {
                releasesDuplicateInSameLevel.push(`${rel.name} (${rel.version})`)
            }
        }
        if (releasesDuplicateInSameLevel.length > 0) {
            setDuplicatedReleases(releasesDuplicateInSameLevel)
            showMessage('danger')
        }
        return releaseNodes
    }

    const showMessage = (variant: string) => {
        clearTimeout(showMessageTimeOut.current)
        setMessage({
            show: true,
            variant: variant,
        })
        showMessageTimeOut.current = window.setTimeout(() => {
            closeMessage()
        }, 7000)
    }

    const closeMessage = () => {
        setDuplicatedReleases([])
        setDisplayedCyclicLinks([])
        setMessage({
            ...message,
            show: false,
        })
    }

    const closeConfirmDeleteModal = () => {
        setShowConfirmDelete(false)
        nodeRefToRemove.current = undefined
    }

    const confirmToDelete = () => {
        CommonUtils.preserveScrollPosition(deleteSelectedNode)
    }

    const deleteSelectedNode = () => {
        if (network === undefined) return
        if (nodeRefToRemove.current === undefined) {
            closeConfirmDeleteModal()
            return
        }

        const parentNode = nodeRefToRemove.current.parentNode
        const removedNode = nodeRefToRemove.current.removedNode

        if (parentNode === undefined) {
            const newNetwork = [
                ...network,
            ].filter((rel) => rel.releaseId !== removedNode.releaseId)
            setNetwork([
                ...newNetwork,
            ])
            closeConfirmDeleteModal()
            return
        }

        parentNode.releaseLink = parentNode.releaseLink.filter(
            (rel: ReleaseNode) => rel.releaseId !== removedNode.releaseId,
        )
        setNetwork([
            ...network,
        ])
        closeConfirmDeleteModal()
    }

    const changeMainlineState = (release: ReleaseNode, event: React.ChangeEvent<HTMLSelectElement>) => {
        if (network === undefined) return
        release.mainlineState =
            Object.values(MainlineState).find((state) => state === event.target.value) ?? MainlineState.OPEN
        setNetwork([
            ...network,
        ])
    }

    const changeReleaseRelationship = (release: ReleaseNode, event: React.ChangeEvent<HTMLSelectElement>) => {
        if (network === undefined) return
        release.releaseRelationship =
            Object.values(ReleaseRelationship).find((rel) => rel === event.target.value) ??
            ReleaseRelationship.CONTAINED
        setNetwork([
            ...network,
        ])
    }

    const changeComment = (release: ReleaseNode, event: React.ChangeEvent<HTMLInputElement>) => {
        if (network === undefined) return
        release.comment = event.target.value
        setNetwork([
            ...network,
        ])
    }

    /*
        Handle change release version:
        - If changed version has cyclic link with parent and child releases => show warning message + not allow to change
        - If changed version already exists at the same level =>  show warning message + not allow to change
    */
    const updateReleaseOfNode = async (
        release: ReleaseNode,
        parentNode: ReleaseNode | undefined,
        releaseIdPath: Array<string>,
        event: React.ChangeEvent<HTMLSelectElement>,
    ) => {
        if (network === undefined) return
        closeMessage()
        const selectedReleaseId = event.target.value
        const selectedIndex = event.target.selectedIndex
        const selectedReleaseVersion = event.target.options[selectedIndex].text

        const subNodeIdsOfCurrentNode = getSubNodeIdsOfCurrentNode(release.releaseLink)
        const cyclicLinks = await getCyclicLinks(subNodeIdsOfCurrentNode, releaseIdPath, selectedReleaseId)

        if (!CommonUtils.isNullEmptyOrUndefinedArray(cyclicLinks)) {
            setDuplicatedReleases([])
            event.target.value = release.releaseId
            setDisplayedCyclicLinks(cyclicLinks)
            showMessage('danger')
            return
        }

        setDisplayedCyclicLinks([])
        if (parentNode === undefined) {
            if (
                Object.values(network)
                    .map((rel) => rel.releaseId)
                    .includes(selectedReleaseId)
            ) {
                setDuplicatedReleases([
                    `${release.releaseName} (${selectedReleaseVersion})`,
                ])
                event.target.value = release.releaseId
                showMessage('danger')
                return
            }
            release.releaseId = selectedReleaseId
            release.releaseVersion = selectedReleaseVersion
            setNetwork([
                ...network,
            ])
        } else {
            if (
                Object.values(parentNode.releaseLink)
                    .map((rel) => rel.releaseId)
                    .includes(selectedReleaseId)
            ) {
                setDuplicatedReleases([
                    `${release.releaseName} (${selectedReleaseVersion})`,
                ])
                event.target.value = release.releaseId
                showMessage('danger')
                return
            }
            release.releaseId = selectedReleaseId
            release.releaseVersion = selectedReleaseVersion
            setNetwork([
                ...network,
            ])
        }
    }

    const getSubNodeIdsOfCurrentNode = (subNodes: Array<ReleaseNode>): Array<string> => {
        if (CommonUtils.isNullEmptyOrUndefinedArray(subNodes)) return []
        const subNodeIds: Array<string> = []
        for (const subNode of subNodes) {
            subNodeIds.push(subNode.releaseId)
            subNodeIds.push(...getSubNodeIdsOfCurrentNode(subNode.releaseLink))
        }
        return subNodeIds
    }

    // Fetch other versions of release when clicking on select version box
    const fetchOtherVersionsOfRelease = async (release: ReleaseNode) => {
        if (network === undefined) return
        if (!(release.otherReleaseVersions === undefined)) return
        const response = await ApiUtils.GET(`components/${release.componentId}/releases`)
        if (response.status === StatusCodes.UNAUTHORIZED) {
            MessageService.error(t('Session has expired'))
            return
        }
        if (response.status !== StatusCodes.OK) {
            MessageService.error(t('Error while processing'))
            return
        }
        const releases = (await response.json()) as Embedded<ReleaseLink, 'sw360:releaseLinks'>

        const otherVersions = Object.values(releases._embedded['sw360:releaseLinks']).map((rel) => {
            return {
                version: rel.version,
                id: rel.id,
            }
        })

        release.otherReleaseVersions = otherVersions

        setNetwork([
            ...network,
        ])
    }

    const compareWithDefault = async () => {
        if (network === undefined) return
        if (compareSpinner.current !== null) {
            compareSpinner.current.style.display = 'inline-block'
        }

        const response = await ApiUtils.POST('projects/network/compareDefaultNetwork', network)
        const comparedNetwork = (await response.json()) as Array<ReleaseNode>
        setNetwork(comparedNetwork)

        if (compareSpinner.current !== null) {
            compareSpinner.current.style.display = 'none'
        }
    }

    const getCyclicLinks = async (
        linkedReleases: Array<string>,
        linkedToReleases: Array<string>,
        checkingReleaseId: string,
    ): Promise<Array<string>> => {
        const cyclicCheckPayload: CheckCyclicLinkPayload = {
            linkedReleases: linkedReleases,
            linkedToReleases: linkedToReleases,
        }
        const response = await ApiUtils.POST(`releases/${checkingReleaseId}/checkCyclicLink`, cyclicCheckPayload)
        const cyclicLinks: Array<string> = []
        if (response.status == StatusCodes.MULTI_STATUS) {
            const data = (await response.json()) as Array<CheckCyclicResponse>
            for (const cyclicResponse of data) {
                if (cyclicResponse.status == StatusCodes.CONFLICT) {
                    if (!cyclicLinks.includes(cyclicResponse.message.trim())) {
                        cyclicLinks.push(cyclicResponse.message.trim())
                    }
                }
            }
        }
        return cyclicLinks
    }

    // From selected releases **selectedReleases**, ignore cyclically linked releases. Return valid releases.
    const getNotCyclicReleaseToLink = async () => {
        const validSelectedReleases: Array<ReleaseDetail> = []
        const cyclicLinks: Array<string> = []
        for (const release of selectedReleases) {
            if (release.id === undefined) continue
            const cyclicLinksOfRelease = await getCyclicLinks([], linkedToReleases.current ?? [], release.id)
            if (Array.isArray(cyclicLinksOfRelease) && cyclicLinksOfRelease.length === 0) {
                validSelectedReleases.push(release)
            }
            cyclicLinks.push(...(cyclicLinksOfRelease ?? []))
        }
        setDisplayedCyclicLinks(cyclicLinks)
        if (cyclicLinks.length > 0) {
            showMessage('danger')
        }
        return validSelectedReleases
    }

    useEffect(() => {
        if (selectedReleases.length === 0) return
        if (addReleaseMode.current === ADD_RELEASE_MODES.ROOT) {
            setDisplayedCyclicLinks([])
            const newReleaseNodes = createReleaseNodeFromReleaseIds(
                selectedReleases,
                (network ?? []).map((rel) => rel.releaseId),
            )
            setNetwork([
                ...(network ?? []),
                ...newReleaseNodes,
            ])
            addReleaseMode.current = undefined
        } else {
            getNotCyclicReleaseToLink()
                .then((validSelectedReleases) => {
                    if (nodeToAddChildren.current === undefined || network === undefined) return
                    const newReleaseNodes = createReleaseNodeFromReleaseIds(
                        validSelectedReleases,
                        nodeToAddChildren.current.releaseLink.map((rel) => rel.releaseId),
                    )
                    nodeToAddChildren.current.releaseLink = [
                        ...nodeToAddChildren.current.releaseLink,
                        ...newReleaseNodes,
                    ]
                    setNetwork([
                        ...network,
                    ])
                    linkedToReleases.current = undefined
                    nodeToAddChildren.current = undefined
                    addReleaseMode.current = undefined
                })
                .catch(() => {
                    linkedToReleases.current = undefined
                    nodeToAddChildren.current = undefined
                    addReleaseMode.current = undefined
                })
        }
        setSelectedReleases([])
    }, [
        selectedReleases,
    ])

    useEffect(() => {
        if (projectId === undefined) {
            setNetwork([])
            return
        }
        fetchNetwork().catch((err) => console.error(err))
    }, [
        projectId,
    ])

    useEffect(() => {
        setProjectPayload({
            ...projectPayload,
            dependencyNetwork: network,
        })
    }, [
        network,
    ])

    return (
        <div className='row mb-4'>
            <div className='header'>
                <h6 className='fw-bold text-uppercase'>
                    {header ?? t('Linked Releases')}
                    <hr className='my-2 mb-2' />
                </h6>
                <LinkedTableAction
                    table='linked-releases'
                    action='compare'
                    label={t('Compare with default network')}
                >
                    {(label) => (
                        <Button
                            variant='outline-success'
                            className='float-start'
                            onClick={() => void compareWithDefault()}
                        >
                            {label}{' '}
                            <Spinner
                                ref={compareSpinner}
                                className='spinner'
                                size='sm'
                                style={{
                                    display: 'none',
                                }}
                            />
                        </Button>
                    )}
                </LinkedTableAction>
            </div>
            <div className='px-0'>
                {network ? (
                    <>
                        <Alert
                            show={message.show}
                            onClose={() => closeMessage()}
                            variant={message.variant}
                            dismissible
                        >
                            <b>
                                <BsInfoCircle size={20} /> {message.variant === 'danger' ? t('Warning') : t('Success')}:
                            </b>
                            {message.variant === 'danger' ? (
                                <p>
                                    <>
                                        {!CommonUtils.isNullEmptyOrUndefinedArray(duplicatedReleases) && (
                                            <div>
                                                {t('Duplicated Releases')}: <b>{duplicatedReleases.join(', ')}</b>
                                            </div>
                                        )}
                                    </>
                                    <>
                                        {!CommonUtils.isNullEmptyOrUndefinedArray(displayedCyclicLinks) &&
                                            Object.values(displayedCyclicLinks).map((cyclicLink) => (
                                                <div key={cyclicLink}>
                                                    {t('Cyclic Hierarchy')}: <b>{cyclicLink}</b>
                                                </div>
                                            ))}
                                    </>
                                </p>
                            ) : (
                                <> {t('Default network is loaded successfully')}</>
                            )}
                        </Alert>
                        <LinkedReleasesTable
                            visibleColumns={visibleColumns}
                            headers={{
                                name: columnHeader('name', t('Release name')),
                                version: columnHeader('version', t('Release version'), true),
                                reload: columnHeader('reload', t('Reload Info'), true),
                                releaseRelation: columnHeader('releaseRelation', t('Release Relation'), true),
                                mainlineState: columnHeader('mainlineState', t('Project Mainline State'), true),
                                comment: columnHeader('comment', t('Comments'), true),
                                actions: columnHeader('actions', t('Actions'), true),
                            }}
                        >
                            <tbody
                                style={{
                                    fontSize: '1rem',
                                }}
                            >
                                {renderLinkedReleases(network)}
                            </tbody>
                        </LinkedReleasesTable>
                        <LinkedTableAction
                            table='linked-releases'
                            action='add'
                            label={t('Add Releases')}
                        >
                            {(label) => (
                                <Button
                                    variant='secondary'
                                    className='mt-2'
                                    onClick={() => addRootNode()}
                                >
                                    {label}
                                </Button>
                            )}
                        </LinkedTableAction>
                    </>
                ) : (
                    <div className='col-12 text-center'>
                        <Spinner className='spinner' />
                    </div>
                )}
                <SearchReleasesModal
                    projectId={projectId}
                    show={
                        showReleaseModal &&
                        actionEnabled(addReleaseMode.current === ADD_RELEASE_MODES.CHILDREN ? 'add-child' : 'add')
                    }
                    setShow={setShowReleaseModal}
                    onSelect={setSelectedReleases}
                    showSubProjectReleases={true}
                />
                <Modal
                    className='modal-danger'
                    show={
                        showConfirmDelete &&
                        actionEnabled('delete') &&
                        !isHidden('projects.linked-releases.columns.actions')
                    }
                    setShow={setShowConfirmDelete}
                    restoreFocus={false}
                    backdrop='static'
                    centered
                    size='lg'
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <BsQuestionCircle size={20} /> {t('Delete link to release')}?
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {nodeRefToRemove.current && (
                            <p>
                                {t('Do you really want to remove the link to release')}{' '}
                                <b>
                                    {`${nodeRefToRemove.current.removedNode.releaseName} (${nodeRefToRemove.current.removedNode.releaseVersion})`}
                                </b>{' '}
                                ?
                            </p>
                        )}
                    </Modal.Body>
                    <Modal.Footer className='justify-content-end'>
                        <Button
                            type='button'
                            data-bs-dismiss='modal'
                            variant='secondary'
                            className='me-2'
                            onClick={closeConfirmDeleteModal}
                        >
                            {t('Cancel')}
                        </Button>
                        <Button
                            type='button'
                            variant='danger'
                            onClick={confirmToDelete}
                        >
                            {t('Delete Link')}
                        </Button>
                    </Modal.Footer>
                </Modal>
            </div>
        </div>
    )
}

const compare = (prevState: IProps, nextState: IProps) => {
    return prevState.projectId === nextState.projectId
}

export default React.memo(EditDependencyNetwork, compare)
