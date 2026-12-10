// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useTranslations } from 'next-intl'
import { SelectCountry, SelectUsersDialog } from 'next-sw360'
import { type JSX, useState } from 'react'
import { BsXCircle } from 'react-icons/bs'
import ProjectFieldCustomization from '@/components/sw360/UiCustomization/ProjectFieldCustomization'
import { useUiCustomization } from '@/contexts'
import { PROJECT_UI_CUSTOMIZATION_IDS, ProjectPayload } from '@/object-types'
import DepartmentModal from './DepartmentModal'

interface Props {
    isNewProject?: boolean
    projectPayload: ProjectPayload
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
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

export default function Roles({
    isNewProject = false,
    projectPayload,
    setProjectPayload,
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
    const { isHidden, isReadOnly } = useUiCustomization()
    const isRestricted = (field: keyof typeof PROJECT_UI_CUSTOMIZATION_IDS.fields) => {
        if (isNewProject && field === 'businessUnit') return false
        const id = PROJECT_UI_CUSTOMIZATION_IDS.fields[field]
        return isHidden(id) || isReadOnly(id)
    }

    const [showDepartmentModal, setShowDepartmentModal] = useState<boolean>(false)
    const [dialogOpenModerators, setDialogOpenModerators] = useState(false)
    const [dialogOpenProjectOwner, setDialogOpenProjectOwner] = useState(false)
    const [dialogOpenContributors, setDialogOpenContributors] = useState(false)
    const [dialogOpenSecurityResponsibles, setDialogOpenSecurityResponsibles] = useState(false)
    const [dialogOpenProjectManager, setDialogOpenProjectManager] = useState(false)
    const [dialogOpenLeadArchitect, setDialogOpenLeadArchitect] = useState(false)

    const safeValues = (value: Record<string, string> | null | undefined) => Object.values(value ?? {})
    const resolvedProjectResponsible =
        Object.keys(projectResponsible ?? {}).length > 0 ? projectResponsible : projectManager
    const resolvedProjectResponsibleValues = safeValues(resolvedProjectResponsible)
    const resolvedProjectResponsibleValue = resolvedProjectResponsibleValues[0] ?? ''

    const updateField = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>) => {
        setProjectPayload({
            ...projectPayload,
            [e.target.name]: e.target.value,
        })
    }

    const setModeratorsToPayload = (users: { [k: string]: string }) => {
        setModerators(users)
        setProjectPayload({
            ...projectPayload,
            moderators: Object.keys(users),
        })
    }

    const handleClearModerators = () => {
        setModerators({})
        setProjectPayload({
            ...projectPayload,
            moderators: [],
        })
    }

    const setContributorsToPayload = (users: { [k: string]: string }) => {
        setContributors(users)
        setProjectPayload({
            ...projectPayload,
            contributors: Object.keys(users),
        })
    }

    const handleClearContributors = () => {
        setContributors({})
        setProjectPayload({
            ...projectPayload,
            contributors: [],
        })
    }

    const setSecurityResponsiblesToPayload = (users: { [k: string]: string }) => {
        setSecurityResponsibles(users)
        setProjectPayload({
            ...projectPayload,
            securityResponsibles: Object.keys(users),
        })
    }

    const handleClearSecurityResponsibles = () => {
        setSecurityResponsibles({})
        setProjectPayload({
            ...projectPayload,
            securityResponsibles: [],
        })
    }

    const setProjectOwnerToPayload = (user: { [k: string]: string }) => {
        const userEmails = Object.keys(user)
        if (userEmails.length === 0) {
            setProjectOwner({})
            setProjectPayload({
                ...projectPayload,
                projectOwner: '',
            })
        } else {
            setProjectOwner(user)
            setProjectPayload({
                ...projectPayload,
                projectOwner: userEmails[0],
            })
        }
    }

    const handleClearProjectOwner = () => {
        setProjectOwner({})
        setProjectPayload({
            ...projectPayload,
            projectOwner: '',
        })
    }

    const setProjectManagerToPayload = (user: { [k: string]: string }) => {
        const userEmails = Object.keys(user)
        const selected = userEmails.length === 0 ? {} : user
        setProjectManager(selected)
        if (typeof setProjectResponsible === 'function') {
            setProjectResponsible(selected)
        }
        setProjectPayload({
            ...projectPayload,
            projectResponsible: userEmails.length === 0 ? '' : userEmails[0],
        })
    }

    const handleClearProjectManager = () => {
        setProjectManager({})
        if (typeof setProjectResponsible === 'function') {
            setProjectResponsible({})
        }
        setProjectPayload({
            ...projectPayload,
            projectResponsible: '',
        })
    }

    const setLeadArchitectToPayload = (user: { [k: string]: string }) => {
        const userEmails = Object.keys(user)
        if (userEmails.length === 0) {
            setLeadArchitect({})
            setProjectPayload({
                ...projectPayload,
                leadArchitect: '',
            })
        } else {
            setLeadArchitect(user)
            setProjectPayload({
                ...projectPayload,
                leadArchitect: userEmails[0],
            })
        }
    }

    const handleClearLeadArchitect = () => {
        setLeadArchitect({})
        setProjectPayload({
            ...projectPayload,
            leadArchitect: '',
        })
    }

    const setDepartmentToPayload = (department: string) => {
        setProjectPayload({
            ...projectPayload,
            businessUnit: department,
        })
    }

    const handleClearDepartment = () => {
        setProjectPayload({
            ...projectPayload,
            businessUnit: '',
        })
    }

    return (
        <>
            <DepartmentModal
                show={showDepartmentModal && !isRestricted('businessUnit')}
                setShow={setShowDepartmentModal}
                department={projectPayload.businessUnit ?? ''}
                setDepartment={setDepartmentToPayload}
                multiple={false}
            />
            <div className='row mb-4'>
                <h6 className='header pb-2 px-2'>{t('Roles')}</h6>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='businessUnit'
                            defaultLabel={t('Group')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.group'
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
                                        className='form-control cursor-pointer'
                                        id='addProjects.group'
                                        aria-label={t('Group')}
                                        placeholder={t('Click to edit')}
                                        readOnly={true}
                                        value={projectPayload.businessUnit ?? ''}
                                        required
                                        onClick={() => setShowDepartmentModal(true)}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearDepartment}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='projectResponsible'
                            defaultLabel={t('Project Manager')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.projectManager'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        placeholder={t('Click to edit')}
                                        id='addProjects.projectManager'
                                        aria-label={t('Project Manager')}
                                        readOnly={true}
                                        name='projectManager'
                                        onClick={() => setDialogOpenProjectManager(true)}
                                        value={resolvedProjectResponsibleValue}
                                    />
                                    <SelectUsersDialog
                                        show={dialogOpenProjectManager && !isRestricted('projectResponsible')}
                                        setShow={setDialogOpenProjectManager}
                                        setSelectedUsers={setProjectManagerToPayload}
                                        selectedUsers={resolvedProjectResponsible ?? {}}
                                        multiple={false}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearProjectManager}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='projectOwner'
                            defaultLabel={t('Project Owner')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.projectOwner'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        placeholder={t('Click to edit')}
                                        id='addProjects.projectOwner'
                                        aria-label={t('Project Owner')}
                                        readOnly={true}
                                        name='projectOwner'
                                        onClick={() => setDialogOpenProjectOwner(true)}
                                        value={safeValues(projectOwner).length === 0 ? '' : safeValues(projectOwner)[0]}
                                    />
                                    <SelectUsersDialog
                                        show={dialogOpenProjectOwner && !isRestricted('projectOwner')}
                                        setShow={setDialogOpenProjectOwner}
                                        setSelectedUsers={setProjectOwnerToPayload}
                                        selectedUsers={projectOwner ?? {}}
                                        multiple={false}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearProjectOwner}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='ownerAccountingUnit'
                            defaultLabel={t('Owner Accounting Unit')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.ownerAccountingUnit'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control'
                                        aria-label={t('Owner Accounting Unit')}
                                        id='addProjects.ownerAccountingUnit'
                                        placeholder={t('owner_account_unit')}
                                        name='ownerAccountingUnit'
                                        onChange={updateField}
                                        value={projectPayload.ownerAccountingUnit ?? ''}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='ownerGroup'
                            defaultLabel={t('Owner Billing Group')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.ownerBillingGroup'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control'
                                        aria-label={t('Owner Billing Group')}
                                        id='addProjects.ownerGroup'
                                        placeholder={t('Enter Owner Billing Group')}
                                        name='ownerGroup'
                                        onChange={updateField}
                                        value={projectPayload.ownerGroup ?? ''}
                                    />
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='ownerCountry'
                            defaultLabel={t('Owner Country')}
                        >
                            {(label) => (
                                <SelectCountry
                                    label={label}
                                    selectCountry={updateField}
                                    value={projectPayload.ownerCountry ?? ''}
                                />
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='leadArchitect'
                            defaultLabel={t('Lead Architect')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.leadArchitect'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        placeholder={t('Click to edit')}
                                        id='addProjects.leadArchitect'
                                        aria-label={t('Lead Architect')}
                                        readOnly={true}
                                        name='leadArchitect'
                                        onClick={() => setDialogOpenLeadArchitect(true)}
                                        value={
                                            safeValues(leadArchitect).length === 0 ? '' : safeValues(leadArchitect)[0]
                                        }
                                    />
                                    <SelectUsersDialog
                                        show={dialogOpenLeadArchitect && !isRestricted('leadArchitect')}
                                        setShow={setDialogOpenLeadArchitect}
                                        setSelectedUsers={setLeadArchitectToPayload}
                                        selectedUsers={leadArchitect ?? {}}
                                        multiple={false}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearLeadArchitect}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='moderators'
                            defaultLabel={t('Moderators')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.moderators'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        id='addProjects.moderators'
                                        aria-label={t('Moderators')}
                                        placeholder={t('Click to edit')}
                                        readOnly={true}
                                        name='moderators'
                                        value={safeValues(moderators).join(', ')}
                                        onClick={() => setDialogOpenModerators(true)}
                                    />
                                    <SelectUsersDialog
                                        show={dialogOpenModerators && !isRestricted('moderators')}
                                        setShow={setDialogOpenModerators}
                                        setSelectedUsers={setModeratorsToPayload}
                                        selectedUsers={moderators ?? {}}
                                        multiple={true}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearModerators}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='contributors'
                            defaultLabel={t('Contributors')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.contributors'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        id='addProjects.contributors'
                                        aria-label={t('Contributors')}
                                        placeholder={t('Click to edit')}
                                        readOnly={true}
                                        name='contributors'
                                        value={safeValues(contributors).join(', ')}
                                        onClick={() => setDialogOpenContributors(true)}
                                    />
                                    <SelectUsersDialog
                                        show={dialogOpenContributors && !isRestricted('contributors')}
                                        setShow={setDialogOpenContributors}
                                        setSelectedUsers={setContributorsToPayload}
                                        selectedUsers={contributors ?? {}}
                                        multiple={true}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearContributors}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='securityResponsibles'
                            defaultLabel={t('Security Responsibles')}
                            isNewProject={isNewProject}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.securityResponsibles'
                                        className='form-label fw-medium'
                                    >
                                        {label}
                                    </label>
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        id='addProjects.securityResponsibles'
                                        aria-label={t('Security Responsibles')}
                                        placeholder={t('Click to edit')}
                                        readOnly={true}
                                        name='securityResponsibles'
                                        value={safeValues(securityResponsibles).join(', ')}
                                        onClick={() => setDialogOpenSecurityResponsibles(true)}
                                    />
                                    <SelectUsersDialog
                                        show={dialogOpenSecurityResponsibles && !isRestricted('securityResponsibles')}
                                        setShow={setDialogOpenSecurityResponsibles}
                                        setSelectedUsers={setSecurityResponsiblesToPayload}
                                        selectedUsers={securityResponsibles ?? {}}
                                        multiple={true}
                                    />
                                    <div
                                        className='form-text'
                                        onClick={handleClearSecurityResponsibles}
                                    >
                                        {' '}
                                        <BsXCircle size={20} />
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
            </div>
        </>
    )
}
