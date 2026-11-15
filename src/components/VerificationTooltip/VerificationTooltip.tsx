// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { useTranslations } from 'next-intl'
import { type JSX } from 'react'
import { OverlayTrigger, Popover, Tooltip } from 'react-bootstrap'
import { BsInfoCircle } from 'react-icons/bs'
import { VerificationStateInfo } from '@/object-types'

interface Props {
    verificationStateInfos?: Array<VerificationStateInfo>
}

const VerificationStateFormater = ({ stateInfo }: { stateInfo: VerificationStateInfo }) => {
    return (
        <li>
            <span className='formatedMessageForVulHeader'>
                <b>{stateInfo.verificationState} </b>
                <span className='formatedMessageForVulDate'>({stateInfo.checkedOn})</span>
            </span>
            <span className='formatedMessageForVulItem'>
                <i>Checked By: </i>
                <span>{stateInfo.checkedBy}</span>
            </span>
            <span className='formatedMessageForVulItem'>
                <i>Action: </i>
                <span></span>
            </span>
            <span className='formatedMessageForVulItem'>
                <p>
                    <i>Comment: </i>
                    {stateInfo.comment}
                </p>
            </span>
        </li>
    )
}

const VerificationTooltip = ({ verificationStateInfos = [] }: Props): JSX.Element => {
    const t = useTranslations('default')
    const hasHistory = verificationStateInfos.length > 0

    const overlay = hasHistory ? (
        <Popover
            id='verification-history-popover'
            className='verification-tooltip-content'
        >
            <Popover.Body className='p-1'>
                <ol
                    className='formatedMessageForVul mb-0 ps-3'
                    reversed
                >
                    {verificationStateInfos
                        .slice()
                        .reverse()
                        .map((info, index) => (
                            <VerificationStateFormater
                                key={index}
                                stateInfo={info}
                            />
                        ))}
                </ol>
            </Popover.Body>
        </Popover>
    ) : (
        <Tooltip id='verification-not-checked-tooltip'>{t('Not Checked yet')}</Tooltip>
    )

    return (
        <OverlayTrigger
            placement='top'
            overlay={overlay}
        >
            <span className='d-inline-flex align-items-center'>
                <BsInfoCircle className='verification-tooltip-icon' />
                {hasHistory ? verificationStateInfos.at(-1)?.verificationState : t('Not Checked')}
            </span>
        </OverlayTrigger>
    )
}

export default VerificationTooltip
