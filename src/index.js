import Schema from '@deepseek-ai/schemastery'
// P02.4: frontend assets are bundled into the existing DSH client distribution.
// No webServer, connection, tunnel, listener or engine process is registered.
export const name='dsh-diagram-studio'
export const Config=Schema.object({})
export const inject=[]
export function apply() {}
