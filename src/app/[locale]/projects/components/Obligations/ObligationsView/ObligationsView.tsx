// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useTranslations } from 'next-intl'
import { Dispatch, type JSX, SetStateAction, useState } from 'react'
import { Nav, Tab } from 'react-bootstrap'
import { UiCustomizationTarget } from '@/components/sw360/UiCustomization/UiCustomization'
import { useUiCustomization } from '@/contexts'
import { ActionType, ObligationEntry, ObligationType } from '@/object-types'
import AllObligations from './AllObligations'
import LicenseObligation from './LicenseObligation'
import ObligationTab from './ObligationTab'

interface Props {
    projectId: string
    actionType: ActionType
    payload?: ObligationEntry
    setPayload?: Dispatch<SetStateAction<ObligationEntry>>
}

export default function ObligationView({ projectId, actionType, payload, setPayload }: Props): JSX.Element {
    const t = useTranslations('default')
    const { isHidden } = useUiCustomization()
    const [selected, setSelected] = useState('license-obligation')
    const tabs = [
        ...(actionType === ActionType.DETAIL
            ? [
                  {
                      key: 'deferred-obligation',
                      label: t('Deferred Obligation'),
                  },
              ]
            : []),
        {
            key: 'license-obligation',
            label: t('License Obligation'),
        },
        {
            key: 'component-obligation',
            label: t('Component Obligation'),
        },
        {
            key: 'project-obligation',
            label: t('Project Obligation'),
        },
        {
            key: 'organisation-obligation',
            label: t('Organisation Obligation'),
        },
    ]
    const id = (key: string) => `projects.obligations.tab.${key}`
    const active = tabs.some((tab) => tab.key === selected && !isHidden(id(tab.key)))
        ? selected
        : tabs.find((tab) => !isHidden(id(tab.key)))?.key

    return (
        <Tab.Container
            activeKey={active ?? ''}
            onSelect={(key) => {
                if (key && !isHidden(id(key))) setSelected(key)
            }}
            mountOnEnter={true}
            unmountOnExit={true}
        >
            <Nav
                variant='tabs'
                className='mb-3'
            >
                {tabs.map((tab) => (
                    <Nav.Item key={tab.key}>
                        <UiCustomizationTarget
                            id={id(tab.key)}
                            defaultLabel={tab.label}
                        >
                            {(label) => <Nav.Link eventKey={tab.key}>{label}</Nav.Link>}
                        </UiCustomizationTarget>
                    </Nav.Item>
                ))}
            </Nav>
            <Tab.Content>
                {actionType === ActionType.DETAIL && (
                    <Tab.Pane eventKey='deferred-obligation'>
                        <AllObligations projectId={projectId} />
                    </Tab.Pane>
                )}
                <Tab.Pane eventKey='license-obligation'>
                    <LicenseObligation
                        projectId={projectId}
                        actionType={actionType}
                        payload={payload}
                        setPayload={setPayload}
                    />
                </Tab.Pane>
                <Tab.Pane eventKey='component-obligation'>
                    <ObligationTab
                        projectId={projectId}
                        actionType={actionType}
                        payload={payload}
                        setPayload={setPayload}
                        obligationType={ObligationType.COMPONENT_OBLIGATION}
                    />
                </Tab.Pane>
                <Tab.Pane eventKey='project-obligation'>
                    <ObligationTab
                        projectId={projectId}
                        actionType={actionType}
                        payload={payload}
                        setPayload={setPayload}
                        obligationType={ObligationType.PROJECT_OBLIGATION}
                    />
                </Tab.Pane>
                <Tab.Pane eventKey='organisation-obligation'>
                    <ObligationTab
                        projectId={projectId}
                        actionType={actionType}
                        payload={payload}
                        setPayload={setPayload}
                        obligationType={ObligationType.ORGANISATION_OBLIGATION}
                    />
                </Tab.Pane>
            </Tab.Content>
        </Tab.Container>
    )
}
