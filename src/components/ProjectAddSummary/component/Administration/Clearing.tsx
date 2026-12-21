// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'
import { useTranslations } from 'next-intl'
import { ShowInfoOnHover } from 'next-sw360'
import { type JSX, useEffect } from 'react'
import DateField from '@/components/DateField'
import ProjectFieldCustomization from '@/components/sw360/UiCustomization/ProjectFieldCustomization'

import { useConfigValue } from '@/contexts'
import { ProjectPayload, UIConfigKeys } from '@/object-types'
import { CommonUtils } from '@/utils/index'

interface Props {
    projectPayload: ProjectPayload
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
}

export default function Clearing({ projectPayload, setProjectPayload }: Props): JSX.Element {
    const t = useTranslations('default')
    const CLEARING_STATE_INFO = `Open: \n In Progress: \n Closed:`

    // Configs from backend
    const projectClearingTeams = useConfigValue(UIConfigKeys.UI_CLEARING_TEAMS) as string[] | null
    const unknownClearingTeamEnabled = useConfigValue(UIConfigKeys.UI_CLEARING_TEAM_UNKNOWN_ENABLED) as boolean | null

    useEffect(() => {
        if (CommonUtils.isNullEmptyOrUndefinedString(projectPayload.clearingTeam)) {
            if (!CommonUtils.isNullEmptyOrUndefinedArray(projectClearingTeams)) {
                setProjectPayload({
                    ...projectPayload,
                    clearingTeam: projectClearingTeams[1],
                })
            } else if (unknownClearingTeamEnabled) {
                setProjectPayload({
                    ...projectPayload,
                    clearingTeam: 'UNKNOWN',
                })
            }
        }
    }, [
        projectClearingTeams,
        unknownClearingTeamEnabled,
    ])

    const updateInputField = (event: React.ChangeEvent<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>) => {
        setProjectPayload({
            ...projectPayload,
            [event.target.name]: event.target.value,
        })
    }

    // local state and validation are handled by DateField component

    return (
        <>
            <div className='row mb-4'>
                <h6 className='header pb-2 px-2'>{t('Clearing')}</h6>
                <div className='row with-divider py-3'>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='clearingState'
                            defaultLabel={t('Clearing State')}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.clearingState'
                                        className='form-label fw-bold'
                                    >
                                        {label}
                                    </label>
                                    <select
                                        className='form-select'
                                        id='addProjects.clearingState'
                                        aria-describedby='addProjects.clearingState.HelpBlock'
                                        name='clearingState'
                                        value={projectPayload.clearingState ?? 'OPEN'}
                                        onChange={updateInputField}
                                    >
                                        <option value='OPEN'>{t('Open')}</option>
                                        <option value='IN_PROGRESS'>{t('In Progress')}</option>
                                        <option value='CLOSED'>{t('Closed')}</option>
                                    </select>
                                    <div
                                        className='form-text'
                                        id='addProjects.clearingState.HelpBlock'
                                    >
                                        <ShowInfoOnHover text={CLEARING_STATE_INFO} />{' '}
                                        {t('Learn more about project clearing state')}
                                    </div>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='clearingTeam'
                            defaultLabel={t('Clearing Team')}
                        >
                            {(label) => (
                                <>
                                    <label
                                        htmlFor='addProjects.clearingTeam'
                                        className='form-label fw-bold'
                                    >
                                        {label}
                                    </label>
                                    <select
                                        className='form-select'
                                        id='addProjects.clearingTeam'
                                        aria-label='Clearing Team'
                                        name='clearingTeam'
                                        value={projectPayload.clearingTeam ?? 'UNKNOWN'}
                                        onChange={updateInputField}
                                    >
                                        {unknownClearingTeamEnabled && (
                                            <option value={'UNKNOWN'}>{t('Unknown')}</option>
                                        )}
                                        {projectClearingTeams &&
                                            projectClearingTeams.map((team) => (
                                                <option
                                                    value={team}
                                                    key={team}
                                                >
                                                    {team}
                                                </option>
                                            ))}
                                    </select>
                                </>
                            )}
                        </ProjectFieldCustomization>
                    </div>
                    <div className='col-lg-4'>
                        <ProjectFieldCustomization
                            field='preevaluationDeadline'
                            defaultLabel={t('Deadline for pre-evaluation')}
                        >
                            {(label) => (
                                <DateField
                                    id='addProjects.deadlinePreEvaluation'
                                    name='preevaluationDeadline'
                                    ariaLabel='Deadline for pre-evaluation'
                                    label={label}
                                    placeholder='Pre-evaluation date YYYY-MM-DD'
                                    value={projectPayload.preevaluationDeadline ?? ''}
                                    onChange={(normalized) => {
                                        setProjectPayload({
                                            ...projectPayload,
                                            preevaluationDeadline: normalized,
                                        })
                                    }}
                                />
                            )}
                        </ProjectFieldCustomization>
                    </div>
                </div>
                <div className='row with-divider py-3'>
                    <ProjectFieldCustomization
                        field='clearingSummary'
                        defaultLabel={t('Clearing summary')}
                    >
                        {(label) => (
                            <>
                                <label
                                    htmlFor='addProjects.clearingSummary'
                                    className='form-label fw-bold'
                                >
                                    {label}
                                </label>
                                <textarea
                                    className='form-control textarea-summary'
                                    aria-label='Clearing Summary'
                                    id='addProjects.clearingSummary'
                                    name='clearingSummary'
                                    value={projectPayload.clearingSummary}
                                    onChange={updateInputField}
                                ></textarea>
                            </>
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row with-divider py-3'>
                    <ProjectFieldCustomization
                        field='specialRisksOSS'
                        defaultLabel={t('Special risk Open Source Software')}
                    >
                        {(label) => (
                            <>
                                <label
                                    htmlFor='addProjects.specialRiskOpenSourceSoftware'
                                    className='form-label fw-bold'
                                >
                                    {label}
                                </label>
                                <textarea
                                    className='form-control'
                                    id='addProjects.specialRiskOpenSourceSoftware'
                                    aria-label='Special Risk Open Source Software'
                                    style={{
                                        height: '120px',
                                    }}
                                    name='specialRisksOSS'
                                    value={projectPayload.specialRisksOSS}
                                    onChange={updateInputField}
                                ></textarea>
                            </>
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row with-divider py-3'>
                    <ProjectFieldCustomization
                        field='generalRisks3rdParty'
                        defaultLabel={t('General risks 3rd party software')}
                    >
                        {(label) => (
                            <>
                                <label
                                    htmlFor='addProjects.generalRiskThirdPartySoftware'
                                    className='form-label fw-bold'
                                >
                                    {label}
                                </label>
                                <textarea
                                    className='form-control'
                                    id='addProjects.generalRiskThirdPartySoftware'
                                    aria-label={t('General risks 3rd party software')}
                                    style={{
                                        height: '120px',
                                    }}
                                    name='generalRisks3rdParty'
                                    value={projectPayload.generalRisks3rdParty}
                                    onChange={updateInputField}
                                ></textarea>
                            </>
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row with-divider py-3'>
                    <ProjectFieldCustomization
                        field='specialRisks3rdParty'
                        defaultLabel={t('Special risks 3rd party software')}
                    >
                        {(label) => (
                            <>
                                <label
                                    htmlFor='addProjects.specialRiskThirdPartySoftware'
                                    className='form-label fw-bold'
                                >
                                    {label}
                                </label>
                                <textarea
                                    className='form-control'
                                    id='addProjects.specialRiskThirdPartySoftware'
                                    aria-label='Special risk 3rd party software'
                                    style={{
                                        height: '120px',
                                    }}
                                    name='specialRisks3rdParty'
                                    value={projectPayload.specialRisks3rdParty}
                                    onChange={updateInputField}
                                ></textarea>
                            </>
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row with-divider py-3'>
                    <ProjectFieldCustomization
                        field='deliveryChannels'
                        defaultLabel={t('Sales and delivery channels')}
                    >
                        {(label) => (
                            <>
                                <label
                                    htmlFor='addProjects.salesAndDeliveryChannels'
                                    className='form-label fw-bold'
                                >
                                    {label}
                                </label>
                                <textarea
                                    className='form-control'
                                    id='addProjects.salesAndDeliveryChannels'
                                    aria-label='Sales and delivery channels'
                                    style={{
                                        height: '120px',
                                    }}
                                    name='deliveryChannels'
                                    value={projectPayload.deliveryChannels}
                                    onChange={updateInputField}
                                ></textarea>
                            </>
                        )}
                    </ProjectFieldCustomization>
                </div>
                <div className='row with-divider py-3'>
                    <ProjectFieldCustomization
                        field='remarksAdditionalRequirements'
                        defaultLabel={t('Remarks additional requirements')}
                    >
                        {(label) => (
                            <>
                                <label
                                    htmlFor='addProjects.remarksAdditionalRequirements'
                                    className='form-label fw-bold'
                                >
                                    {label}
                                </label>
                                <textarea
                                    className='form-control'
                                    id='addProjects.remarksAdditionalRequirements'
                                    aria-label='Remarks additional requirements'
                                    style={{
                                        height: '120px',
                                    }}
                                    name='remarksAdditionalRequirements'
                                    value={projectPayload.remarksAdditionalRequirements}
                                    onChange={updateInputField}
                                ></textarea>
                            </>
                        )}
                    </ProjectFieldCustomization>
                </div>
            </div>
        </>
    )
}
