import React from 'react'
import {createRoot} from 'react-dom/client'
import {FrontendStudio} from './client/frontend-only.jsx'
// This harness uses the actual pinned upstream editor and never uses the legacy route.
createRoot(document.getElementById('app')).render(<FrontendStudio/>)
