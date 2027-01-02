// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import 'bootstrap/dist/css/bootstrap.min.css'
import '@/styles/globals.css'

import type { JSX } from 'react'
import NotFoundContent from '@/components/NotFoundContent/NotFoundContent'

function GlobalNotFound(): JSX.Element {
    return (
        <html lang='en'>
            <body>
                <div
                    id='container'
                    className='d-flex flex-column min-vh-100'
                >
                    <NotFoundContent />
                </div>
            </body>
        </html>
    )
}

export default GlobalNotFound
