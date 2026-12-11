import React from 'react'
import {createRoot} from 'react-dom/client'
import {Studio} from './client/studio.jsx'
// Standalone defaults to external mode. The synthetic integration harness opts
// into managed mode and implements the same control-route contract as DSH.
createRoot(document.getElementById('app')).render(<Studio managedDefault={new URLSearchParams(location.search).get('managed')==='1'}/>)
