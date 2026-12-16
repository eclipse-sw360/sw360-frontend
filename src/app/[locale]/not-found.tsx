// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useTranslations } from 'next-intl'
import type { JSX } from 'react'
import NotFoundContent from '@/components/NotFoundContent/NotFoundContent'

function NotFoundPage(): JSX.Element {
    const t = useTranslations('default')

    return (
        <NotFoundContent
            title={`404 - ${t('Page Not Found')}`}
            description={t('The page you are looking for does not exist or has been moved')}
            goBackLabel={t('Go Back')}
            returnHomeLabel={t('Return Home')}
        />
    )
}

export default NotFoundPage
